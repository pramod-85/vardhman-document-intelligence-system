# Mistakes: 003: Technical implementation plan

- **Table Placement Order**: In the previous draft, the `teams` and `team_members` tables were placed in Step 2. This created a block because the base organization structure could not be fully configured in Step 1. They have been moved to Step 1.
- **Storage Configuration Naming**: Changed parameter name `storage_base_dir` to `doc_storage_base_url` to allow S3 routing in production.
- **SQLite File Location**: The SQLite database file was previously placed in the project root. It is now moved to the `./data/database/` directory.
- **Mistitled Section Placement**: Placed the "Findings, Mistakes, and Decisions" log directly in the technical implementation specification instead of storing it inside the active task folders.
- **Hardcoded Upload Storage Paths**: Previously hardcoded the storage path `backend/data/documents` in backend specifications, which would fail in cloud/production deployments. Now configured to load dynamically from `config.yaml` and resolved relatively.
- **Forward Database Reference in Step 2**: Placed `document_access_grant` in Step 2, referencing the `document` table created in Step 4. Reorganized to Step 4.
- **Name Uniqueness Constraints**: Originally defined name columns as UNIQUE in core tables, causing issues for structural changes. Removed these constraints.
- **Natural/Composite Keys**: Initially designed composite primary keys for junction tables and natural primary keys (`jti`, `key`) for revoked tokens and configurations. Changed to autoincremented `id` primary keys.
- **Oversized VARCHAR columns**: Allocated large sizes (`VARCHAR(50)`, `VARCHAR(30)`) for small closed-vocabulary columns (`role`, `rule_type`, `status`, `action`). Shrunk them to fit exact constraints.
