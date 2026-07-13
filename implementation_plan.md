# Expert Analysis: Document Lifecycle, Access Control & Ingestion Architecture

---

## 1. Your Thinking: Is It Correct?

**Yes. Your thinking is correct on every major point.** Below is my point-by-point analysis.

---

## 2. Document Status Lifecycle

### Your Proposal
`PENDING` → `APPROVED` → `INGESTED` → `RETIRED` → `REMOVED`

### My Assessment: Correct and Well-Designed
- **PENDING**: Document is waiting for approver decisions. Not searchable.
- **APPROVED**: All approvers approved. Cron will pick it up for indexing.
- **INGESTED**: Cron has parsed, chunked, embedded, and indexed the document. Now searchable in RAG.
- **RETIRED**: Owner or admin marks the document for removal from RAG. Cron will de-index it.
- **REMOVED**: Cron has removed the document from Qdrant and Whoosh. No longer searchable. File still exists on disk for compliance audit trail.

### Why This Is Right
- Two separate "processing" states (`APPROVED` → `INGESTED` and `RETIRED` → `REMOVED`) give built-in retry. If cron fails mid-way, the document stays in the source state and gets retried next cycle.
- Clear audit trail. You can always answer: "When was this document made searchable?" or "When was it removed from search?"

### Current Code Gap
- Status field is `String(8)` — too short for `INGESTED` (8 chars) and `REMOVED` (7 chars). But `RETIRED` is 7 chars. `INGESTED` is exactly 8. This is fine, but to be safe we should increase to `String(10)`.
- Only `PENDING`, `APPROVED`, `REJECTED`, `ARCHIVED` exist today. Need to add `INGESTED`, `RETIRED`, `REMOVED`.

---

## 3. Document Access Type — Separate Table Design

### Your Proposal
- Remove `access_type` from the Document table itself.
- Create a new `document_access_scope` table with columns: `id`, `document_id`, `access_type`, `access_identifier`, `status`.
- `access_identifier` holds different IDs based on `access_type`:
  - `self` → owner's `user_id`
  - `team` → `team_id`
  - `department` → `department_id`
  - `special` → granted `user_id`

### My Assessment: Correct and Superior to My Earlier Design

#### Why This Is Better
- **Multiple scopes per document**: A single document can be shared with Team A AND Department B AND a specific user. My earlier design with a single `access_type` column could only hold one scope.
- **Clean revocation**: To revoke Team A's access, just set `status = 'INACTIVE'` on that row. No need to touch the document or rebuild anything.
- **Audit-friendly**: Every access grant/revoke is a row in the table. You can trace the full history.
- **Default handling**: For the 4 documents you already uploaded, we insert one row each with `access_type = 'self'` and `access_identifier = owner_id`.

#### What Changes in Code
- **Remove** `access_type`, `uploaded_team_id`, `uploaded_department_id` from the `Document` model (I added these earlier — they need to go).
- **Remove** `DocumentSharePermission` table (its purpose is now absorbed by `document_access_scope`).
- **Keep** `DocumentAccessHistory` for audit logging of changes.
- **Rewrite** `get_user_allowed_rag_document_ids()` to query the new table instead.

---

## 4. Chunking Strategy Per Document Type (from PRD Section 5.1)

### PRD Requirements

| File Type | Chunking Rule | Chunk Size | Overlap |
|---|---|---|---|
| PDF, DOC/DOCX | Split at heading boundaries (section-aware). If section > 800 tokens, split at paragraph breaks. | 800 tokens soft limit | 120 tokens |
| XLS/XLSX | One chunk per sheet. Preserve row/column context as structured text. | Full sheet | None |
| PPT/PPTX | One chunk per slide. Slide title becomes chunk heading. | Full slide | None |
| JSON, XML | Split at top-level keys/elements. Flatten nested structures with path context. | Variable | None |
| MD, TXT | Split at heading boundaries (`#` lines) or double newlines. | 800 tokens soft limit | 120 tokens |
| HTML | Strip tags via BeautifulSoup, then apply heading-based split like Markdown. | 800 tokens soft limit | 120 tokens |

### Chunk Validation (PRD Section 5.1, Point 4)
- Reject chunks < 20 tokens.
- Reject chunks with no alphanumeric content.
- Reject 100% duplicate chunks within the same document.

### Current Code Gap
- My `indexing.py` uses a **naive word-count splitter** — it splits every document type the same way. No heading awareness, no sheet-per-chunk logic, no slide-per-chunk logic. This must be rewritten.

---

## 5. Optional LLM Pass for Chunk Boundary Refinement

### Your Proposal
After algorithmic chunking, run an optional LLM pass to refine chunk boundaries.

### My Assessment: Good Idea, But With Guardrails

#### Pros
- The LLM can merge broken sentences across chunk boundaries.
- It can split a chunk that contains two unrelated topics.
- Better retrieval quality — each chunk is a self-contained "thought unit."

#### Cons / Guardrails Needed
- The LLM **must not modify the text content**. It should only suggest split/merge points.
- Must be optional and configurable. If Ollama is down, algorithmic chunks should still work.
- Should run as part of the ingestion cron, not at upload time. Keeps it non-blocking.

---

## 6. File Type Validation (Client + Server)

### PRD Allowed Types (Section 4.1)
`PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, HTML, JSON, XML, MD, TXT`

### Current Code Status

#### Server-Side ([document.py API](file:///C:/Users/RENTKA/Desktop/Work/Study/Himshikher%202026%20-%20IIT%20Mandi/Projects/2.%20Capstone%20project/backend/app/api/document.py))
- ✅ Already validates extensions: `.pdf, .doc, .docx, .xls, .xlsx, .ppt, .pptx, .html, .json, .xml, .md, .txt`

#### Client-Side ([DocumentUpload.tsx](file:///C:/Users/RENTKA/Desktop/Work/Study/Himshikher%202026%20-%20IIT%20Mandi/Projects/2.%20Capstone%20project/frontend/src/pages/DocumentUpload.tsx))
- ❌ No `accept` attribute on the file input. User can select any file type. Only shows text saying "Allowed formats" but does not enforce it.
- **Fix needed**: Add `accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.html,.json,.xml,.md,.txt"` to the `<input type="file">` element.
- **Fix needed**: Add JavaScript validation on `onChange` to reject disallowed extensions before upload.

---

## 7. Cron Design — 5-Minute Ingestion + Admin Controls

### Your Proposal
- Cron runs every 5 minutes.
- Checks a DB flag to see if it is already running.
- Picks up `APPROVED` documents, processes them, marks `INGESTED`.
- Separate retirement cron picks up `RETIRED` documents, de-indexes them, marks `REMOVED`.
- Admin page shows cron status (running/idle, last run time) and a manual trigger button.

### My Assessment: Production-Grade Design

#### Pros
- **Non-blocking**: Heavy embedding work happens in background. Users never wait.
- **Self-healing**: If cron fails on one document, it moves to the next. Failed document stays `APPROVED` and gets retried.
- **Observable**: Admin can see cron health at a glance.
- **Controllable**: Manual trigger lets admin force-process urgent documents.

#### Implementation Notes
- Use a `SystemConfiguration` entry like `ingestion_cron_status` with values `IDLE`, `RUNNING`, and a `ingestion_cron_last_run` timestamp.
- The cron function should: check lock → set `RUNNING` → process loop → set `IDLE` + update timestamp.
- If the server crashes mid-processing, the lock stays `RUNNING`. Need a **stale lock timeout** (e.g. if `RUNNING` for more than 30 minutes, force-reset to `IDLE`).

---

## 8. Summary of What Needs to Change in Code

### Database Schema Changes
- Increase `Document.status` column width to `String(10)`.
- Remove `access_type`, `uploaded_team_id`, `uploaded_department_id` from `Document` model.
- Remove `DocumentSharePermission` table.
- Create new `DocumentAccessScope` table (`id`, `document_id`, `access_type`, `access_identifier`, `status`, `created_at`).
- Keep `DocumentAccessHistory` for audit trail.
- Add `SystemConfiguration` entries for cron lock and timestamp.

### Backend Logic Changes
- Remove inline indexing from `submit_review()` in the API.
- Rewrite `indexing.py` with document-type-specific chunking strategies (per PRD Section 5.1).
- Add optional LLM chunk refinement pass.
- Add chunk validation (reject < 20 tokens, no alphanumeric, duplicates).
- Create cron function for ingestion (`APPROVED` → `INGESTED`).
- Create cron function for retirement (`RETIRED` → `REMOVED`).
- Create admin API endpoints for cron status and manual trigger.
- Rewrite `get_user_allowed_rag_document_ids()` to query `DocumentAccessScope` table.
- Backfill 4 existing documents with `access_type = 'self'` scope rows.

### Frontend Changes
- Add `accept` attribute and JS validation to the file input.
- Update the Access Type dropdown to insert rows into `DocumentAccessScope` instead of setting a column.
- Build admin cron management page (status, last run, manual trigger).

### What to Keep As-Is
- `DocumentAccessHistory` table (audit trail) ✅
- Full text extraction functions in `indexing.py` ✅
- Embedding generation via Ollama ✅
- Qdrant and Whoosh storage logic ✅
