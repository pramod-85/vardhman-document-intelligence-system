from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.db.models import Document, DocumentApproval, User, SystemNotification, AuditLog, SystemConfiguration

def get_system_config_int(db: Session, key: str, default: int) -> int:
    cfg = db.query(SystemConfiguration).filter(SystemConfiguration.key == key).first()
    if cfg:
        try:
            return int(cfg.value)
        except ValueError:
            pass
    return default


def create_document_approvals(db: Session, doc_id: int, approver_ids: list[int]) -> list[DocumentApproval]:
    """
    Creates pending approvals for a newly uploaded document.
    Enforces minimum 2 and maximum 5 approvers.
    """
    min_app = get_system_config_int(db, "min_approvers", 2)
    max_app = get_system_config_int(db, "max_approvers", 5)
    
    if len(approver_ids) < min_app or len(approver_ids) > max_app:
        raise ValueError(f"Approvers list must be between {min_app} and {max_app} members.")
        
    approvals = []
    for uid in approver_ids:
        # Check if user exists
        user_exists = db.query(User).filter(User.id == uid, User.is_active == True).first()
        if not user_exists:
            raise ValueError(f"Invalid or inactive approver ID: {uid}")
            
        appr = DocumentApproval(
            document_id=doc_id,
            approver_id=uid,
            status="PENDING"
        )
        db.add(appr)
        approvals.append(appr)
        
    db.flush()
    
    # Send system notification to each approver
    doc = db.query(Document).filter(Document.id == doc_id).first()
    doc_title = doc.title if doc else "New Document"
    for uid in approver_ids:
        notif = SystemNotification(
            user_id=uid,
            message=f"New document '{doc_title}' has been submitted and is pending your review."
        )
        db.add(notif)
        
    db.flush()
    return approvals


def review_approval(
    db: Session, 
    doc_id: int, 
    approver_id: int, 
    status: str, 
    reason: str | None = None, 
    reason_text: str | None = None,
    operator_id: int | None = None
) -> Document:
    """
    Submits a review decision (APPROVED or REJECTED) for a document.
    """
    if status not in ["APPROVED", "REJECTED"]:
        raise ValueError("Invalid approval status. Must be APPROVED or REJECTED.")
        
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise ValueError("Document not found.")
        
    approval = db.query(DocumentApproval).filter(
        DocumentApproval.document_id == doc_id,
        DocumentApproval.approver_id == approver_id,
        DocumentApproval.status == "PENDING"
    ).first()
    
    if not approval:
        raise ValueError("No pending approval request found for this user and document.")
        
    # Update approval record
    approval.status = status
    approval.rejection_reason = reason
    approval.rejection_text = reason_text
    db.flush()
    
    # Audit log entry for approval review
    audit = AuditLog(
        table_name="document_approval",
        table_row_id=approval.id,
        action="UPDATE",
        user_id=operator_id or approver_id,
        description=f"Approver ID {approver_id} reviewed document ID {doc_id} as {status}."
    )
    db.add(audit)
    
    # If rejected, reject the whole document immediately
    if status == "REJECTED":
        doc.status = "REJECTED"
        db.flush()
        
        # Log document update audit log
        audit_doc = AuditLog(
            table_name="document",
            table_row_id=doc.id,
            action="UPDATE",
            user_id=operator_id or approver_id,
            description=f"Document ID {doc_id} rejected due to rejection by approver ID {approver_id}."
        )
        db.add(audit_doc)
        
        # Notify owner
        notification = SystemNotification(
            user_id=doc.owner_id,
            message=f"Document '{doc.title}' has been rejected by the approver. Reason: {reason}."
        )
        db.add(notification)
        
    else:
        # If approved, check if all other approvers have approved
        pending = db.query(DocumentApproval).filter(
            DocumentApproval.document_id == doc_id,
            DocumentApproval.status == "PENDING"
        ).all()
        
        if len(pending) == 0:
            doc.status = "APPROVED"
            db.flush()
            
            # Log document approved audit log
            audit_doc = AuditLog(
                table_name="document",
                table_row_id=doc.id,
                action="UPDATE",
                user_id=operator_id or approver_id,
                description=f"Document ID {doc_id} fully approved."
            )
            db.add(audit_doc)
            
            # Notify owner
            notification = SystemNotification(
                user_id=doc.owner_id,
                message=f"Document '{doc.title}' has been fully approved by all approvers."
            )
            db.add(notification)
            
    db.commit()
    return doc


def run_escalations_cron(db: Session) -> dict:
    """
    Daily cron task to handle approval reminders and manager escalations.
    """
    reminder_days = get_system_config_int(db, "approval_reminder_days", 14)
    escalation_days = get_system_config_int(db, "approval_escalation_days", 21)
    
    now = datetime.utcnow()
    pending_approvals = db.query(DocumentApproval).filter(DocumentApproval.status == "PENDING").all()
    
    reminders_sent = 0
    escalations_done = 0
    
    for appr in pending_approvals:
        doc = db.query(Document).filter(Document.id == appr.document_id).first()
        if not doc:
            continue
            
        age = now - doc.created_at
        
        # 1. Handle Escalation (Older than 21 days)
        if age >= timedelta(days=escalation_days):
            current_approver = db.query(User).filter(User.id == appr.approver_id).first()
            if current_approver and current_approver.reporting_manager_id:
                manager_id = current_approver.reporting_manager_id
                
                # Check if manager is already an approver to avoid duplicates
                already_approver = db.query(DocumentApproval).filter(
                    DocumentApproval.document_id == appr.document_id,
                    DocumentApproval.approver_id == manager_id
                ).first()
                
                if not already_approver and manager_id != current_approver.id:
                    # Perform escalation: change approver to reporting manager
                    old_approver_id = appr.approver_id
                    appr.approver_id = manager_id
                    db.flush()
                    
                    # Notify new manager
                    notif_mgr = SystemNotification(
                        user_id=manager_id,
                        message=f"Escalation Alert: Review request for document '{doc.title}' has escalated to you from {current_approver.first_name} {current_approver.last_name}."
                    )
                    db.add(notif_mgr)
                    
                    # Notify document owner
                    notif_owner = SystemNotification(
                        user_id=doc.owner_id,
                        message=f"Status Update: Review request for '{doc.title}' has escalated to manager due to inactivity."
                    )
                    db.add(notif_owner)
                    
                    # Audit log entry for escalation
                    audit = AuditLog(
                        table_name="document_approval",
                        table_row_id=appr.id,
                        action="UPDATE",
                        user_id=None,
                        description=f"Approval request for document {doc.id} escalated from user {old_approver_id} to manager {manager_id}."
                    )
                    db.add(audit)
                    escalations_done += 1
                    
        # 2. Handle Reminder (Older than 14 days but less than 21 days)
        elif age >= timedelta(days=reminder_days):
            # Send reminder notification if not recently notified
            notif = SystemNotification(
                user_id=appr.approver_id,
                message=f"Reminder: Document '{doc.title}' is pending your review. Please submit your decision."
            )
            db.add(notif)
            reminders_sent += 1
            
    db.commit()
    return {"reminders_sent": reminders_sent, "escalations_done": escalations_done}
