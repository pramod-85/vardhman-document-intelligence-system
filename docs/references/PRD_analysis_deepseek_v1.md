# PRD Analysis: Vardh Document Intelligence System — Enterprise-Grade Review

> Review by Senior Software Engineer & AI Systems Architect (30+ years enterprise experience)

---

## 1. Objective & System Overview

**Pros:**
- Air-gapped, 100% offline architecture is the right call for compliance-heavy regulated industries (banking, pharma, defense, legal) — you avoid cloud data residency debates entirely.
- RAG pattern is proven — you get grounding in real documents without re-training models.
- Zero external API dependency means no vendor lock-in, no subscription cost creep, no surprise deprecations.

**Cons:**
- "Zero internet access" is stated as a requirement but the architecture doesn't enforce it — nothing prevents a future dev from accidentally pulling a pip package or a model from HuggingFace during deployment. You need build-time/packaging guardrails.
- No mention of hardware sizing (RAM, GPU/CPU requirements, disk IOPS). A 7B model + embedder + reranker + Qdrant on a single machine will choke without minimum specs documented — commonly approved then fails on a "regular laptop."
- No DR/disaster recovery plan. If the local machine dies, all vector indexes, chat history, and audit logs are gone.

**Corrections:**
- Replace "zero internet access" with "air-gapped deployment profile" and define exactly what that means for the deployment artifact (a self-contained installer, no outbound calls even for telemetry).
- Add a hardware requirements table: minimum vs recommended (CPU, RAM, disk type, GPU presence).

**Future Enhancements:**
- Read-only replica mode for multi-site enterprises — one master node in HQ, read replicas in branch offices with encrypted sync on encrypted USB drives (physically air-gapped sync).
- Warm-standby failover — a second machine that can take over if primary crashes.

---

## 2. User Roles and Permissions

**Pros:**
- Two-role model (Admin/User) is simple and maps well to small-to-mid orgs — avoids the "too many roles, nobody knows what they can do" problem.
- Granular actions per role are well thought out (separating doc upload from doc approval from access request approval).

**Cons:**
- "First admin" is a single point of failure and a security risk — what if they leave? What if their account is compromised? No recovery path.
- No distinction between System Admin (technical, manages infra/backups/configs) and Org Admin (manages users/org structure). This often causes friction in enterprises where IT and HR/Admin are separate teams.
- No read-only auditor role — compliance officers need to see audit logs without being able to modify anything.
- No role hierarchy or inheritance defined (e.g., can a user be both admin and regular user for different scopes?).

**Corrections:**
- Add a recovery mechanism for the first admin (e.g., a hardware token or a config file password that can reset the admin account).
- Split Admin into two: **System Admin** (config, backups, system health) and **Org Admin** (users, departments, documents). Or at minimum document the assumption that these are the same person.
- Add a read-only **Auditor** role who can view audit logs and document metadata but nothing else.

**Future Enhancements:**
- Role-based access control (RBAC) with custom roles — enterprises will ask "can we have a 'Department Approver' who approves docs but doesn't manage users?"
- Time-bound admin delegation — temporary admin privileges for vacations/emergencies.
- SSO/SAML integration for identity federation (critical for 500+ person enterprises).

---

## 3. Organizational Structure and Entities

**Pros:**
- Hybrid vertical+horizontal structure is realistic — most enterprises have reporting lines AND matrix/cross-functional teams.
- Multi-team membership is well-handled and essential for real orgs.
- Designation as a separate entity is smart (salary bands, permission levels tied to rank, future "seniority-based access" use cases).

**Cons:**
- "Exactly one reporting manager" is too rigid. In real enterprises: dotted-line reporting, project-based reporting, matrix orgs with two managers, interim reporting during reorgs. This will break in any org with >200 people.
- "First admin reports to themselves" is a hack. What happens when first admin gets promoted/hires a superior? You'd need to change the system to allow admin re-parenting.
- Department Head and Team Lead are mentioned as "designations" but not explicitly modeled as roles with special permissions. Is the Department Head special because of their designation or because of a separate flag?

**Corrections:**
- Change reporting manager from "exactly one" to "one primary manager, optionally additional dotted-line managers" — use a junction table `user_managers` rather than a column on the user table.
- Model Department Head and Team Lead as separate permission flags/roles, not as designations. A person can be a Team Lead AND have a "Senior Analyst" designation — don't conflate job title with org role.

**Future Enhancements:**
- Org chart visualization with automatic hierarchy from the data model.
- "Acting head" — temporary assignment when the actual head is on leave.
- Reorg support — bulk reassignment of departments/teams with historical tracking (who reported to whom on which date).

---

## 4. Document Management and Ingestion Workflow

**Pros:**
- Multi-approver workflow is enterprise-grade — real compliance requires that critical documents get signed off by Legal AND Compliance AND the business head, not just one person.
- Ownership transfer with bulk support is practical and well thought out (both self-serve and admin-driven).
- Re-upload versioning with re-scan + re-approval is the right security posture — no shortcut just because it's a "new version."

**Cons:**
- **Critical gap:** No "escalation" or "SLA" on approvals. If an approver is on vacation, the document sits rejected-by-default with no override or automatic re-routing.
- Queue polling only "every 15 minutes during office hours" is a weak design. Why does a security scan need office hours? If someone uploads at 7 PM on Friday, the scan starts Monday — that's a 60-hour delay. This is unusable.
- No rejection reason categorization — "stated reason" in free text means no analytics ("what are top reasons docs get rejected?"). Compliance teams need this.
- "Inform the user, no need to proceed further" on duplicate files — but what if one is a newer version with slight changes? You need a content-based dedup hash, not just filename.
- No document expiration/retention policy (regulatory requirement: "keep compliance docs for 7 years, then auto-delete").

**Corrections:**
- Remove "office hours" restriction from queue polling. Run the queue continuously (still configurable interval, but 24/7). If the original intent was to avoid resource contention, use a resource-aware scheduler instead.
- Add auto-escalation: if an approver hasn't acted in N business days, the request auto-escalates to their manager or an alternate approver list.
- Add structured rejection reasons (dropdown + free text) for analytics.
- Add content-based hash (SHA-256 of the actual file) for dedup, not filename-based.
- Add retention policy engine with auto-expiry and archival of documents.

**Future Enhancements:**
- Document lifecycle management: draft → submitted → in_review → approved/rejected → published → archived → deleted.
- Batch upload with manifest (upload 50 documents at once with a CSV describing each).
- Document templates with pre-filled metadata fields per department.
- E-signature integration (or a basic built-in "confirm approval with PIN").
- OCR for scanned PDFs (current PRD assumes text-extractable files only).

---

## 5. RAG Ingestion and Dynamic Search Scope (ACL)

**Pros:**
- **Dynamic query-time filtering is excellent architecture.** Separating vector payload from access control metadata means ACL changes are instant — no costly re-embedding. This is a battle-tested pattern, and the PRD gets it right.
- Hybrid search (Qdrant dense + Whoosh sparse + RRF merge with BM25 weight) is sophisticated and appropriate for compliance documents where both semantic meaning AND exact keyword matches matter.
- Metadata tagged only by document_id is clean and maintains referential integrity.

**Cons:**
- **LLM-based chunking strategy selection is over-engineered and dangerous.** The LLM itself would need to understand the document to choose a strategy, and if it chooses wrong, you've already spent the compute. Rule-based strategy (by file type, by detected structure) is faster, cheaper, and deterministic.
- Nomic-embed-text may be too small for domain-specific compliance jargon (legal, regulatory). It's a good general-purpose model, but embeddings for "Regulation 17B(3)(ii)" need fine-tuned domain awareness.
- qwen3:1.7b as the LLM for a "document intelligence" system is **severely underpowered**. 1.7B parameters can barely handle factual recall, let alone reasoning across multiple compliance documents with nuanced differences. Users will ask "what changed between policy v2 and v3?" and a 1.7B model will hallucinate confidently.
- Whoosh is single-threaded and disk-based. At scale (>50K documents) it will slow down noticeably. Enterprises with >100K documents will need Elasticsearch/Lucene or Typesense.
- "Top 20 from each" hardcoded limit works for demos but won't scale — what if the user's query needs 5 documents or 500? Should be configurable per query type.

**Corrections:**
- Replace "LLM chooses chunking strategy" with a strategy-selection system: rule-based categorization first (table → semantic splitter, code → line-aware splitter, prose → recursive character splitter) with LLM as a fallback audit.
- Upgrade the LLM to at least qwen3:7b or qwen3:14b (or phi-4, llama 3.2-8b). For a "document intelligence" system, the minimum viable model is 7B — 1.7B is OK for chat, not for reasoning over multiple documents.
- Replace Whoosh with Typesense or Meilisearch for production. Or at minimum document that Whoosh is dev-only and provide migration path to Elasticsearch.
- Make top-K configurable per user role (admin can retrieve 50, user retrieves 10) and per query complexity.

**Future Enhancements:**
- Chunk overlap strategies configurable per document type (legal docs need larger overlap to preserve cross-references).
- Query expansion — auto-add synonyms and related terms before retrieval (e.g., "fire safety" → "fire safety, fire code, NFPA, evacuation").
- Pre-computed admin summaries for very large documents (50+ pages) — users query the summary first, then drill in.
- Time-based document version retrieval in RAG: "show me what the policy said in Q3 2025."

---

## 6. Chat Sessions and Security

**Pros:**
- Hashing user queries and LLM responses (SHA-256) before writing audit logs is a **great privacy pattern** — you get auditability without storing PII/compliance secrets in plaintext. GDPR and DPDP teams will love this.
- Security scan on every chat message is non-negotiable for offline air-gapped systems — no upstream model provider to filter for you.
- Graceful handling of violations (block message, show warning, keep session alive) is user-friendly — not a blunt axe.
- Restricting new answers for sessions covering now-unavailable documents is correct and careful.

**Cons:**
- "SHA-256 before writing to disk" — but where is the original stored? If the original is in the chat database, the hash is useless (adversary reads the DB). If the original is not stored, how do you verify the hash later? The PRD should be clearer on whether this is a one-way hash with the plaintext deleted, or a separate integrity check.
- Session search is by "keyword in title and keywords" — but title is user-generated and may not reflect content. Auto-tagging sessions based on query content would be more useful.
- No session export/conversion. Compliance officers often need to export a conversation history for legal review — currently not supported.
- No configurable security policy severity levels. Currently it's binary (pass/block). Some enterprises want tiered: warn-only vs block vs block-and-escalate.

**Corrections:**
- Clarify hash strategy: is the plaintext stored alongside the hash (making it a checksum — fine for integrity) or is the plaintext discarded after hashing (making it a true privacy measure — stronger but breaks debugging)? Recommend: store plaintext in DB, hash in audit log as integrity proof. That way the DB itself is sandboxed (only accessible to the app), and the audit log is portable.
- Add auto-session-title feature: when a session gets its first 3-4 queries, have the LLM suggest a title.
- Add session export (PDF, text, JSON) for compliance review.

**Future Enhancements:**
- Session sharing within a team — "here's my conversation with the policy bot about Regulation X, you can continue from here."
- Voice input for accessibility (using offline Whisper or similar).
- Session bookmarking and annotation — user marks a specific answer as important and adds a note.
- Multi-language question support — if the underlying documents are in English but the user asks in Hindi (or a mix), handle code-switching.

---

## 7. Technical Architecture and Local Stack

**Pros:**
- Modern, well-chosen stack: FastAPI (async, Python), React+Tailwind (fast dev, good DX), Qdrant (best-in-class local vector search).
- Hybrid search (dense + sparse + RRF) is the gold standard for RAG quality.
- SQLite→PostgreSQL migration path is pragmatic.
- JSONL audit logs are simple, append-only, and grep-able — security teams will appreciate this.
- Temperature 0.1 is the right default for factual compliance queries (low creativity, high determinism).

**Cons:**
- **Ollama for production is a risk.** Ollama's stability at scale (multiple concurrent users, long uptime) is unproven. It's a hobby project turned popular — no SLA, no commercial support. For an "enterprise-grade" system, you need a more robust inference server (vLLM, TGI, Ollama only if the team is willing to self-support).
- JWT-based auth with no refresh token rotation or session invalidation mechanism described. If an admin's JWT is stolen, there's no revocation short of changing the secret and invalidating all sessions.
- Qdrant local mode with embedded storage means the vector index lives on the same disk as everything else. For an air-gapped system, this is fine, but no mention of backup strategy for the vector DB.
- No mention of HTTPS/TLS for the local web interface. Air-gapped or not, enterprise auditors will flag plain HTTP.
- No monitoring/logging aggregation — what happens when the queue gets stuck, the model crashes, or the disk fills up? No pager/alert mechanism.

**Corrections:**
- Replace or augment Ollama with a production-grade inference server for the main LLM. vLLM or llama.cpp in server mode can both run fully offline. Reserve Ollama for dev/testing or for the lightweight models only.
- Add JWT refresh token flow with blacklisting capability. At minimum: short-lived access tokens (15 min) + longer-lived refresh tokens (24h) with a revocation table.
- Add TLS requirement for the web interface. Self-signed cert for air-gapped is fine, but HTTPS is non-negotiable for enterprise security review.
- Add health check endpoints (`/health`, `/ready`, `/metrics`) for monitoring tools.
- Add disk space monitoring and alerting (log a warning at 80%, stop uploads at 95%).

**Future Enhancements:**
- gRPC for high-volume internal communication (queue processing, embedding pipeline) instead of polling-based queue.
- Containerized deployment (Docker Compose or Kubernetes for larger setups) with pre-built images that include all models baked in (truly air-gapped, no on-first-launch downloads).
- Performance dashboards: query latency p50/p95/p99, cache hit rates, reindexing times.
- Horizontal scaling for the embedding pipeline — if the org ingests 500 documents/day, a single process might not keep up.
- MCP (Model Context Protocol) support for future AI tool integrations.

---

## Overall Verdict

| Dimension       | Rating | Reason |
|-----------------|--------|--------|
| **Security**     | 8/10   | Air-gap, pre-ingestion scan, per-message scan, hashed audit logs — excellent. Loses points on JWT invalidation and no TLS mention. |
| **Scalability**  | 5/10   | Dynamic ACL is great. But Whoosh, 1.7B model, single-machine assumption, and Ollama will break at 100+ users or 50K+ docs. |
| **Usability**    | 7/10   | Good user flows (access requests, ownership transfer, multi-approver). But no SLA on approvals, no escalation, no export. |
| **Production**   | 4/10   | Missing: hardware specs, backup/DR, monitoring, containerization, TLS, proper auth. Reads like a v0.5 architecture doc. |
| **Innovation**   | 7/10   | Dynamic query-time ACL, hybrid search with RRF, hashed audit logs, cross-team horizontal hierarchy — several smart architectural choices. |

**Summary (one-liner):** The core architecture is solid — the dynamic ACL design alone is worth keeping — but the system needs an LLM upgrade (1.7B → 7B+), production-hardened components (vLLM over Ollama, Typesense over Whoosh), and enterprise operational basics (backup, monitoring, TLS, escalation SLAs) before it's deployable in a real regulated enterprise.
