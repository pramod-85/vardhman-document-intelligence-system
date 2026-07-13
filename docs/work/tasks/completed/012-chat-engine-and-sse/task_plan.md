# Task Plan: Task 012: Chat Engine, SSE Streaming & Hashed Compliance Logs

## Goal
Implement a secure, offline compliance chat assistant for Vardhman. Users can ask questions over allowed documents with real-time SSE streaming, hybrid RAG retrieval, custom formatting, and hashed compliance log tracking.

## Implementation Steps
1. **Database Models**: Append `ChatSession` and `ChatMessage` schemas to `models.py`.
2. **RAG Integration**: Build hybrid context retrieval in `rag.py` using Qdrant and Whoosh with Reciprocal Rank Fusion (RRF).
3. **SSE Streaming Router**: Create `/api/chat/message` streaming generator endpoints using Server-Sent Events (SSE) in `chat.py`.
4. **Compliance Audit Logger**: Write a hashed compliance logger to save SHA-256 integrity logs of conversations to `data/logs/compliance.jsonl`.
5. **Session Title Summarizer**: Auto-generate titles using the LLM after the first turn of the conversation.
6. **Frontend Workspace**: Build `Sessions.tsx` with streaming feedback, inline Markdown-to-HTML parsers, and plain-text deduplicated sources.
