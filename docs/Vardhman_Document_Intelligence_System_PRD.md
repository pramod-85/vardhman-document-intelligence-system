# Product Requirements Document (PRD): Vardhman Document Intelligence System

## 1. Objective and System Overview

The Vardhman Document Intelligence System is a secure, 100% offline, air-gapped Retrieval-Augmented Generation (RAG) assistant. It is built for enterprise environments that handle sensitive compliance data. The system must run entirely inside an isolated local environment with an **air-gapped deployment profile**. This means no outbound network calls, telemetry, or external API usage are permitted. Deployment artifacts must be self-contained installers with all dependencies and models baked in.

The system processes uploaded policy and compliance files. It lets users run natural language queries against approved documents within their allowed access scope.

### 1.1 Target Customer Profile
Mid-size to large enterprises in regulated industries (e.g. NBFCs, banks, insurance companies, pharma companies) in India with 200–2,000 employees. These organisations handle compliance data governed by RBI, SEBI, IRDAI, DPDPA and require strict data privacy.

### 1.2 Scale Assumptions
- Up to 500 concurrent users.
- Up to 10,000 documents in the system.
- Up to 50 concurrent chat sessions.
- These are initial targets. The architecture must allow growth beyond these numbers without a full rewrite.

### 1.3 Hardware Requirements
To support a 7B+ parameter model, vector database, and concurrent users, the following hardware sizing is required:
- **Minimum**: 8-core CPU, 32GB System RAM, 500GB NVMe SSD, 1x NVIDIA RTX 4090 (24GB VRAM) or equivalent Data Center GPU (e.g., L4, A10g).
- **Recommended**: 16-core CPU, 64GB System RAM, 1TB NVMe SSD, 1x NVIDIA A100 (40GB/80GB) or 2x 24GB GPUs.

### 1.4 Compliance Standards
The system design must satisfy the following standards:
- **DPDPA (Digital Personal Data Protection Act, 2023)**: No PII logging, user consent tracking, data minimisation.
- **ISO 27001**: Information security management controls for access, audit, and encryption.
- **RBI NBFC Guidelines (where applicable)**: Data localisation, audit trail retention, access control.

### 1.5 Non-Goals
The system will NOT:
- Generate new policy documents or reports.
- Classify documents into categories beyond user-assigned tags.
- Perform real-time collaboration (shared editing, co-authoring).
- Replace existing DMS (Document Management Systems) — it reads and indexes documents, it does not manage document lifecycles beyond approval, versioning, and retention expiry.

---

## 2. User Roles and Permissions

The system has the following user roles:

1. **Super Admin** (System Owner):
   - The first user bootstrapped during system setup.
   - Cannot be deleted or disabled by any other admin.
   - **Recovery Mechanism**: Requires a physical hardware token or a secure config-file-based rescue password to recover a locked-out Super Admin account.
   - Has all Admin powers plus exclusive access to: database-stored system configuration (queue timers, model selection, TLS settings, approval limits, retrieval settings), full data export, user recovery, and database backup/restore.
   - Acts as their own reporting manager.
2. **System Admin**:
   - Manages infrastructure, backups, system health, and technical configurations.
   - Cannot modify organizational structures or view business documents.
3. **Org Admin**:
   - Adds, edits, and disables user accounts.
   - Creates and manages departments, teams, and designations.
   - Assigns designations, departments, and teams to users.
   - Views system audit logs.
   - Uploads system-wide "general" files (like HR policies).
4. **User**:
   - Uploads documents.
   - Approves or rejects documents uploaded by subordinates or sent explicitly to them.
   - Reviews status of their own uploaded files.
   - Requests temporary or permanent access to specific files.
   - Approves, rejects, or revokes access requests for files they own.
   - Conducts secure chat sessions with the AI assistant.
   - Changes their own password.
5. **Auditor** (future enhancement):
   - Read-only access to audit logs, document metadata, and access request history.
   - Cannot upload documents, chat, or change configuration.

### 2.1 Account Deactivation Rules
When a user account is disabled:
- The account cannot log in.
- All documents owned by the user remain in the system. Ownership does not change automatically — an Org Admin must transfer ownership manually or in bulk.
- All pending approvals assigned to the disabled user are reassigned to their reporting manager.
- All active access grants issued by the disabled user remain valid until expiry or manual revocation by the new document owner.
- Chat history is preserved (read-only for admins).

### 2.2 Self-Service
- All users can change their own password from their profile page.
- Password change requires entering the current password and the new password.

---

## 3. Organizational Structure and Entities

The system models the organization using a hybrid vertical and horizontal structure.

### 3.1 Entities
- **Department**: Represents a business unit. Each department has one designated Department Head, stored as `department_head_id` (foreign key to the User table).
- **Team**: Represents a working group. A team is associated with exactly one department. Each team has one designated Team Lead, stored as `team_lead_id` (foreign key to the User table).
- **Designation**: Represents a job title or rank.
- **Document**: Represents an uploaded file.
- **User**: Represents an employee. Each user record contains `first_name`, `last_name`, `email`, and dynamic manager relationships.

### 3.2 Vertical Hierarchy (Reporting Lines)
- Every user belongs to exactly one department and holds exactly one designation.
- Every user (except the Super Admin) must have **one primary reporting manager**, and may optionally have **multiple dotted-line managers** (modeled via a `user_managers` junction table) to support matrix organizations.
- The Super Admin acts as their own reporting manager.
- **Cycle Detection**: The system must reject any reporting manager assignment that would create a circular chain.
- **Depth Limit**: The reporting chain depth is soft-capped at 10 levels.

### 3.3 Horizontal Hierarchy (Teams)
- A team belongs to one department.
- A team can have members from multiple departments to support cross-department work.
- A user can be associated with multiple teams across different departments.

### 3.4 Minimum Membership Rules
- A department must have at least one user (the Department Head).
- A team must have at least one member (the Team Lead).
- Empty teams (zero members) are automatically archived.

---

## 4. Document Management and Ingestion Workflow

All users can upload files. The ingestion process has four stages.

### 4.1 Allowed File Formats
The system supports: PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, HTML, JSON, XML, MD, TXT.

### 4.2 File Upload Constraints and Storage
- **Base Directory**: The base directory path for document storage is loaded from the static `config.yaml` file.
- **Subdirectory Partitioning**: Uploaded files are saved in a subfolder tree organized by `year/month/week/date/` (e.g. `2026/07/week_27/06/`).
- **Name Collisions**: Each file is saved with a UUID prepended to its original filename (e.g. `{UUID}_{filename}`) to guarantee uniqueness and prevent file overrides.
- **Maximum file size**: 100 MB per file (configurable in database by Super Admin).
- **Duplicate detection**: The system computes a SHA-256 hash of the uploaded file's content. If the hash matches any existing document that the user has permission to access (owned by them, general level, or within their department/team scope), the system warns the user and asks whether to proceed. It does not check or warn against documents outside the user's access scope to prevent privacy leaks.

### 4.3 Security Scan (Pre-ingestion)
The process runs as a background queue continuously (24/7). A separate log of queue runs is maintained and visible to System Admins.

Each uploaded file must undergo an automated security scan before it is saved:
1. **Rule-Based Heuristic Scan**: The system runs fast checks using regex and keywords stored in a dedicated `heuristic_rules` database table. This table separates basic keywords from base64-encoded command patterns, both pre-loaded with default entries during installation.
2. **Local Model Scan**: If the heuristic check passes, the system queries a local safety model to evaluate the file contents.
3. **Heuristic Update Loop**: If the Local Model Scan detects a new prompt injection trigger or malicious command not found in the `heuristic_rules` table, the system automatically adds it to the table with a `pending_review` status and triggers an immediate in-app notification to the Super Admin.
4. **Outcome**: If the system detects any prompt injection or AI safety risk, the file is rejected immediately. The system logs the failure and notifies the uploader and the Super Admin. If the file is clean, the system saves the file and moves it to the approval stage.

### 4.4 Multi-Approver Workflow
The uploader selects required approvers from a list of eligible managers and leads:
- **Maximum approvers**: Up to 5 approvers per document, minimum 2 approvers(configurable by Super Admin).
- All selected approvers must approve the file.
- If any selected approver rejects the file, the document is rejected. Rejections require selecting a **structured rejection reason** (from a dropdown) along with free-text justification for analytics purposes.
- **Approval Escalation**: If an approver does not act within 14 days (configurable by Super Admin), the system sends a reminder. After 21 days (configurable by Super Admin), the request **auto-escalates** to their primary reporting manager.

### 4.5 Document Expiration & Retention
- **Retention Policy**: Documents can be assigned an expiry or retention period (e.g., 7 years) (configurable by Super Admin). Once a document passes its regulatory retention period, the system will auto-archive it and remove it from the active vector index.

### 4.6 Notification System
The system has an in-app notification centre. Notifications are generated for:
- Document upload approved / rejected.
- Document approval request received / escalated.
- Access request received / approved / rejected / revoked / expired.
- Security scan failure.
- Ownership transfer completed.

### 4.7 Versioning and Subordinate Visibility
- **Versioning**: Users can upload new versions of documents. New versions go through full security scanning and multi-approver workflows.
- **Subordinate Visibility**: Users can view all uploaded documents and their statuses for their entire reporting hierarchy (primary and dotted-line).

### 4.8 Ownership Transfer
- Users or Org Admins can transfer document ownership.
- **Audit trail**: Every ownership transfer is logged with: `from_user`, `to_user`, `document_id`, `timestamp`, `initiated_by`, and `reason`.

---

## 5. RAG Ingestion and Dynamic Search Scope (ACL)

### 5.1 Ingestion Process
1. **Parsing and Chunking**: The system parses approved files using deterministic, rule-based chunking per file type. Chunk sizes and **overlaps are configurable per document type** (e.g., legal documents can have a larger overlap to preserve cross-references). The default rules are:
   - **PDFs and DOCX**: Split at heading boundaries (section-aware). Soft limit of 800 tokens per chunk, overlap of 120 tokens. If a section exceeds 800 tokens, split at paragraph breaks.
   - **Spreadsheets (XLS, XLSX)**: One chunk per sheet. Row and column context is preserved as structured text.
   - **Presentations (PPT, PPTX)**: One chunk per slide. Slide title becomes the chunk heading.
   - **JSON and XML**: Split at top-level keys or elements. Nested structures are flattened with path context.
   - **Markdown and TXT**: Split at heading boundaries (lines starting with `#`) or double newlines. Same 800-token soft limit and 120-token overlap.
   - **HTML**: Strip tags, then apply the same heading-based split as Markdown.
2. **Chunk Validation**: Reject chunks < 20 tokens, no alphanumeric content, or 100% duplicate chunks within the same document.
3. **Document Summary Generation**: During ingestion, the system queries the LLM to generate a one-paragraph summary.
4. **Vectorization**: Vector embeddings are generated for each chunk using `nomic-embed-text`.
5. **Storage**: Vectors saved in Qdrant; text and metadata saved in Whoosh.
6. **Metadata Tagging**: Chunks are tagged strictly with their `document_id`.

### 5.2 Dynamic Query-Time Filtering
The relational database holds the organizational structure, owners, and access rights.

When a user submits a query:
1. The backend runs an SQL query to retrieve all `document_ids` the user can access (owned, general, department-scoped, team-scoped, or explicitly granted).
2. The backend passes this list as a dynamic filter to Qdrant and Whoosh.
3. Access privileges update instantly without rewriting vector chunk metadata.

### 5.3 Configurable Retrieval
- **Top-K Retrieval**: The number of chunks retrieved (K) is configurable per user role(configurable by Super Admin) (e.g., Org Admins retrieve 50 chunks for deep analysis, regular Users retrieve 20 chunks for fast Q&A).

### 5.4 Permission Cache
Maintains a short-lived permission cache (key: `user_id`, value: `document_ids`, TTL: 60s). It invalidates instantly upon access changes or org structural changes.

### 5.5 Document Access Request System
- Users can request access to documents (temporary or permanent). The request page lists documents by title, owner, and auto-generated summary with search for keywords from title and summary.

---

## 6. Chat Sessions and Security

### 6.1 Chat Sessions & Auto-Titling
- **Storage**: All chat sessions and individual message logs are stored in the relational database, permitting full history retrieval and dynamic ACL checks.
- **Auto-Titling**: After the first 3 conversation turns, the LLM will automatically suggest a contextual title for the chat session.
- Users can resume any conversation session. Old replies about restricted documents remain readable, but new AI queries against those documents will be blocked.

### 6.2 Conversation Context Management
- A sliding window of the last 10 conversation turns is maintained.
- Older turns are summarized by the LLM and prepended to the context to stay within the 8192-token window limit.

### 6.3 Streaming Response
- The frontend displays LLM tokens as they arrive using Server-Sent Events (SSE), preceded by a "Searching documents..." indicator during retrieval.

### 6.4 Prompt Injection Scan
Every chat message is scanned using heuristic checks against the active database-stored `heuristic_rules` table for low-latency security filtering. If the message triggers a rule, the message is blocked and logged.

### 6.5 Handling Violations
If a security policy violation is detected:
- The system blocks the message and shows a standard warning.
- The incident is logged. The chat session remains active.

### 6.6 Audit Logging (Hash Strategy)
- To balance auditing with privacy, **original plain-text queries are stored securely in the sandboxed relational database**, accessible only to the application.
- The **portable audit logs (JSONL)** only contain SHA-256 hashes of the query and response as a cryptographic integrity proof. This ensures compliance officers get safe audit logs without leaking PII, while developers can still debug internally if needed.

### 6.7 Rate Limiting
- Maximum 10 messages per minute per user. HTTP 429 is returned if exceeded.

---

## 7. Technical Architecture and Local Stack

### 7.1 Core Stack
- **Web Frontend**: React and Tailwind CSS.
- **Backend API**: FastAPI (Python 3.11/3.12).
- **Backend Dependency Manager**: Poetry (`pyproject.toml` and `poetry.lock`) for lockfile integrity and deterministic environment configuration.
- **Authentication**: JWT-based auth utilizing **short-lived access tokens** and **long-lived refresh tokens**, backed by a token revocation/blacklist table to allow instant invalidation.
- **Relational Database**: PostgreSQL (production)/SQLite(development/testing) with Alembic for versioned schema migrations.
- **Vector Search Engine**: Qdrant (local mode) for dense semantic retrieval.
- **Keyword Search Engine**: Whoosh for sparse keyword matching. (Migration path for >10K documents: Meilisearch or Typesense).
- **Reranker Model**: Local instance of `cross-encoder/ms-marco-MiniLM-L-6-v2`.
- **Inference Server**: For production environments, the system will use **vLLM** or **TGI (Text Generation Inference)** to serve the LLM, ensuring concurrent request stability and high throughput. (Ollama is restricted to local development environments).
  - Production LLM Model: `qwen3:7b` or `llama-3.2-8b` (Minimum 7B parameter class required for document intelligence reasoning).
  - Embedding Model: `nomic-embed-text`.
- **Hybrid Retrieval Merge**: Reciprocal Rank Fusion (RRF).

### 7.2 Configuration Management
Configuration relies on a dual-source strategy:
- **Static Configuration**: Settings like the active environment (`development`/`testing`/`production`), database URLs, paths to the base file directory, and JWT secret keys are stored in a `config.yaml` file validated at startup. Missing static values cause the app to refuse to start.
- **Dynamic Configuration**: Values configurable by the Super Admin (such as queue timers, minimum/maximum approval limits, and top-K search parameters) are stored in a dedicated `system_configurations` database table. Defaults are seeded during installation, and can be edited only by the Super Admin via the administration panel.

### 7.3 Containerized Deployment
- The system is deployed via Docker Compose with **pre-built, self-contained images**. All LLM weights and embedding models are baked into the Docker images. The system will never attempt to download assets on first launch, ensuring true air-gap integrity. This will be for production only. For development and testing, it should work directly.

### 7.4 TLS / HTTPS
The system must run over HTTPS using self-signed certificates. The system refuses to start without TLS configured unless explicitly overridden with a `--insecure` flag (development/testing only), which triggers a visible warning banner.

### 7.5 Health Check Endpoint
A `GET /health` endpoint checks database, Qdrant, inference server availability, memory, and disk space (warning if < 10% free).

### 7.6 Backup and Restore
- **Automated daily backup**: PostgreSQL dump, Qdrant snapshots, Whoosh index, and uploaded files written to a NAS or external drive. This is for the production only. Configuration for this need to stay in config.yaml
- **Manual backup trigger** and documented CLI restore procedure.

### 7.7 Error Handling Philosophy
The system handles failures gracefully, masking internal stack traces behind user-friendly error messages ("The AI service is temporarily unavailable").

### 7.8 Performance Targets
- Chat latency: < 15s for 95% of queries.
- Security scan: < 5m per document.
- RAG ingestion: < 2m per document.

---

## 8. Future Enhancements (Out of Scope for V1)

- **High Availability (HA)**: Read-only replica mode for multi-site enterprises and warm-standby failover nodes.
- **Identity Federation**: SSO/SAML integration for enterprise directory sync.
- **Custom RBAC**: Flexible role creation (e.g., "Department Approver" without full admin rights).
- **Reorg Support**: Bulk reassignment of departments/teams with historical tracking.
- **Advanced Uploads**: Batch upload with CSV manifest, document templates, and e-signature integrations.
- **Query Expansion**: Auto-adding synonyms and related terms before vector retrieval (e.g., "fire safety" -> "fire code, NFPA").
- **Time-based RAG**: Retrieving historical document versions based on a timestamp in the user's query ("show me the policy from Q3 2025").
- **Collaboration**: Sharing chat sessions within a team via internal links; session bookmarking and AI answer annotation.
- **Microservices Architecture**: Using gRPC for high-volume internal communication instead of a polling queue.
- **MCP Support**: Model Context Protocol integration for future agentic tools.
- **Auditor role**: Read-only access to audit logs and document metadata.
- **Delegation**: Time-bound role delegation for organizational positions (Acting Heads).
- **Org chart visualisation**: A tree view of the reporting hierarchy.
- **OCR support**: Extract text from scanned PDFs using Tesseract.
- **Chat session export**: Export a conversation to PDF/JSON with citations.
- **Automated E2E testing**: A test suite that uploads, approves, queries, and verifies citations.
- **Internationalisation (i18n) & Code-Switching**: Support for Indian languages (Hindi, Tamil, Marathi) and mixed-language queries (e.g. Hindi/English code-switching).
- **Accessibility (WCAG)**: WCAG 2.1 AA compliance for the frontend.
- **Pre-computed Hierarchical Summaries**: For very large documents (50+ pages), allowing users to query the summary first before drilling down.
- **Voice Input**: Offline transcription using Whisper or similar for accessibility and mobile usage.
- **Full Document Lifecycle Management**: Managing documents through stages (draft -> submitted -> in_review -> published -> archived -> deleted).
- **Performance Dashboards**: Advanced metrics tracking (p50/p95/p99 query latency, cache hit rates, reindexing times).
- **Secure Secret Management**: Integration with an external key vault (such as local HashiCorp Vault or system keyrings) to securely manage JWT keys and database passwords instead of keeping them in plaintext configuration files.
- **Backup Verification**: Automatic checksum checks and alert notifications for daily backups written to the local NAS (NFS/SMB mounts) to prevent silent backup failures.
- **Local OCR Service**: Embedding a local OCR service (such as a Tesseract container) to automatically extract text from scanned PDFs and images during ingestion.
- **Dynamic Watermarking**: Dynamic visual watermarking on document views and chat citations to prevent physical data leakage via screens.
- **Logical Multi-Tenancy**: Logical database schema and vector namespace isolation to securely host different subsidiaries of an enterprise on a single local hardware cluster.
- **GPU Cluster Scaling**: Multi-GPU load balancing using a local inference router (such as a vLLM router or Ray cluster) to distribute concurrent LLM queries.