# Findings: 003: Technical implementation plan

- **Dependency Flow**: Designations must be created before users. Users must exist before departments or teams can be created, because departments require a Department Head (`department_head_id`) and teams require a Team Lead (`team_lead_id`).
- **Unified User Table**: All administrative accounts (System Admin, Org Admin) and regular employees (User, Auditor) can be managed within a single `{prefix}users` table using a `role` field.
- **SQLite Engine Constraints**: SQLite does not natively support separate database users. We will implement separate read-write and read-only SQLAlchemy database engines in the backend code. This prepares the app for PostgreSQL in production while keeping local setup simple.
- **Email Length RFC Limits**: RFC 5321 defines the maximum email address path length as 254 characters. Setting VARCHAR size to 254 satisfies SMTP standards.
- **Uniqueness Constraints Issues**: Making name columns UNIQUE (e.g. designation or department names) creates operational blocks during reorgs, renaming, or when restoring deactivated entities.
- **Autoincremented id standard**: Keeping autoincremented ID columns as the primary key for all junction and utility tables ensures smooth ORM integration and database-agnostic keys.
- **Document-Type Specific Chunking**: Preserving structural contexts (like slide titles or spreadsheet grid layouts) yields higher RAG citation accuracy compared to blind character-count paragraph splitting.
