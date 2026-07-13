# Vardh Document Intelligence System — PRD Analysis

An enterprise-readiness review of the current PRD. Each section lists what works well, what is weak, what needs fixing now, and what to add later.

---

## Section 1: Objective and System Overview

### Pros
- The "100% offline, air-gapped" constraint is stated right at the top. Any engineer or auditor who picks up this document knows immediately that the system cannot call external services. This is rare and valuable in enterprise PRDs.
- The scope is narrow and clear: process compliance files, let authorised users ask questions. No scope creep into analytics dashboards or reporting portals.

### Cons
- The PRD does not state who the target customer is. "Enterprise environments" is vague. A bank, a pharma company, and a defence contractor have different compliance regimes. Without a named customer profile, engineers will make wrong assumptions during implementation.
- There is no mention of deployment scale. How many users? How many documents? Tens or thousands? This affects database choice, queue sizing, and hardware requirements.
- No mention of the regulatory standards this system must comply with (e.g. RBI NBFC guidelines, ISO 27001, SOC 2, DPDPA). Without naming them, the security design cannot be validated against real audit checklists.

### Corrections
- Add a "Target Customer Profile" paragraph. Example: "Mid-size NBFCs (Non-Banking Financial Companies) in India with 200–2,000 employees, handling RBI-regulated compliance data."
- Add a "Scale Assumptions" paragraph. Example: "Initial deployment: up to 500 users, 10,000 documents, 50 concurrent chat sessions."
- Name at least one compliance standard the system must satisfy.

### Future Enhancements
- Add a "Non-Goals" section explicitly. Stating what the system will NOT do (e.g. "will not generate new policies", "will not perform document classification beyond tagging") prevents scope creep during development.

---

## Section 2: User Roles and Permissions

### Pros
- Two clean roles (Admin, User) keeps the RBAC model simple. Simple RBAC is easier to audit and harder to misconfigure.
- Admin capabilities are clearly listed — account management, org structure management, audit log access, and general document uploads.

### Cons
- **No "Super Admin" vs "Admin" separation.** The PRD mentions "first admin" in other sections (self-reporting manager, configures queue timers) but Section 2 treats all admins as equal. In real enterprises, there is always one account that bootstraps the system and has recovery powers. If a regular admin accidentally deletes the first admin, the system is bricked.
- **No account deactivation vs deletion distinction.** "Disables user accounts" is mentioned but the PRD does not say what happens to the disabled user's documents, pending approvals, active access grants, and chat history. In real organisations, people go on maternity leave, get suspended during investigations, or resign. Each case needs different treatment.
- **No self-service for users.** Users cannot update their own password or profile. Every change goes through admin. For an enterprise with 500+ users, this creates a bottleneck where the admin spends half their day resetting passwords.
- **Missing: read-only audit role.** In regulated industries (banks, NBFCs), the compliance officer or internal auditor needs read-only access to audit logs without having full admin powers. The current PRD forces them to be an admin, which violates the principle of least privilege.

### Corrections
- Introduce a "Super Admin" role (or flag the first admin as "System Owner") with exclusive powers: system configuration, first-admin recovery, and full data export.
- Define what happens to a user's data when their account is disabled: documents remain, pending approvals get reassigned, active access grants get revoked, chat history is preserved but the account cannot log in.
- Allow users to change their own password.

### Future Enhancements
- Add an "Auditor" role with read-only access to audit logs, document metadata, and access request history. No document upload, no chat, no configuration changes.
- Add delegation. When a Department Head goes on leave, they should be able to delegate their approval authority to a deputy for a fixed period.

---

## Section 3: Organizational Structure and Entities

### Pros
- The vertical (reporting manager) and horizontal (cross-department teams) model is realistic. Most Indian enterprises operate exactly this way — you report to one boss but work across multiple teams.
- The constraint that a Team Lead must belong to the department that owns the team is smart. It prevents orphan teams where nobody in the department knows what the team is doing.
- Allowing users to belong to multiple teams across departments models matrix organisations well.

### Cons
- **No org chart depth limit.** The PRD allows unlimited reporting chain depth. In practice, if someone builds a 15-level deep hierarchy, every "subordinate visibility" query becomes a recursive SQL nightmare. The PRD should state a soft depth limit (e.g. 10 levels) and warn about performance.
- **No handling of circular reporting.** What stops Admin A from setting Admin B as their manager, and Admin B setting Admin A as their manager? The PRD does not require cycle detection.
- **Department Head is not defined as a system role.** The PRD says departments have heads and teams have leads, but these are mentioned as organisational facts, not as system-level roles with specific permissions. The system has no way to enforce "only the Department Head can approve department-scoped documents" because it does not know who the Department Head is at the role level.
- **No handling of empty teams or departments.** What happens when all members leave a team? Can a department exist with no team? Can a team exist with no members? These edge cases will cause UI errors and broken queries.

### Corrections
- Add a `department_head_id` field to the Department entity. Add a `team_lead_id` field to the Team entity. These must be foreign keys to the User table.
- Add cycle detection for reporting manager assignments. The system must reject any assignment that would create a circular chain.
- Define minimum membership rules. A department must have at least one user (the head). A team must have at least one member (the lead).

### Future Enhancements
- Support for "Acting" or "Interim" heads and leads. In real enterprises, the Department Head goes on leave and someone acts in their place temporarily. The system should support time-bound role delegation.
- Org chart visualisation. A simple tree view of the reporting hierarchy helps admins spot broken chains and orphan users.

---

## Section 4: Document Management and Ingestion Workflow

### Pros
- The two-phase security scan (heuristic first, then LLM) is well thought out. The fast regex pass catches obvious attacks cheaply. The LLM pass catches sophisticated injections that regex misses. This layered approach reduces compute cost because most files will pass the regex check and never need the expensive LLM scan.
- Multi-approver workflow with "all must approve" is the correct pattern for compliance documents. A single approver creates a single point of failure — one compromised account can approve anything.
- Duplicate file detection before processing saves storage and compute.
- Queue-based processing with configurable intervals is operationally sound. It prevents the system from choking when 50 users upload files at the same time.

### Cons
- **No file size limit.** Without a maximum file size, a user can upload a 2 GB PDF and crash the parsing queue, the LLM context window check, and possibly the disk. Every enterprise system needs a hard file size cap.
- **No maximum number of approvers.** If a user selects 20 approvers, the document will sit in pending state for weeks. A practical cap (e.g. 5 approvers) keeps the workflow moving.
- **No approval timeout.** What happens if an approver ignores the request for 30 days? The document sits in limbo forever. There is no escalation path or auto-rejection.
- **No notification system.** The PRD says the system "notifies the uploader" on rejection, but there is no notification mechanism defined anywhere. Is it an in-app notification? An email? A dashboard badge? Without a notification system, users will never know their file was rejected or approved.
- **Rejection reason is one-way.** When an approver rejects with a reason, the uploader sees the reason but cannot respond or appeal. In real enterprises, rejections often happen because of a misunderstanding. The uploader should be able to add a note and re-submit (which triggers a new version, already covered), but the conversation thread around the rejection is lost.
- **Ownership transfer has no audit trail specified.** Bulk transfers are mentioned but there is no requirement to log who transferred what, when, and why. In regulated environments, every ownership change must be traceable.
- **"Same file" detection is undefined.** How does the system determine two files are "the same"? File name? SHA-256 hash of content? What if the user uploads a slightly modified version with the same name? The PRD does not specify the matching algorithm.

### Corrections
- Add a maximum file size (e.g. 100 MB) configurable by admin.
- Add a maximum approver count (e.g. 5) per document.
- Add an approval timeout (e.g. 14 days). After timeout, the system sends a reminder. After 28 days, it auto-rejects with reason "Approval timeout" and notifies the uploader.
- Define a notification mechanism. At minimum: an in-app notification centre where users see pending actions, approvals, rejections, and access requests.
- Define "same file" detection: SHA-256 hash of file content. If the hash matches an existing document (any version), warn the user and ask whether to proceed.
- Add audit trail for ownership transfers: log `from_user`, `to_user`, `document_id`, `timestamp`, `initiated_by` (user or admin).

### Future Enhancements
- Virus/malware scanning of uploaded files before processing. Even in an air-gapped environment, USB drives can carry infected files.
- OCR support for scanned PDFs. Many compliance departments still work with scanned paper documents. Without OCR, these files produce empty chunks.
- Drag-and-drop bulk upload with progress bar.

---

## Section 5: RAG Ingestion and Dynamic Search Scope (ACL)

### Pros
- **The dynamic query-time filtering design is the best architectural decision in this PRD.** By storing only `document_id` in the vector index and resolving access at query time from the relational database, the system avoids the expensive and error-prone pattern of updating thousands of vector chunks whenever a user moves teams. This is genuinely enterprise-grade thinking.
- The separation of Qdrant (semantic) and Whoosh (keyword) with RRF merge gives the system both precision (exact term matches) and recall (meaning-based matches). This is the standard pattern used by production RAG systems.
- The document access request system with temporary/permanent options and instant revocation is practical. It models real-world "I need to see the finance policy for this audit" requests.

### Cons
- **The SQL query to compute allowed `document_ids` at every chat turn could become expensive.** For a user who belongs to 5 teams across 3 departments, with 200 active access grants, the SQL join across users, teams, departments, documents, and access_requests tables will grow complex. Without caching or a materialised view, this query runs on every single chat message.
- **No caching layer.** The same user asking 10 questions in 5 minutes will trigger 10 identical SQL permission queries. A short-lived cache (e.g. 60 seconds TTL) of allowed document IDs per user would cut database load by 90% without sacrificing security.
- **"LLM chooses chunking strategy" is dangerously vague.** The PRD says the LLM should choose the chunking strategy. This is an extremely hard problem. Which LLM? With what prompt? What are the available strategies? What happens when the LLM picks a bad strategy? There is no fallback, no validation, and no human override. This single line could become the most unreliable part of the entire system.
- **No chunk quality validation.** After chunking, the system does not verify that chunks are meaningful. A chunk could be empty, contain only headers, or be a table that lost its structure during parsing. These junk chunks pollute search results.
- **Document access request listing does not show document preview.** Users are expected to request access to documents they have never seen. They only know the title and owner name. In practice, users need at least a one-line summary or abstract to know whether a document is worth requesting.

### Corrections
- Add a permission cache: compute and cache each user's allowed `document_ids` with a 60-second TTL. Invalidate the cache on access grant, revocation, team change, or department change.
- Replace "LLM chooses chunking strategy" with a deterministic, rule-based chunking system:
  - PDFs and DOCX: split at heading boundaries (section-aware), soft limit 800 tokens, overlap 120 tokens.
  - Spreadsheets: one chunk per sheet, with row/column context preserved.
  - Presentations: one chunk per slide.
  - JSON/XML: split at top-level keys or elements.
  - Markdown and TXT: split at heading boundaries or double newlines.
- Add chunk validation: reject chunks shorter than 20 tokens (likely garbage), chunks with no alphanumeric content (likely formatting artefacts), and chunks that are 100% duplicate of another chunk in the same document.
- Add a `summary` or `abstract` field to the document metadata. This can be auto-generated by the LLM during ingestion. Show this summary in the access request listing.

### Future Enhancements
- Add a "document search" page where users can browse all documents they have access to, with full-text search on title and summary. This reduces the need for chat-based discovery.
- Add analytics on chunk retrieval frequency. Chunks that are never retrieved might indicate poor chunking quality. Chunks retrieved very frequently might need to be promoted or highlighted.
- Support for incremental re-indexing when a document version is updated. Instead of deleting all old chunks and re-indexing from scratch, diff the old and new versions and update only changed sections.

---

## Section 6: Chat Sessions and Security

### Pros
- Preserving old conversation history even when document access has changed is a thoughtful decision. It respects the fact that the AI's previous answers were valid at the time they were given. Deleting history would be dishonest and confusing.
- The "block and warn" approach to prompt injection (not terminate session) is practical. Users make innocent mistakes that trigger false positives. Terminating their session for typing something that looks suspicious would create frustration and support tickets.
- Allowing users to search sessions by title and keywords makes long-term use practical. After 6 months, a user might have 200 sessions. Without search, the feature is unusable.

### Cons
- **No conversation context window management.** The PRD does not specify how the system handles long conversations. After 50 turns, the conversation history will exceed the LLM's 8192-token context window. The system needs a strategy: summarise older turns, use a sliding window, or truncate.
- **No rate limiting on chat messages.** Without rate limiting, a script or a frustrated user can spam the chat endpoint with 100 messages per minute, overloading the LLM and the security scanner.
- **No "thinking" or "processing" feedback.** RAG queries that hit a large document set and run through reranking can take 10–30 seconds. The PRD does not specify whether the frontend shows a loading indicator, a progress bar, or streaming tokens. Without feedback, users will assume the system is broken and re-submit.
- **No export or share functionality for chat sessions.** In enterprise settings, people need to share AI answers with colleagues. "The system said X about policy Y" is a common workflow. Without export (PDF, copy-to-clipboard), users will screenshot, which is worse for security and traceability.
- **Security scan on chat messages uses the same hybrid approach as file scanning, but this is not explicitly stated.** The PRD should clarify whether chat message scanning uses the full rule-based + LLM pipeline or just the fast heuristic check (since chat messages are short and latency matters).

### Corrections
- Add conversation context management: use a sliding window of the last N turns (e.g. 10 turns) plus a one-paragraph summary of older turns generated by the LLM. This keeps the context within the 8192-token limit.
- Add rate limiting: maximum 10 messages per minute per user. Return HTTP 429 if exceeded.
- Specify streaming response: the frontend should display LLM tokens as they arrive (streaming via Server-Sent Events or WebSocket). Show a "Thinking..." indicator during the retrieval and reranking phase.
- For chat message security scanning, use only the heuristic (regex/keyword) check. The LLM-based scan adds too much latency to each chat turn. If the heuristic check flags a message, block it. If it passes, proceed.

### Future Enhancements
- Chat session export to PDF with citations.
- "Share this answer" feature that generates a read-only link (internal only) to a specific AI response, with the source documents cited.
- Suggested follow-up questions after each AI response to guide the user deeper into the topic.
- Feedback buttons (thumbs up/down) on AI responses to track answer quality over time.

---

## Section 7: Technical Architecture and Local Stack

### Pros
- The tech stack is mature and well-tested. FastAPI, Qdrant, Ollama, and SQLite/PostgreSQL are all production-ready tools with active communities.
- Using Docker Compose for orchestration makes deployment repeatable. An IT team can deploy the system on a new server by running one command.
- SHA-256 hashing of queries and responses before logging is the correct privacy pattern. It allows audit counting (how many queries per day) without exposing sensitive content.

### Cons
- **No backup and restore strategy.** An air-gapped enterprise system cannot use cloud backups. The PRD does not specify how to back up the SQLite/PostgreSQL database, the Qdrant vector data, the Whoosh index, and the uploaded files. If the server's hard drive fails, everything is lost.
- **No health check or monitoring.** The PRD does not specify how the admin knows whether the system is healthy. Is Ollama responding? Is Qdrant running? Is the disk 95% full? Without health checks, the first sign of trouble is a user complaint.
- **No HTTPS or TLS.** The system runs on HTTP. Even on an air-gapped network, this means passwords and JWT tokens travel in plain text on the local network. Any network sniffer on the same LAN can capture credentials.
- **`qwen3:1.7b` is very small for enterprise compliance work.** A 1.7B parameter model will struggle with complex compliance questions that require reasoning over multiple policy sections. It will hallucinate more often than a larger model. The PRD should specify minimum hardware requirements and recommend model sizes based on available GPU memory.
- **No database migration strategy.** When version 2 of the system adds new tables or columns, how does the database schema get updated without losing data? The PRD does not mention Alembic (the standard tool for FastAPI/SQLAlchemy migrations).
- **Whoosh is single-threaded and does not scale well.** For a system with 10,000+ documents and concurrent searches, Whoosh will become a bottleneck. The PRD should acknowledge this limitation and name a migration path (e.g. Meilisearch or Typesense for future versions).
- **No configuration management.** The PRD mentions "configurable by config file" in several places but does not define the config file format, location, or validation rules. This will lead to inconsistent configuration handling across modules.

### Corrections
- Add a "Backup and Restore" section. At minimum: daily automated backup of PostgreSQL, Qdrant snapshots, and uploaded files to an external drive or NAS. Include a restore procedure.
- Add TLS/HTTPS requirement. Even on an air-gapped network, use self-signed certificates. The system should refuse to start without TLS configured (or with an explicit `--insecure` flag for development only).
- Add a `/health` endpoint that checks: database connectivity, Qdrant status, Ollama model availability, disk space, and memory usage. Admin dashboard should surface this.
- Add Alembic for database migrations. Every schema change must be a versioned migration script.
- Define a single `config.yaml` (or `.env`) file at project root with all configurable values: LLM model name, embedding model name, reranker model name, chunk size, queue interval, database URL, Qdrant URL, log level.

### Future Enhancements
- **GPU auto-detection and model recommendation.** On first run, detect available GPU memory and recommend the largest model that fits (e.g. `qwen3:8b` for 12 GB VRAM, `qwen3:1.7b` for 4 GB VRAM).
- **Horizontal scaling.** The current architecture is single-server. For larger enterprises (2,000+ users), define a path to run multiple FastAPI workers behind a load balancer, with a shared PostgreSQL and Qdrant cluster.
- **Automated end-to-end testing.** A test suite that uploads a document, approves it, asks a question, and verifies the answer contains the correct citation. This catches regressions before deployment.
- **Admin dashboard.** A dedicated panel showing: system health, active users, documents in queue, approval backlog, failed security scans, disk usage, and LLM response latency percentiles.
- **Data retention policy.** Audit logs and chat history should have a configurable retention period (e.g. 365 days). After expiry, the system should archive or purge old records.

---

## Cross-Cutting Gaps (not in any single section)

### Missing from the PRD entirely
- **Error handling philosophy.** The PRD does not specify how the system handles failures. What happens when Ollama is down? When Qdrant runs out of disk? When the LLM returns garbage? Each failure mode needs a defined user-facing message and a backend recovery path.
- **Internationalisation (i18n).** The PRD assumes English. If the system is deployed in India, it will need to handle documents in Hindi, Tamil, Marathi, and other languages. The embedding model (`nomic-embed-text`) and the LLM (`qwen3:1.7b`) may not handle Indian languages well.
- **Accessibility.** No mention of WCAG compliance for the frontend. Government and banking clients in India increasingly require accessible interfaces.
- **Performance benchmarks.** No SLA or target response times. "The chat should respond within X seconds for 95% of queries" is missing. Without this, there is no way to test whether the system is fast enough.
- **Data export and portability.** If the customer decides to switch to a different system, how do they export all their documents, chat history, and access logs? Data lock-in is a deal-breaker for enterprise procurement.
