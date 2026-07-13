# Findings — 001: PRD creation

> Research notes, code samples, references. Append after every 2 view-style
> operations (Read / Grep / WebFetch). The 2-Action Rule.

## Sources Reviewed

| When | What | Where (file/url) |
|---|---|---|
| 05-07-2026 02:23 PM IST | Input PRD Reference | docs/references/CISO_Chatbot_PRD.md |
| 05-07-2026 02:23 PM IST | Input Pre Structure | docs/references/Project pre structuree.txt |

## Findings

### 2026-07-05T14:31:37+05:30 — Interview Question 1: File Prompt Injection Scanning

- **Question**: How should the system scan uploaded files for prompt injection or AI security issues in the offline environment?
- **Answer**: Option 3 (hybrid approach: rule-based checks followed by a local model check).
- **Implication**: The PRD must define a two-phase check: first run fast regex/heuristics on text, then query `gemma2:9b` to verify safety.

### 2026-07-05T14:43:35+05:30 — Interview Question 2: Document Tag Updates & Access System

- **Question**: When a user changes department or team, how should the access tags on their existing documents update?
- **Answer**: Access is resolved dynamically at query time based on the user's current team/department tags. They lose access to the old team/department documents immediately.
- **New Feature Requirements**:
  - **Document Access Request**: Users can request temporary (with expiry) or permanent access to specific documents across the entire organisation.
  - **Approval/Revocation**: The document owner approves/rejects requests. Owners can view pending/approved requests and revoke access at any time, which must reflect instantly.
  - **Ownership Transfer**: System must support transferring document ownership from one user to another.
- **Implication**: The PRD must specify database schemas and RAG logic for user-document permissions, access requests (with active/expiry states), and ownership transfers.

### 2026-07-05T14:48:13+05:30 — Interview Question 3: Document Approval Routing

- **Question**: How are uploaded documents routed for approval based on their scope (User, Team, Department, General)?
- **Answer**: Option 3 (the uploader chooses eligible approvers from a list). Multiple approvers are allowed, and all selected approvers must approve the document for it to be active. If any approver rejects, the document is rejected.
- **Implication**: The document approval model must support a multi-approver workflow (e.g. tracking approval status from each selected approver). Only when all approve does the document status change to `approved` and enter the RAG ingestion queue.

### 2026-07-05T15:20:50+05:30 — Interview Question 4: Dynamic RAG Security Filtering

- **Question**: How should the system enforce document access scope during RAG retrieval?
- **Answer**: Use dynamic query-time filtering via the relational database (SQLite/PostgreSQL).
- **Detail**:
  - Store chunks in Qdrant and Whoosh tagged only with their `document_id`.
  - The relational database remains the single source of truth for user departments, teams, document ownership, and active access requests.
  - At query time, the FastAPI backend runs a fast SQL query to fetch all `document_ids` the user is authorized to access (based on ownership, current department/teams, and active/unexpired access requests).
  - The backend then filters Qdrant and Whoosh searches strictly to this list of `document_ids`.
- **Implication**: This eliminates the need to update Qdrant or Whoosh chunks when user departments/teams change, ownership is transferred, or access is revoked. It is 100% secure and free of sync errors.

### 2026-07-05T15:21:30+05:30 — Interview Question 5: Conversation Security & Prompt Injection Handling

- **Question**: In the chat conversation, when a prompt injection or LLM security issue is detected in a user's message, how should the system respond?
- **Answer**: Option 1 (Block the message: prevent processing, display a security policy warning, log to audit log, but keep the session active).
- **Implication**: The backend chat API must scan incoming user messages before sending them to the RAG or LLM. If flagged, it returns a 400 Bad Request with a clear warning and logs the event asynchronously.
