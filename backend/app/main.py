import shutil
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.api import auth, admin, document, chat

app = FastAPI(
    title="Vardhman Document Intelligence System API",
    description="Secure, 100% offline, air-gapped Retrieval-Augmented Generation (RAG) assistant.",
    version="1.0.0"
)

# Allow CORS for development environments
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include subrouters
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(document.router)
app.include_router(chat.router)

import asyncio
from app.services.cron import background_cron_worker

@app.on_event("startup")
async def startup_event():
    import logging
    logger = logging.getLogger("uvicorn.error")
    
    # Ensure all database tables exist (creates document_access_scope, etc. if missing)
    from app.core.database import engine, Base
    try:
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables verified and created successfully.")
    except Exception as db_err:
        logger.error(f"Error creating database tables on startup: {db_err}")

    logger.info("FastAPI starting up: scheduling background cron task.")
    asyncio.create_task(background_cron_worker())
    
    # Backfill default 'self' access scope for existing documents
    from app.core.database import SessionLocal
    from app.db.models import Document, DocumentAccessScope
    db = SessionLocal()
    try:
        docs = db.query(Document).all()
        backfilled_count = 0
        for doc in docs:
            scope = db.query(DocumentAccessScope).filter(DocumentAccessScope.document_id == doc.id).first()
            if not scope:
                default_scope = DocumentAccessScope(
                    document_id=doc.id,
                    access_type="self",
                    access_identifier=doc.owner_id,
                    status="ACTIVE"
                )
                db.add(default_scope)
                backfilled_count += 1
        if backfilled_count > 0:
            db.commit()
            logger.info(f"Backfilled default 'self' access scope for {backfilled_count} documents.")
    except Exception as e:
        db.rollback()
        logger.error(f"Error backfilling document access scopes on startup: {e}")
    finally:
        db.close()

@app.get("/")
def read_root():
    return {
        "message": "Welcome to Vardhman Document Intelligence System API",
        "status": "healthy",
        "environment": settings.codebase.environment
    }

@app.get("/health")
def health_check(db: Session = Depends(get_db)):
    """Health check endpoint to inspect database connection and disk space availability."""
    health_status = {"status": "healthy", "components": {}}
    
    # 1. Database Connection check
    try:
        db.execute(text("SELECT 1"))
        health_status["components"]["database"] = "healthy"
    except Exception as e:
        health_status["status"] = "unhealthy"
        health_status["components"]["database"] = f"unhealthy: {str(e)}"
        
    # 2. Disk Space check
    try:
        total, used, free = shutil.disk_usage(settings.doc_storage.base_url)
        free_pct = (free / total) * 100
        health_status["components"]["disk_space"] = {
            "free_bytes": free,
            "free_percentage": round(free_pct, 2)
        }
        if free_pct < 10.0:
            health_status["status"] = "degraded"
            health_status["components"]["disk_space"]["status"] = "warning: less than 10% free space"
    except Exception as e:
        health_status["components"]["disk_space"] = f"unknown: {str(e)}"
        
    if health_status["status"] == "unhealthy":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=health_status
        )
        
    return health_status
