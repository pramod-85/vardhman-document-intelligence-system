import asyncio
import os
import logging
from datetime import datetime
from sqlalchemy.orm import Session
from app.db.models import Document, SystemConfiguration, AuditLog, SystemNotification
from app.services.indexing import index_document, remove_document_index
from app.core.config import settings

logger = logging.getLogger(__name__)

# Lock expiration in seconds (if cron is stuck RUNNING for > 15 mins, reset it)
LOCK_TIMEOUT_SECONDS = 900 

def ensure_cron_configs(db: Session):
    """
    Ensure the cron system configuration keys exist in the database.
    """
    configs = [
        ("ingestion_cron_status", "IDLE", "Status of the document ingestion cron: IDLE or RUNNING"),
        ("ingestion_cron_last_run", "Never", "Timestamp of the last successful run of the ingestion cron"),
        ("retirement_cron_status", "IDLE", "Status of the document retirement cron: IDLE or RUNNING"),
        ("retirement_cron_last_run", "Never", "Timestamp of the last successful run of the retirement cron"),
        ("enable_llm_chunk_refinement", "false", "If true, runs an LLM pass to adjust chunk boundaries for semantic completeness")
    ]
    
    for key, value, desc in configs:
        cfg = db.query(SystemConfiguration).filter(SystemConfiguration.key == key).first()
        if not cfg:
            new_cfg = SystemConfiguration(key=key, value=value, description=desc)
            db.add(new_cfg)
    try:
        db.commit()
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to seed cron configurations: {e}")

async def run_ingestion_cron(db: Session) -> dict:
    """
    Cron job running every 5 minutes.
    Fetches documents in 'APPROVED' status, chunks, embeds, and indexes them.
    Changes status to 'INGESTED' upon success.
    Uses database-level status key to lock execution.
    """
    ensure_cron_configs(db)
    
    # 1. Check lock
    status_cfg = db.query(SystemConfiguration).filter(SystemConfiguration.key == "ingestion_cron_status").first()
    last_run_cfg = db.query(SystemConfiguration).filter(SystemConfiguration.key == "ingestion_cron_last_run").first()
    
    status_val = status_cfg.value if status_cfg else "IDLE"
    last_run_val = last_run_cfg.value if last_run_cfg else "Never"
    
    # Check for stale lock
    if status_val == "RUNNING":
        # Check if it has been running for too long
        if last_run_val != "Never":
            try:
                clean_val = last_run_val[:-1] if last_run_val.endswith("Z") else last_run_val
                last_time = datetime.fromisoformat(clean_val)
                elapsed = (datetime.utcnow() - last_time).total_seconds()
                if elapsed > LOCK_TIMEOUT_SECONDS:
                    logger.warning("Ingestion cron lock is stale. Forcing status reset to IDLE.")
                    status_cfg.value = "IDLE"
                    db.commit()
                    status_val = "IDLE"
            except Exception:
                # If parse fails, reset
                status_cfg.value = "IDLE"
                db.commit()
                status_val = "IDLE"
    
    if status_val == "RUNNING":
        return {"status": "RUNNING", "message": "Ingestion cron is already running."}
        
    # 2. Acquire lock
    status_cfg.value = "RUNNING"
    last_run_cfg.value = datetime.utcnow().isoformat() + "Z"
    db.commit()
    
    processed_count = 0
    failed_count = 0
    
    try:
        # 3. Find APPROVED documents
        docs = db.query(Document).filter(Document.status == "APPROVED").all()
        for doc in docs:
            logger.info(f"Cron: processing document ID {doc.id} ({doc.title})")
            try:
                # Read file content from storage
                file_full_path = os.path.join(settings.doc_storage.base_url, doc.file_path)
                if not os.path.exists(file_full_path):
                    raise FileNotFoundError(f"Document file not found at {file_full_path}")
                    
                with open(file_full_path, "rb") as f:
                    file_content = f.read()
                    
                filename = os.path.basename(doc.file_path)
                
                # Perform indexing
                # This runs inside an async wrapper because indexing embeds are async
                await index_document(doc.id, file_content, filename, db)
                
                # Update status
                doc.status = "INGESTED"
                db.flush()
                
                # Audit log
                audit = AuditLog(
                    table_name="document",
                    table_row_id=doc.id,
                    action="UPDATE",
                    user_id=1,  # System user
                    description=f"Document ID {doc.id} successfully processed and INGESTED into RAG indices."
                )
                db.add(audit)
                
                # Notify Owner
                notification = SystemNotification(
                    user_id=doc.owner_id,
                    message=f"Your document '{doc.title}' has been successfully ingested and is now searchable in RAG."
                )
                db.add(notification)
                db.commit()
                processed_count += 1
                
            except Exception as doc_err:
                db.rollback()
                failed_count += 1
                logger.error(f"Cron failed for document ID {doc.id}: {doc_err}", exc_info=True)
                # Keep document status as APPROVED so it gets retried in next cycle
                
                try:
                    # Notify Owner (Non-Technical Message)
                    owner_notif = SystemNotification(
                        user_id=doc.owner_id,
                        message=f"Ingestion failed for your document '{doc.title}'. The system could not process the file. Please contact your administrator."
                    )
                    db.add(owner_notif)
                    
                    # Notify Admins (Technical Error Message)
                    admins = db.query(User).filter(User.role.in_(["SUPER_ADMIN", "SYSTEM_ADMIN"]), User.is_active == True).all()
                    for admin in admins:
                        admin_notif = SystemNotification(
                            user_id=admin.id,
                            message=f"Technical Alert: Ingestion failed for document '{doc.title}' (ID: {doc.id}). Error details: {str(doc_err)}"
                        )
                        db.add(admin_notif)
                    db.commit()
                except Exception as notif_err:
                    db.rollback()
                    logger.error(f"Failed to record failure notifications for document ID {doc.id}: {notif_err}")
                
    finally:
        # 4. Release lock
        status_cfg.value = "IDLE"
        last_run_cfg.value = datetime.utcnow().isoformat() + "Z"
        db.commit()
        
    return {
        "status": "COMPLETED",
        "processed": processed_count,
        "failed": failed_count
    }

async def run_retirement_cron(db: Session) -> dict:
    """
    Cron job to process documents marked as 'RETIRED'.
    De-indexes the document from Qdrant/Whoosh and updates status to 'REMOVED'.
    Uses database-level status key to lock execution.
    """
    ensure_cron_configs(db)
    
    # 1. Check lock
    status_cfg = db.query(SystemConfiguration).filter(SystemConfiguration.key == "retirement_cron_status").first()
    last_run_cfg = db.query(SystemConfiguration).filter(SystemConfiguration.key == "retirement_cron_last_run").first()
    
    status_val = status_cfg.value if status_cfg else "IDLE"
    last_run_val = last_run_cfg.value if last_run_cfg else "Never"
    
    # Check for stale lock
    if status_val == "RUNNING":
        if last_run_val != "Never":
            try:
                clean_val = last_run_val[:-1] if last_run_val.endswith("Z") else last_run_val
                last_time = datetime.fromisoformat(clean_val)
                elapsed = (datetime.utcnow() - last_time).total_seconds()
                if elapsed > LOCK_TIMEOUT_SECONDS:
                    logger.warning("Retirement cron lock is stale. Forcing status reset to IDLE.")
                    status_cfg.value = "IDLE"
                    db.commit()
                    status_val = "IDLE"
            except Exception:
                status_cfg.value = "IDLE"
                db.commit()
                status_val = "IDLE"
                
    if status_val == "RUNNING":
        return {"status": "RUNNING", "message": "Retirement cron is already running."}
        
    # 2. Acquire lock
    status_cfg.value = "RUNNING"
    last_run_cfg.value = datetime.utcnow().isoformat() + "Z"
    db.commit()
    
    processed_count = 0
    failed_count = 0
    
    try:
        # 3. Find RETIRED documents
        docs = db.query(Document).filter(Document.status == "RETIRED").all()
        for doc in docs:
            logger.info(f"Cron: retiring document ID {doc.id} ({doc.title})")
            try:
                # Remove from vector DB (Qdrant) and full-text index (Whoosh)
                remove_document_index(doc.id)
                
                # Update status
                doc.status = "REMOVED"
                db.flush()
                
                # Audit log
                audit = AuditLog(
                    table_name="document",
                    table_row_id=doc.id,
                    action="UPDATE",
                    user_id=1,  # System
                    description=f"Document ID {doc.id} de-indexed and status set to REMOVED."
                )
                db.add(audit)
                
                # Notify Owner
                notification = SystemNotification(
                    user_id=doc.owner_id,
                    message=f"Your document '{doc.title}' has been retired and removed from RAG search."
                )
                db.add(notification)
                db.commit()
                processed_count += 1
                
            except Exception as doc_err:
                db.rollback()
                failed_count += 1
                logger.error(f"Cron failed to retire document ID {doc.id}: {doc_err}", exc_info=True)
                
    finally:
        # 4. Release lock
        status_cfg.value = "IDLE"
        last_run_cfg.value = datetime.utcnow().isoformat() + "Z"
        db.commit()
        
    return {
        "status": "COMPLETED",
        "processed": processed_count,
        "failed": failed_count
    }

async def background_cron_worker():
    """
    Infinite async loop running in the background of the FastAPI application.
    Executes ingestion and retirement crons every 5 minutes (300 seconds).
    """
    from app.core.database import SessionLocal
    # Sleep on startup to let the DB connect and app boot cleanly
    await asyncio.sleep(10)
    logger.info("Background Cron Worker started.")
    
    while True:
        try:
            db = SessionLocal()
            try:
                # Run ingestion cron
                await run_ingestion_cron(db)
                # Run retirement cron
                await run_retirement_cron(db)
            finally:
                db.close()
        except Exception as e:
            logger.error(f"Background cron loop execution failed: {e}", exc_info=True)
            
        # Sleep for 5 minutes (300 seconds)
        await asyncio.sleep(300)
