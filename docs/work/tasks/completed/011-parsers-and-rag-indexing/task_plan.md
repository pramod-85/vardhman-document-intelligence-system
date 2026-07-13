# Task Plan: Implement Parsers and local Qdrant/Whoosh RAG Indexing

This task involves building the document parsing, vector indexing (Qdrant & Whoosh), and Document Access Control (ACL) pipelines.

---

## Part 1: Specification (Define)

### 1. Goals
- Implement Document Access Types (`self`, `team`, `department`, `organisation`) and custom sharing permissions in RAG.
- Implement text chunks vectorization using Nomics embedding model on remote/local Ollama.
- Implement document parsing and index vectors/text into local Qdrant/Whoosh instances.
- Filter similarity searches dynamically by passing the resolved list of allowed document IDs.

---

## Part 2: Task List (Plan)

- `[x]` Task 1: Update database schema in `models.py` with access type columns and history tables.
  - *Verify*: Run database migrations.
- `[x]` Task 2: Implement allowed document IDs resolver function `get_user_allowed_rag_document_ids` in `backend/app/services/document.py`.
  - *Verify*: Run unit tests.
- `[x]` Task 3: Update Document Ingestion UI form in `DocumentUpload.tsx` and upload API router.
  - *Verify*: Upload documents and verify correct database saves.
- `[x]` Task 4: Create indexing service to split files, get Nomics embeddings, and index into Qdrant/Whoosh.
  - *Verify*: Test upload and check Qdrant/Whoosh collections.
- `[x]` Task 5: Integrate permission-filtered similarity search in chat RAG queries.
  - *Verify*: Query chat and check that unauthorized document chunks are omitted.
