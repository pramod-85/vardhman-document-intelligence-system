import os
import hashlib
import uuid
import httpx
from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_
from app.core.config import settings
from app.db.models import Document, User, TeamMember, DocumentApproval, DocumentAccessScope

def extract_text_for_summary(content: bytes, filename: str) -> str:
    _, ext = os.path.splitext(filename.lower())
    try:
        if ext == ".txt" or ext == ".md":
            return content.decode("utf-8", errors="ignore")
        elif ext == ".pdf":
            import io
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(content))
            text = ""
            for page in reader.pages[:3]:  # just first 3 pages is enough for summary
                text += page.extract_text() or ""
            return text
        elif ext in [".doc", ".docx"]:
            import io
            from docx import Document as DocxDocument
            doc = DocxDocument(io.BytesIO(content))
            return "\n".join([p.text for p in doc.paragraphs[:20]])
        elif ext in [".xls", ".xlsx"]:
            import io
            import openpyxl
            wb = openpyxl.load_workbook(io.BytesIO(content), read_only=True)
            text = ""
            for sheet in wb.worksheets[:2]:
                text += f"Sheet: {sheet.title}\n"
                for row in sheet.iter_rows(max_row=10, values_only=True):
                    text += " ".join([str(val) for val in row if val is not None]) + "\n"
            return text
        elif ext in [".ppt", ".pptx"]:
            import io
            from pptx import Presentation
            prs = Presentation(io.BytesIO(content))
            text = ""
            for slide in prs.slides[:5]:
                for shape in slide.shapes:
                    if hasattr(shape, "text"):
                        text += shape.text + "\n"
            return text
    except Exception as e:
        print(f"Extraction failed for {filename}: {e}")
    # Fallback to decoding as utf-8 or returning empty
    try:
        return content.decode("utf-8", errors="ignore")
    except Exception:
        return ""


import logging
logger = logging.getLogger("uvicorn.error")

async def generate_ai_metadata(text_content: str, filename: str) -> tuple[str, str]:
    """
    Calls local Ollama or remote vLLM model to extract a clean title and summary.
    Returns: (title, summary)
    """
    default_title = filename
    default_summary = f"Document titled {filename}."
    
    if not text_content or len(text_content.strip()) < 10:
        logger.info(f"Skipping metadata extraction for {filename}: text content too short.")
        return default_title, default_summary
        
    try:
        payload = {
            "model": settings.llm.general_model,
            "prompt": (
                "Analyze the following document content. Generate:\n"
                "1. A clean, concise Title for the document (max 6-8 words, do not include extensions like .pdf or .txt).\n"
                "2. A clear summary in one paragraph (max 3-4 sentences) in plain Indian English.\n\n"
                "Reply exactly in this format:\n"
                "TITLE: <clean title>\n"
                "SUMMARY: <one-paragraph summary>\n\n"
                "Do not add any preamble, conversational filler, or introductory words. Start directly with TITLE:\n\n"
                f"Document Filename: {filename}\n"
                f"Content:\n{text_content[:2000]}"
            ),
            "stream": False
        }
        auth = None
        if settings.llm.username and settings.llm.password:
            auth = (settings.llm.username, settings.llm.password)

        url = f"{settings.llm.base_url}/api/generate"
        logger.info(f"Sending metadata request to LLM: {url} (model: {settings.llm.general_model})")

        async with httpx.AsyncClient(timeout=600.0) as client:
            response = await client.post(
                url,
                json=payload,
                auth=auth
            )
            logger.info(f"LLM metadata response status: {response.status_code}")
            if response.status_code == 200:
                res_text = response.json().get("response", "").strip()
                logger.info(f"LLM raw metadata output:\n{res_text}")
                
                title_val = ""
                summary_val = ""
                
                # Parse output lines
                lines = res_text.split("\n")
                for line in lines:
                    if line.upper().startswith("TITLE:"):
                        title_val = line[6:].strip()
                    elif line.upper().startswith("SUMMARY:"):
                        summary_val = line[8:].strip()
                
                # Regex fallbacks in case formatting varies
                if not title_val:
                    match_title = re.search(r'(?i)TITLE:\s*(.*)', res_text)
                    if match_title:
                        title_val = match_title.group(1).split("\n")[0].strip()
                if not summary_val:
                    match_sum = re.search(r'(?i)SUMMARY:\s*([\s\S]*)', res_text)
                    if match_sum:
                        summary_val = match_sum.group(1).strip()
                
                # Clean up quotes
                if title_val:
                    title_val = title_val.strip("\"'")
                
                resolved_title = title_val if title_val else default_title
                resolved_summary = summary_val if summary_val else default_summary
                logger.info(f"Resolved Metadata -> Title: '{resolved_title}', Summary: '{resolved_summary[:60]}...'")
                return resolved_title, resolved_summary
            else:
                logger.error(f"LLM returned error: {response.status_code} - {response.text}")
    except Exception as e:
        logger.error(f"Failed to generate metadata for {filename}: {str(e)}", exc_info=True)
        
    return default_title, default_summary


def calculate_sha256(file_content: bytes) -> str:
    """
    Computes the SHA-256 hash of the given file content bytes.
    """
    sha256_hash = hashlib.sha256()
    sha256_hash.update(file_content)
    return sha256_hash.hexdigest()


def get_subordinate_ids(db: Session, manager_id: int) -> set[int]:
    """
    Recursively finds all subordinate user IDs for a given manager up to 10 levels deep.
    """
    subordinates = set()
    to_check = [manager_id]
    level = 0
    
    while to_check and level < 10:
        next_check = []
        # Find direct subordinates in the user table
        direct = db.query(User.id).filter(User.reporting_manager_id.in_(to_check)).all()
        direct_ids = [d.id for d in direct]
        
        # Avoid infinite cycles by only adding new ids
        new_ids = [uid for uid in direct_ids if uid not in subordinates and uid != manager_id]
        if new_ids:
            subordinates.update(new_ids)
            next_check.extend(new_ids)
            
        to_check = next_check
        level += 1
        
    return subordinates


def get_allowed_document_ids(db: Session, user: User) -> list[int]:
    """
    Retrieves the list of document IDs that the given user has access to.
    This implements organizational ACL:
      1. Document owned by the user.
      2. Document is general (uploaded by an administrator: SUPER_ADMIN, SYSTEM_ADMIN, ORG_ADMIN).
      3. Document owned by someone in the user's department.
      4. Document owned by someone sharing a team with the user.
      5. Explicitly granted access in DocumentAccessGrant.
      6. Document owned by a subordinate of the user in the reporting hierarchy.
    """
    # Administrators can view all documents for compliance/indexing purposes
    if user.role in ["SUPER_ADMIN", "SYSTEM_ADMIN", "ORG_ADMIN"]:
        all_docs = db.query(Document.id).all()
        return [d.id for d in all_docs]
        
    # Get all documents
    documents = db.query(Document).all()
    allowed_ids = []
    
    # Pre-cache user's teams
    user_team_ids = {tm.team_id for tm in db.query(TeamMember).filter(TeamMember.user_id == user.id, TeamMember.is_active == True).all()}
    
    # Pre-cache subordinates
    subordinate_ids = get_subordinate_ids(db, user.id)
    
    for doc in documents:
        # 1. Owned by the user (always visible regardless of status)
        if doc.owner_id == user.id:
            allowed_ids.append(doc.id)
            continue
            
        # 2. Assigned reviewer for this document (always visible regardless of status)
        is_approver = db.query(DocumentApproval).filter(
            DocumentApproval.document_id == doc.id,
            DocumentApproval.approver_id == user.id
        ).first() is not None
        
        if is_approver:
            allowed_ids.append(doc.id)
            continue
            
        # Non-owned, non-assigned documents must be APPROVED to be visible under scoped rules
        if doc.status != "APPROVED":
            continue
            
        # Load owner details for scoped checks
        owner = db.query(User).filter(User.id == doc.owner_id).first()
        if not owner:
            continue
            
        # 3. General level document (owner is admin role)
        if owner.role in ["SUPER_ADMIN", "SYSTEM_ADMIN", "ORG_ADMIN"]:
            allowed_ids.append(doc.id)
            continue
            
        # 4. Reporting hierarchy subordinate visibility
        if doc.owner_id in subordinate_ids:
            allowed_ids.append(doc.id)
            continue
            
        # 5. Department scoped
        if user.department_id is not None and owner.department_id == user.department_id:
            allowed_ids.append(doc.id)
            continue
            
        # 6. Team scoped
        owner_team_ids = {tm.team_id for tm in db.query(TeamMember).filter(TeamMember.user_id == doc.owner_id, TeamMember.is_active == True).all()}
        if user_team_ids.intersection(owner_team_ids):
            allowed_ids.append(doc.id)
            continue

    # Also include the user's own pending/rejected documents so they can track their status
    own_docs = db.query(Document.id).filter(Document.owner_id == user.id).all()
    for d in own_docs:
        if d.id not in allowed_ids:
            allowed_ids.append(d.id)
            
    return allowed_ids


def find_duplicate_document(db: Session, file_hash: str, user: User) -> Document | None:
    """
    Scans the database for a document with the matching SHA-256 hash
    within the user's organizational visibility.
    """
    allowed_ids = get_allowed_document_ids(db, user)
    return db.query(Document).filter(
        Document.file_hash == file_hash,
        Document.id.in_(allowed_ids)
    ).first()


def save_uploaded_file(file_content: bytes, filename: str) -> str:
    """
    Saves the file content bytes to a partitioned subdirectory:
      data/documents/year/month/week/date/
    Prefixes the filename with a unique UUID to prevent name collisions.
    Returns: The relative file path to the saved file.
    """
    base_path = settings.doc_storage.base_url
    
    # Generate year/month/week/date partitioning
    now = datetime.now()
    year = now.strftime("%Y")
    month = now.strftime("%m")
    week = f"week_{now.strftime('%U')}"
    day = now.strftime("%d")
    
    relative_dir = os.path.join(year, month, week, day)
    target_dir = os.path.join(base_path, relative_dir)
    
    # Create the nested directory structure if it doesn't exist
    os.makedirs(target_dir, exist_ok=True)
    
    # Uniquify file name
    unique_filename = f"{uuid.uuid4()}_{filename}"
    full_path = os.path.join(target_dir, unique_filename)
    
    # Save content
    with open(full_path, "wb") as f:
        f.write(file_content)
        
    # Return path relative to base directory
    return os.path.join(relative_dir, unique_filename)


def get_user_allowed_rag_document_ids(db: Session, user: User) -> list[int]:
    """
    Resolves the list of document IDs the given user is allowed to query in RAG.
    Access is calculated dynamically:
      1. User is the owner of the document.
      2. Document status is 'INGESTED' (only searchable in RAG after ingestion).
      3. Document has active scope for the user (self, team, department, organisation, special).
    """
    # Administrators (Super/System/Org admins) have access to all INGESTED documents in RAG by default
    if user.role in ["SUPER_ADMIN", "SYSTEM_ADMIN", "ORG_ADMIN"]:
        all_docs = db.query(Document.id).filter(Document.status == "INGESTED").all()
        return [d.id for d in all_docs]

    # Pre-cache user's active team IDs
    active_teams = db.query(TeamMember.team_id).filter(
        TeamMember.user_id == user.id,
        TeamMember.is_active == True
    ).all()
    user_team_ids = [t[0] for t in active_teams]

    # Query all ingested documents
    # A user can access if they are the owner OR if there's a matching ACTIVE scope row
    scope_conditions = [
        and_(DocumentAccessScope.access_type == "organisation", DocumentAccessScope.status == "ACTIVE"),
        and_(DocumentAccessScope.access_type == "special", DocumentAccessScope.access_identifier == user.id, DocumentAccessScope.status == "ACTIVE"),
        and_(DocumentAccessScope.access_type == "self", DocumentAccessScope.access_identifier == user.id, DocumentAccessScope.status == "ACTIVE")
    ]
    
    if user_team_ids:
        scope_conditions.append(
            and_(DocumentAccessScope.access_type == "team", DocumentAccessScope.access_identifier.in_(user_team_ids), DocumentAccessScope.status == "ACTIVE")
        )
        
    if user.department_id is not None:
        scope_conditions.append(
            and_(DocumentAccessScope.access_type == "department", DocumentAccessScope.access_identifier == user.department_id, DocumentAccessScope.status == "ACTIVE")
        )

    # Main query joining with DocumentAccessScope
    allowed_docs = db.query(Document.id).outerjoin(
        DocumentAccessScope, Document.id == DocumentAccessScope.document_id
    ).filter(
        Document.status == "INGESTED",
        or_(
            Document.owner_id == user.id,
            *scope_conditions
        )
    ).distinct().all()
    
    return [d.id for d in allowed_docs]
