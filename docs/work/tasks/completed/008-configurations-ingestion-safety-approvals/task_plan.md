# Task Plan: Configurations, Ingestion, Safety, and Approvals

## Part 1: Technical Specification

### Problem
We need a secure, offline document ingestion process with:
- Configurable upload file sizes and constraints.
- Content-based duplicate warnings constrained to user-level ACL visibility.
- Heuristic safety checks (regex, keyword, base64 decoders) and local model safety check hooks.
- A multi-approver workflow (2 to 5 reviewers) and automatic reporting manager escalations.

### Affected Components
- **Backend API**: `backend/app/api/document.py`
- **Services**: `backend/app/services/document.py`, `backend/app/services/safety.py`, `backend/app/services/approval.py`
- **Frontend Pages**: `frontend/src/pages/Documents.tsx`, `DocumentUpload.tsx`, etc.

---

## Part 2: Implementation Tasks

1. **Safety Scanners (Completed)**:
   - Built keyword and regex heuristic matches in `safety.py`.
   - Integrated base64 decoding scan to inspect hidden payloads.
   - Wrote local model scanner query hook.
2. **Ingestion & Versioning (Completed)**:
   - Handled physical file storage partitioning.
   - Implemented dynamic access scope ACLs (`get_allowed_document_ids`).
   - Setup duplicate warning checks within the ACL bounds.
3. **Approvals & Escalations (Completed)**:
   - Built multi-approver setup validation.
   - Wrote escalation crons to automatically reassign reviews to reporting managers after 21 days.
4. **Frontend Screens (Completed)**:
   - Added upload forms, pending review queues, and system notification indicators.
