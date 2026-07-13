import json
import logging
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc

from app.core.database import get_db
from app.core.config import settings
from app.db.models import User, ChatSession, ChatMessage, AuditLog, Document
from app.api.dependencies import get_current_user
from app.services.safety import scan_content
from app.services.document import get_allowed_document_ids
from app.services.rag import retrieve_hybrid_context
from app.services.compliance import log_compliance_event

import httpx
from datetime import datetime
from pydantic import BaseModel

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/chat", tags=["Chat Engine"])

class MessageRequest(BaseModel):
    session_id: Optional[int] = None
    prompt: str

class ChatSessionResponse(BaseModel):
    id: int
    user_id: int
    title: Optional[str]
    description: Optional[str]
    created_at: datetime
    last_message_at: Optional[datetime]

    class Config:
        from_attributes = True

class ChatMessageResponse(BaseModel):
    id: int
    session_id: int
    role: str
    content: str
    created_at: datetime

    class Config:
        from_attributes = True


@router.get("/sessions", response_model=List[ChatSessionResponse])
def get_chat_sessions(
    query: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    List all chat sessions for the current authenticated user.
    Supports title and description keyword search.
    """
    q = db.query(ChatSession).filter(ChatSession.user_id == current_user.id)
    if query:
        q = q.filter(
            or_(
                ChatSession.title.contains(query),
                ChatSession.description.contains(query)
            )
        )
    sessions = q.all()
    
    result = []
    for s in sessions:
        # Find the last message's created_at timestamp in this session
        last_msg = db.query(ChatMessage).filter(ChatMessage.session_id == s.id).order_by(desc(ChatMessage.created_at)).first()
        last_message_at = last_msg.created_at if last_msg else s.created_at
        result.append(ChatSessionResponse(
            id=s.id,
            user_id=s.user_id,
            title=s.title,
            description=s.description,
            created_at=s.created_at,
            last_message_at=last_message_at
        ))
        
    # Sort sessions by last_message_at in descending order
    result.sort(key=lambda x: x.last_message_at, reverse=True)
    return result


@router.get("/sessions/{session_id}/messages", response_model=List[ChatMessageResponse])
def get_session_messages(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve all message histories for a specific chat session.
    """
    session = db.query(ChatSession).filter(
        ChatSession.id == session_id,
        ChatSession.user_id == current_user.id
    ).first()
    
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat session not found."
        )
        
    messages = db.query(ChatMessage).filter(
        ChatMessage.session_id == session_id
    ).order_by(ChatMessage.created_at.asc()).all()
    
    # Format datetimes
    result = []
    for msg in messages:
        result.append(ChatMessageResponse(
            id=msg.id,
            session_id=msg.session_id,
            role=msg.role,
            content=msg.content,
            created_at=msg.created_at
        ))
    return result


@router.delete("/sessions/{session_id}")
def delete_chat_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Delete a chat session and all its associated messages.
    """
    session = db.query(ChatSession).filter(
        ChatSession.id == session_id,
        ChatSession.user_id == current_user.id
    ).first()
    
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat session not found."
        )
        
    db.delete(session)
    
    # Write audit log
    audit = AuditLog(
        table_name="chat_session",
        table_row_id=session_id,
        action="DELETE",
        user_id=current_user.id,
        description=f"Deleted chat session ID {session_id} and all messages."
    )
    db.add(audit)
    db.commit()
    
    return {"success": True, "message": "Chat session deleted successfully."}


async def generate_session_summary(db: Session, session_id: int, prompt: str, response: str):
    """
    Ollama-driven session title and description generation.
    Fires after the first exchange or turn 3.
    """
    try:
        base_url = settings.llm.base_url.rstrip("/")
        url = f"{base_url}/api/generate"
        auth = None
        if settings.llm.username and settings.llm.password:
            auth = (settings.llm.username, settings.llm.password)
            
        summary_prompt = (
            "You are a summarization bot. Based on the following conversation start, "
            "generate a short, contextual title (max 5 words) and a brief description/summary (max 15 words) "
            "detailing the topics covered. Format your response strictly as valid JSON with keys 'title' and 'description'. "
            "Do not include any other markdown or text.\n\n"
            f"User Prompt: {prompt}\n"
            f"Assistant Response: {response}"
        )
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.post(url, json={
                "model": settings.llm.general_model,
                "prompt": summary_prompt,
                "stream": False
            }, auth=auth)
            
            if res.status_code == 200:
                result_text = res.json().get("response", "").strip()
                # Attempt to extract JSON block
                import re
                json_match = re.search(r"\{.*\}", result_text, re.DOTALL)
                if json_match:
                    meta = json.loads(json_match.group(0))
                    title = meta.get("title", "Active Conversation")
                    description = meta.get("description", "RAG assistant chat session")
                    
                    # Update session
                    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
                    if session:
                        session.title = title
                        session.description = description
                        db.commit()
                        logger.info(f"Generated summary for chat session {session_id}: {title}")
    except Exception as e:
        logger.error(f"Failed to generate chat session summary metadata: {e}")


@router.post("/message")
async def send_chat_message(
    request: MessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Streams LLM RAG responses back to the user via Server-Sent Events (SSE).
    Retrieves allowed document chunks and applies prompt safety validation checks.
    """
    # 1. Run Safety scan on user input
    safety_check = await scan_content(db, request.prompt, current_user.id)
    if not safety_check["is_safe"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=safety_check["reason"]
        )

    # 2. Get or create Chat Session
    if request.session_id:
        session = db.query(ChatSession).filter(
            ChatSession.id == request.session_id,
            ChatSession.user_id == current_user.id
        ).first()
        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Chat session not found or access denied."
            )
    else:
        session = ChatSession(user_id=current_user.id, title="New Conversation", description="Querying compliance document library")
        db.add(session)
        db.commit()
        db.refresh(session)

    # 3. Add user prompt to database
    user_msg = ChatMessage(session_id=session.id, role="user", content=request.prompt)
    db.add(user_msg)
    db.commit()

    # 4. Resolve RAG document allowed scope list
    allowed_doc_ids = get_allowed_document_ids(db, current_user)

    # 5. Retrieve Context Chunks
    context_chunks = await retrieve_hybrid_context(request.prompt, allowed_doc_ids, k=5)
    
    # Resolve document titles
    unique_doc_ids = []
    for chunk in context_chunks:
        doc_id = chunk["document_id"]
        if doc_id not in unique_doc_ids:
            unique_doc_ids.append(doc_id)
            
    docs_map = {}
    if unique_doc_ids:
        docs = db.query(Document).filter(Document.id.in_(unique_doc_ids)).all()
        docs_map = {d.id: d.title for d in docs}
        
    citations = []
    for doc_id in unique_doc_ids:
        citations.append({
            "document_id": doc_id,
            "title": docs_map.get(doc_id, f"Document {doc_id}")
        })
        
    context_str = ""
    for chunk in context_chunks:
        doc_title = docs_map.get(chunk["document_id"], f"Document {chunk['document_id']}")
        context_str += f"\n--- Source Document: {doc_title} ---\n{chunk['content']}\n"

    # 6. Fetch recent chat history
    history = db.query(ChatMessage).filter(
        ChatMessage.session_id == session.id
    ).order_by(ChatMessage.created_at.asc()).all()
    
    # Slice to last 10 messages for context stability
    recent_history = history[-10:]

    # 7. Construct prompt payload for Ollama
    system_prompt = (
        "You are an offline secure AI assistant for Vardhman. "
        "Your task is to answer the user's question based strictly on the provided Source Documents.\n"
        "Follow these rules to ensure human-friendly, high-quality responses:\n"
        "1. Refer to documents strictly by their actual filenames or titles (e.g., 'according to Safety Guide.pdf...'). Never mention 'Doc ID', 'Document ID', or database IDs.\n"
        "2. Never use technical database terms such as 'Chunk', 'Chunks', or brackets matching database indicators in your text.\n"
        "3. Pay close attention to exact terminology used in the user prompt and the documents (e.g., if the user asks about the 'D1 chart', refer strictly to the 'D1 chart' in your analysis, and do not mix it up or rename it to 'D-chart' or similar terms).\n"
        "4. Be precise and cover specific details mentioned in the text. If the context does not contain sufficient details to answer, state clearly that you do not have that information."
    )

    llm_prompt = f"System: {system_prompt}\n\nContext:\n{context_str}\n\n"
    for msg in recent_history[:-1]: # exclude the current prompt we just added to database, as we append it below
        llm_prompt += f"{msg.role.capitalize()}: {msg.content}\n"
    llm_prompt += f"User: {request.prompt}\n"
    llm_prompt += "Assistant: "

    # 8. Define Streaming Response generator
    async def sse_generator():
        full_response = ""
        
        # Stream session metadata & citations header first
        header_payload = {
            "session_id": session.id,
            "citations": citations
        }
        yield f"event: header\ndata: {json.dumps(header_payload)}\n\n"

        base_url = settings.llm.base_url.rstrip("/")
        url = f"{base_url}/api/generate"
        auth = None
        if settings.llm.username and settings.llm.password:
            auth = (settings.llm.username, settings.llm.password)

        try:
            async with httpx.AsyncClient(timeout=600.0) as client:
                async with client.stream("POST", url, json={
                    "model": settings.llm.general_model,
                    "prompt": llm_prompt,
                    "stream": True
                }, auth=auth) as response:
                    async for line in response.aiter_lines():
                        if not line:
                            continue
                        data = json.loads(line)
                        text = data.get("response", "")
                        full_response += text
                        yield f"event: message\ndata: {json.dumps({'text': text})}\n\n"
        except Exception as stream_err:
            logger.error(f"Chat stream interrupted: {stream_err}")
            yield f"event: error\ndata: {json.dumps({'detail': 'Streaming connection interrupted.'})}\n\n"

        # 9. Post-response updates (database, compliance logs, auto-learning summaries)
        try:
            # Save Assistant Response
            assistant_msg = ChatMessage(session_id=session.id, role="assistant", content=full_response)
            db.add(assistant_msg)

            # Write Hashed Compliance Log event
            log_compliance_event(current_user.id, request.prompt, full_response)

            # Write audit log trail
            audit = AuditLog(
                table_name="chat_message",
                table_row_id=session.id,
                action="CREATE",
                user_id=current_user.id,
                description=f"Generated RAG stream response in chat session ID {session.id}."
            )
            db.add(audit)
            db.commit()

            # Auto-title generation (on first exchange or turn counts)
            msg_count = db.query(ChatMessage).filter(ChatMessage.session_id == session.id).count()
            if msg_count <= 2:  # 1 user + 1 assistant message = 2
                await generate_session_summary(db, session.id, request.prompt, full_response)

        except Exception as post_err:
            logger.error(f"Failed post-stream records updates: {post_err}")

    return StreamingResponse(sse_generator(), media_type="text/event-stream")
