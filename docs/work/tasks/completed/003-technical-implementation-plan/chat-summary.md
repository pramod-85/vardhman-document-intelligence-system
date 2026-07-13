# Chat Summary: 003: Technical implementation plan

- **Session Initialisation**: Pramod and Arya aligned on refining the technical implementation specification.
- **Workflow Order & Dependency Fixing**: Resolved dependency loops by moving the `system_notification` table to Step 1 and the `document_access_grant` table to Step 4 (after Step 3 document creation). Consolidated Configurations, Ingestion, scanning, and approvals into Step 3 to build a cohesive ingestion-safety-approvals flow.
- **Hierarchical Roles & History**: Introduced separate `{prefix}department_head` and `{prefix}team_lead` tables with `is_active` support. Updated partial unique indexes to support history logs (only one MAIN and active head/lead at any time).
- **Primary Keys & Junction Tables**: Added autoincremented `id` primary keys to `{prefix}team_member`, `{prefix}revoked_token`, and `{prefix}system_configuration` tables to keep database keys standardized. Added `is_active` to `{prefix}team_member` for historical membership tracking.
- **Column Optimizations**: Updated max email length in the user table to RFC-compliant 254 characters. Shrunk roles, rules, actions, and status fields to exact VARCHAR sizes matching their maximum possible values. Set the audit log description column data type to `TEXT`.
- **Dynamic Pathing & Directory Naming**: Configured dynamic document storage base path relative lookup in `config.yaml` and corrected project directory folder labels to `project_root/`.
- **Chunking Strategy & Chat Summaries**: Documented file-type specific chunking rules (PDF/Word, Excel, PowerPoint, JSON/XML, Markdown, HTML) in Step 4 and added dynamic LLM-generated summaries to the `chat_session` table to enable keyword search in Step 5.
