# Progress: Task 012: Chat Engine, SSE Streaming & Hashed Compliance Logs

- [x] Database models (`ChatSession` and `ChatMessage`) defined in `models.py`.
- [x] Hybrid RAG context retriever with Qdrant + Whoosh + RRF implemented in `rag.py`.
- [x] SSE streaming router with Ollama client created in `chat.py`.
- [x] Thread-safe SHA-256 compliance audit log writer added in `compliance.py`.
- [x] LLM-based session auto-renaming on first question-response turn implemented.
- [x] Interactive Chat Workspace (`Sessions.tsx`) built in React frontend.
- [x] Qdrant version-agnostic fallback (`query_points` vs `search`) implemented.
- [x] Pydantic `ResponseValidationError` resolved by changing response schema to `datetime`.
- [x] Inline Markdown-to-HTML parser with HTML tag formatting implemented in `Sessions.tsx`.
- [x] Click links removed from citations; sources deduplicated and displayed as text labels.
- [x] Auto-scroll repaint issue fixed by changing behavior to 'auto' to avoid paint thread locking.
- [x] Added pulsing loading animations to the Bot avatar.
- [x] Sorted sessions list in backend by `last_message_at` timestamp.
