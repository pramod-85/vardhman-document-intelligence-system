import os
import json
from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile, Form, Request
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.core.database import get_db
from app.core.config import settings
from app.db.models import User, Document, DocumentApproval, SystemConfiguration, AuditLog, SystemNotification, Department, DocumentAccessHistory, TeamMember, DocumentAccessScope
from app.api.dependencies import get_current_user, get_current_super_admin
from app.services.safety import scan_content
from app.services.document import (
    calculate_sha256,
    find_duplicate_document,
    save_uploaded_file,
    get_allowed_document_ids,
    extract_text_for_summary,
    generate_ai_metadata
)
from app.services.approval import (
    create_document_approvals,
    review_approval,
    run_escalations_cron,
    get_system_config_int
)

router = APIRouter(prefix="/api/documents", tags=["Documents"])

class DocumentResponse(BaseModel):
    id: int
    title: str
    file_path: str
    file_hash: str
    owner_id: int
    status: str
    version: int
    parent_id: int | None = None
    summary: str | None = None
    created_at: str

    class Config:
        from_attributes = True

class ReviewRequest(BaseModel):
    document_id: int
    status: str  # APPROVED, REJECTED
    reason: str | None = None
    reason_text: str | None = None

class ApprovalResponse(BaseModel):
    id: int
    document_id: int
    approver_id: int
    status: str
    rejection_reason: str | None
    rejection_text: str | None
    document_title: str | None = None
    uploader_name: str | None = None

    class Config:
        from_attributes = True

class NotificationResponse(BaseModel):
    id: int
    user_id: int
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

class ApproverUserResponse(BaseModel):
    id: int
    name: str
    role: str
    department_name: str | None = None

    class Config:
        from_attributes = True

class ApproverStatus(BaseModel):
    approver_id: int
    name: str
    status: str
    rejection_reason: str | None = None
    rejection_text: str | None = None

class DocumentDetailResponse(BaseModel):
    id: int
    title: str
    version: int
    summary: str | None = None
    status: str
    owner_id: int
    owner_name: str
    created_at: str
    approvers: List[ApproverStatus]



@router.post("/upload")
async def upload_document(
    request: Request,
    file: UploadFile = File(...),
    approver_ids: str = Form(...), # Comma-separated user IDs or JSON array
    force: bool = Form(False),     # Bypass duplicate warning
    parent_id: int | None = Form(None), # Parent document reference ID
    access_type: str = Form("organisation"), # self, team, department, organisation
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Upload and ingest a document. Performs file size checks, safety heuristic checks,
    deduplication validation, resolves versioning, generates AI summary, and sets up
    the multi-approver workflow.
    """
    # 0. Enforce single file upload validation
    form_data = await request.form()
    file_fields = [field for field in form_data.values() if isinstance(field, UploadFile)]
    if len(file_fields) > 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You can only upload a single document at a time."
        )

    # 1. Validate file format/extension
    allowed_exts = {".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".html", ".json", ".xml", ".md", ".txt"}
    filename = file.filename or "uploaded_file"
    _, ext = os.path.splitext(filename.lower())
    if ext not in allowed_exts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format. Allowed formats: {', '.join(allowed_exts)}"
        )

    # 2. Read content and validate size
    content = await file.read()
    max_size_mb = get_system_config_int(db, "max_file_size_mb", 100)
    if len(content) > max_size_mb * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum allowed size of {max_size_mb} MB."
        )

    # 3. Check for duplicates using content SHA-256 hash
    file_hash = calculate_sha256(content)
    if not force:
        duplicate = find_duplicate_document(db, file_hash, current_user)
        if duplicate:
            return {
                "warning": "DUPLICATE_FOUND",
                "message": "A duplicate document with the same content hash already exists in your access scope.",
                "duplicate_id": duplicate.id,
                "duplicate_title": duplicate.title
              }

    # 4. Parse approver IDs
    try:
        if approver_ids.startswith("["):
            parsed_approver_ids = json.loads(approver_ids)
        else:
            parsed_approver_ids = [int(x.strip()) for x in approver_ids.split(",") if x.strip()]
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid format for approver_ids. Must be a comma-separated list of integers."
        )

    # Validate approver count
    min_app = get_system_config_int(db, "min_approvers", 2)
    max_app = get_system_config_int(db, "max_approvers", 5)
    if len(parsed_approver_ids) < min_app or len(parsed_approver_ids) > max_app:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You must select between {min_app} and {max_app} approvers."
        )

    # 5. Run Security / Safety scan
    text_sample = content.decode("utf-8", errors="ignore")
    scan_result = await scan_content(db, text_sample, current_user.id)
    if not scan_result["is_safe"]:
        # Log safety violation attempt
        audit_safety = AuditLog(
            table_name="document",
            table_row_id=0,
            action="CREATE",
            user_id=current_user.id,
            description=f"Blocked document upload '{filename}' due to safety check violation: {scan_result['reason']}"
        )
        db.add(audit_safety)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Security violation detected: {scan_result['reason']}"
        )

    # 6. Resolve Document Versioning
    resolved_parent_id = None
    new_version = 1
    if parent_id is not None:
        parent_doc = db.query(Document).filter(Document.id == parent_id).first()
        if not parent_doc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Parent document not found."
            )
        if parent_doc.owner_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only upload new versions for documents you own."
            )
        # Root document is either parent_doc's parent, or parent_doc itself
        root_id = parent_doc.parent_id if parent_doc.parent_id is not None else parent_doc.id
        highest_ver_doc = db.query(Document).filter(
            or_(Document.id == root_id, Document.parent_id == root_id)
        ).order_by(Document.version.desc()).first()
        new_version = (highest_ver_doc.version + 1) if highest_ver_doc else 2
        resolved_parent_id = root_id

    # 7. Generate AI Metadata (Title and Summary)
    extracted_text = extract_text_for_summary(content, filename)
    ai_title, ai_summary = await generate_ai_metadata(extracted_text, filename)

    # 7.5 Validate Access Type and Resolve Current Team ID
    if access_type not in ["self", "team", "department", "organisation"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid access_type. Must be one of: self, team, department, organisation"
        )
    
    # Resolve access identifier
    access_identifier = None
    if access_type == "self":
        access_identifier = current_user.id
    elif access_type == "team":
        user_team = db.query(TeamMember).filter(TeamMember.user_id == current_user.id, TeamMember.is_active == True).first()
        if not user_team:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You do not belong to any active team to share with."
            )
        access_identifier = user_team.team_id
    elif access_type == "department":
        if current_user.department_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You do not belong to any department to share with."
            )
        access_identifier = current_user.department_id

    # 8. Save file to partitioned directory
    relative_path = save_uploaded_file(content, filename)

    # 9. Create Document record
    new_doc = Document(
        title=ai_title,
        file_path=relative_path,
        file_hash=file_hash,
        owner_id=current_user.id,
        status="PENDING",
        version=new_version,
        parent_id=resolved_parent_id,
        summary=ai_summary
    )
    db.add(new_doc)
    db.flush()

    # Create Document Access Scope record
    access_scope = DocumentAccessScope(
        document_id=new_doc.id,
        access_type=access_type,
        access_identifier=access_identifier,
        status="ACTIVE"
    )
    db.add(access_scope)

    # Log Initial Access configuration in Access History
    access_history = DocumentAccessHistory(
        document_id=new_doc.id,
        changed_by_id=current_user.id,
        old_access_type=None,
        new_access_type=access_type,
        old_owner_id=None,
        new_owner_id=current_user.id
    )
    db.add(access_history)

    # 10. Create approval workflow records
    try:
        create_document_approvals(db, new_doc.id, parsed_approver_ids)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    # Log create action
    audit_doc = AuditLog(
        table_name="document",
        table_row_id=new_doc.id,
        action="CREATE",
        user_id=current_user.id,
        description=f"Uploaded document '{filename}' (Version: {new_version}, ID: {new_doc.id})."
    )
    db.add(audit_doc)
    db.commit()

    return {
        "success": True,
        "message": "Document uploaded and submitted for review successfully.",
        "document_id": new_doc.id,
        "title": new_doc.title,
        "status": new_doc.status
    }


def check_sql_injection(value: str | None) -> None:
    if not value:
        return
    import re
    # Check for basic SQL injection signatures: '--', ';', 'UNION', 'OR 1=1' tautology, etc.
    sql_patterns = [
        r"(?i)\bunion\b",
        r"(?i)\bselect\b",
        r"(?i)\bor\s+[\w'\"]+\s*=\s*[\w'\"]+",
        r"(['\"--;#]|\/\*|\*\/)"
    ]
    for pattern in sql_patterns:
        if re.search(pattern, value):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Security validation error: Potential SQL injection detected."
            )


@router.get("")
def get_documents(
    title: str | None = None,
    status: str | None = None,
    page: int | None = None,
    page_size: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    List all documents visible to the current authenticated user under organizational ACL rules.
    Allows filtering by title and document status with SQL injection protection. Supports pagination.
    """
    check_sql_injection(title)
    check_sql_injection(status)
    
    allowed_ids = get_allowed_document_ids(db, current_user)
    query = db.query(Document).filter(Document.id.in_(allowed_ids))
    
    if title:
        query = query.filter(Document.title.contains(title))
    if status and status != "ALL":
        query = query.filter(Document.status == status)
        
    from app.core.pagination import paginate_query
    res_data, total_count = paginate_query(query, Document, page, page_size)
    
    if page is None:
        result = []
        for d in res_data:
            result.append({
                "id": d.id,
                "title": d.title,
                "file_path": d.file_path,
                "file_hash": d.file_hash,
                "owner_id": d.owner_id,
                "status": d.status,
                "version": d.version,
                "parent_id": d.parent_id,
                "summary": d.summary,
                "created_at": d.created_at.isoformat()
            })
        return result
    else:
        formatted_items = []
        for d in res_data["items"]:
            formatted_items.append({
                "id": d.id,
                "title": d.title,
                "file_path": d.file_path,
                "file_hash": d.file_hash,
                "owner_id": d.owner_id,
                "status": d.status,
                "version": d.version,
                "parent_id": d.parent_id,
                "summary": d.summary,
                "created_at": d.created_at.isoformat()
            })
        res_data["items"] = formatted_items
        return res_data


@router.get("/my-approved", response_model=List[DocumentResponse])
def get_my_approved_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve all approved documents uploaded by the current user.
    This is used to populate the dropdown for selecting a document to update.
    """
    docs = db.query(Document).filter(
        Document.owner_id == current_user.id,
        Document.status == "APPROVED"
    ).all()
    
    result = []
    for d in docs:
        result.append(DocumentResponse(
            id=d.id,
            title=d.title,
            file_path=d.file_path,
            file_hash=d.file_hash,
            owner_id=d.owner_id,
            status=d.status,
            version=d.version,
            parent_id=d.parent_id,
            summary=d.summary,
            created_at=d.created_at.isoformat()
        ))
    return result



@router.get("/approvals/pending")
def get_pending_approvals(
    status: str = "PENDING",
    page: int | None = None,
    page_size: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    List all document approval requests pending review by the current user.
    Supports status filter override via query parameter. Supports pagination.
    """
    query = db.query(DocumentApproval).filter(
        DocumentApproval.approver_id == current_user.id,
        DocumentApproval.status == status
    )
    
    from app.core.pagination import paginate_query
    res_data, total_count = paginate_query(query, DocumentApproval, page, page_size)
    
    if page is None:
        result = []
        for app in res_data:
            doc = db.query(Document).filter(Document.id == app.document_id).first()
            uploader = db.query(User).filter(User.id == doc.owner_id).first() if doc else None
            result.append({
                "id": app.id,
                "document_id": app.document_id,
                "approver_id": app.approver_id,
                "status": app.status,
                "rejection_reason": app.rejection_reason,
                "rejection_text": app.rejection_text,
                "document_title": doc.title if doc else "Unknown File",
                "uploader_name": f"{uploader.first_name} {uploader.last_name}" if uploader else "Unknown"
            })
        return result
    else:
        formatted_items = []
        for app in res_data["items"]:
            doc = db.query(Document).filter(Document.id == app.document_id).first()
            uploader = db.query(User).filter(User.id == doc.owner_id).first() if doc else None
            formatted_items.append({
                "id": app.id,
                "document_id": app.document_id,
                "approver_id": app.approver_id,
                "status": app.status,
                "rejection_reason": app.rejection_reason,
                "rejection_text": app.rejection_text,
                "document_title": doc.title if doc else "Unknown File",
                "uploader_name": f"{uploader.first_name} {uploader.last_name}" if uploader else "Unknown"
            })
        res_data["items"] = formatted_items
        return res_data


@router.post("/approvals/review")
async def submit_review(
    request: ReviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Approve or reject a pending document review request.
    If the document becomes fully approved, triggers RAG indexing.
    """
    try:
        doc = review_approval(
            db=db,
            doc_id=request.document_id,
            approver_id=current_user.id,
            status=request.status,
            reason=request.reason,
            reason_text=request.reason_text
        )

        return {
            "success": True,
            "message": f"Document review submitted as {request.status}.",
            "document_status": doc.status
        }
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.post("/admin/escalate-approvals")
def trigger_escalations(
    db: Session = Depends(get_db),
    super_admin: User = Depends(get_current_super_admin)
):
    """
    Manually triggers the background escalations cron check. Restricted to Super Admin.
    """
    results = run_escalations_cron(db)
    return {
        "success": True,
        "message": "Approval escalations check executed successfully.",
        "results": results
    }


@router.get("/notifications", response_model=List[NotificationResponse])
def get_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve all in-app system notifications for the authenticated user.
    """
    return db.query(SystemNotification).filter(
        SystemNotification.user_id == current_user.id
    ).order_by(SystemNotification.created_at.desc()).all()


@router.post("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Mark a system notification as read.
    """
    notif = db.query(SystemNotification).filter(
        SystemNotification.id == notification_id,
        SystemNotification.user_id == current_user.id
    ).first()
    
    if not notif:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found."
        )
        
    notif.is_read = True
    db.commit()
    return {"success": True, "message": "Notification marked as read."}


@router.get("/approvers", response_model=List[ApproverUserResponse])
def get_approvers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve all active users who can serve as document approvers.
    Excludes the current user.
    """
    users = db.query(User).filter(User.is_active == True, User.id != current_user.id).all()
    result = []
    for u in users:
        dept_name = None
        if u.department_id is not None:
            dept = db.query(Department).filter(Department.id == u.department_id).first()
            if dept:
                dept_name = dept.name
        result.append(ApproverUserResponse(
            id=u.id,
            name=f"{u.first_name} {u.last_name}",
            role=u.role,
            department_name=dept_name
        ))
    return result


@router.get("/{document_id}", response_model=DocumentDetailResponse)
def get_document_details(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve the full details of a specific document, including AI summary and approvers status.
    """
    allowed_ids = get_allowed_document_ids(db, current_user)
    if document_id not in allowed_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to view this document."
        )
        
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found."
        )
        
    owner = db.query(User).filter(User.id == doc.owner_id).first()
    owner_name = f"{owner.first_name} {owner.last_name}" if owner else "Unknown"
    
    # Resolve all approvers and their decision status
    approver_statuses = []
    for app in doc.approvals:
        app_user = db.query(User).filter(User.id == app.approver_id).first()
        name = f"{app_user.first_name} {app_user.last_name}" if app_user else "Unknown"
        approver_statuses.append(ApproverStatus(
            approver_id=app.approver_id,
            name=name,
            status=app.status,
            rejection_reason=app.rejection_reason,
            rejection_text=app.rejection_text
        ))
        
    return DocumentDetailResponse(
        id=doc.id,
        title=doc.title,
        version=doc.version,
        summary=doc.summary,
        status=doc.status,
        owner_id=doc.owner_id,
        owner_name=owner_name,
        created_at=doc.created_at.isoformat(),
        approvers=approver_statuses
    )


@router.get("/{document_id}/download")
def download_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Securely serve the physical file for download.
    Access is strictly verified for Admins (Super, System, Org) or assigned Approvers of this document.
    """
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found."
        )
        
    # Check permissions: Admin roles, Owner, or assigned Approvers
    is_admin = current_user.role in ["SUPER_ADMIN", "SYSTEM_ADMIN", "ORG_ADMIN"]
    is_owner = doc.owner_id == current_user.id
    
    is_approver = db.query(DocumentApproval).filter(
        DocumentApproval.document_id == document_id,
        DocumentApproval.approver_id == current_user.id
    ).first() is not None
    
    if not (is_admin or is_owner or is_approver):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to download this file."
        )
        
    base_path = settings.doc_storage.base_url
    full_path = os.path.join(base_path, doc.file_path)
    
    if not os.path.exists(full_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Physical document file not found on local storage."
        )
        
    return FileResponse(
        path=full_path,
        filename=doc.title,
        media_type="application/octet-stream"
    )
