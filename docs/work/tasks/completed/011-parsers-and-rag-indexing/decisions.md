# Decisions: Document Access Control & RAG Indexing

## Architectural Decisions
1. **Dynamic ID Filtering (Qdrant & Whoosh)**: Decided to store only `document_id` in Qdrant vector payloads. Allowed document scopes are dynamically resolved in SQL at search time and passed to Qdrant/Whoosh query filters. This eliminates vector database synchronization latency when access scopes change.
2. **Decoupled Background Cron processing**: Moved RAG indexing and de-indexing out of synchronous API endpoints. Ingestion and retirement are handled by periodic cron workers polling `APPROVED` and `RETIRED` files. Database locking keys with stale timeouts prevent duplicate runs.
3. **Decoupled Access Scope Entity (`DocumentAccessScope`)**: Created a dedicated access scopes table instead of storing settings on the main Document table. This enables multiple granular access grants per document (self, team, department, organisation, special user permissions).
4. **Document Lifecycle States**: Expanded document status states to `PENDING` → `APPROVED` → `INGESTED` (ingestion completed) and `RETIRED` → `REMOVED` (de-indexed from RAG, file remains for compliance).
5. **LLM Chunk Boundary Refinement**: Implemented an optional, batch-oriented LLM pass using Ollama to inspect pre-split chunks and adjust boundaries, ensuring complete sentences are not fragmented.
6. **Audit Trail Logging**: Track all ownership, status, and access changes in a dedicated `DocumentAccessHistory` table.
