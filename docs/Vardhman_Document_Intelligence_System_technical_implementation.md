# Vardhman Document Intelligence System: Technical Implementation Plan

This document outlines the step-by-step plan to build the offline, air-gapped Retrieval-Augmented Generation (RAG) assistant. The plan is organized into vertical, testable slices. Each step builds a complete feature slice spanning database tables, backend logic, and frontend UI. This allows for immediate local browser testing and validation.

---

## 1. Workspace Directory and Configuration Setup

### 1.1 - Prerequisites
Create the following directories inside the workspace root:
```bash
mkdir -p backend/data/database
mkdir -p backend/data/documents
mkdir -p backend/data/backups
```

### 1.2 - Static Configuration (`config.yaml`)
Create the configuration file `config.yaml` at the project root. The backend must read and validate this file on startup. If the file is missing or invalid, the app must refuse to start.
```yaml
environment: "development" # Options: development, testing, production
db_table_prefix: "vdis_"
doc_storage_base_path: "./data/documents" # Local storage path relative to backend root (one folder level up from app/main.py). In production, this can be an S3 bucket name/URL.
jwt_secret_key: "development_only_secret_key_change_in_production"

# Database connection configuration (single user for read/write/update)
database:
  db_user: "dev_db_user"
  db_pass: "dev_db_password"
  db_url: "sqlite:///./data/database/vdis.db"
```

### 1.3 - Project Directory Structure
```text
project_root/
├── backend/
│   ├── app/
│   │   ├── api/          # API route handlers
│   │   ├── core/         # Security, config, and database engines
│   │   ├── db/           # Models, schemas, and migrations
│   │   ├── services/     # Ingestion, RAG, and safety checkers
│   │   └── main.py       # FastAPI entry point
│   ├── data/
│   │   ├── database/     # SQLite local database storage (vdis.db)
│   │   ├── documents/    # Document upload storage partitioned directory
│   │   └── backups/      # Local backup files and checksum logs
│   ├── pyproject.toml    # Poetry dependency manager file
│   └── poetry.lock       # Poetry lock file
├── frontend/
│   ├── dist/             # Compiled static assets (production build output)
│   ├── src/              # React TypeScript components and hooks
│   │   ├── components/
│   │   ├── hooks/
│   │   └── App.tsx
│   ├── package.json      # NPM dependencies file
│   ├── tsconfig.json     # TypeScript configuration file
│   └── vite.config.ts    # Vite TypeScript configuration
├── config.yaml           # Local static configuration
└── README.md
```

### 1.4 - Dependency Managers

#### 1.4.1 - Backend Dependencies (Poetry `pyproject.toml`)
Initialize the backend using Poetry. The required dependencies to install are:
- `fastapi` (version 0.110.0 or later): Web API framework.
- `uvicorn` (version 0.28.0 or later): ASGI server for FastAPI.
- `sqlalchemy` (version 2.0.0 or later): SQL Object-Relational Mapper.
- `alembic` (version 1.13.0 or later): Database migrations engine.
- `pydantic-settings` (version 2.2.0 or later): Configuration management.
- `pyyaml` (version 6.0.0 or later): Parsing configuration files.
- `python-jose[cryptography]` (version 3.3.0 or later): Managing JWT access tokens.
- `passlib[bcrypt]` (version 1.7.0 or later): Secure password hashing.
- `python-multipart` (version 0.0.9 or later): Handling document upload requests.
- `psycopg2-binary` (version 2.9.0 or later): PostgreSQL adapter.
- `qdrant-client` (version 1.8.0 or later): Client connection for local Qdrant collection.
- `whoosh` (version 2.7.0 or later): Local text search indexing.
- `beautifulsoup4` (version 4.12.0 or later): Stripping HTML file markup tags safely.
- `pypdf` (version 4.1.0 or later): Parsing text from PDF uploads.
- `python-docx` (version 1.1.0 or later): Parsing text from Word files.
- `openpyxl` (version 3.1.0 or later): Parsing text from Excel spreadsheets.
- `python-pptx` (version 0.6.0 or later): Parsing text from PowerPoint slides.
- `httpx` (version 0.27.0 or later): Running local LLM connection queries.

Install command:
```bash
cd backend
poetry init
poetry add fastapi uvicorn sqlalchemy alembic pydantic-settings pyyaml python-jose passlib python-multipart psycopg2-binary qdrant-client whoosh beautifulsoup4 pypdf python-docx openpyxl python-pptx httpx
```

#### 1.4.2 - Frontend Dependencies (NPM `package.json`)
Initialize the frontend using Vite with the React TypeScript template. The required dependencies are:
- `react` and `react-dom` (version 18.2.0 or later): User interface framework.
- `typescript` (version 5.0.0 or later): Type safety compilation.
- `tailwindcss`, `postcss`, and `autoprefixer`: Tailwind utility styling framework and build pipelines.
- `lucide-react`: UI icon set.

Install command:
```bash
# Initialize Vite React-TS project
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
npm install lucide-react
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

---

## 2. Design Standards

### 2.1 - Frontend
- **Mobile-First Responsiveness**: All user interfaces must be developed using a mobile-first philosophy (styling for small viewports first, then using Tailwind's breakpoint prefixes like `md:` and `lg:` for larger screens).
- **Critical CSS**: Configure the Vite and Tailwind build pipeline to inline and bundle only the critical CSS styles required for the viewport rendering, avoiding the loading of unused classes.
- **Minimal HTML**: Write semantic and clean JSX code to generate a minimal HTML DOM structure. Avoid deeply nested `div` elements to ensure the browser rendering engine performs paint calculations rapidly.

---

## 3. Implementation Plan

### 3.1 - Step 1: Environment Setup, Database Initialization & Authentication

#### 3.1.1 - Database Tables to Create
All table structures must be compatible with both SQLite and PostgreSQL. All table names will be prefixed with the prefix loaded from `config.yaml` (default: `vdis_`).

##### A. Table: `{prefix}department`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `name`: `VARCHAR(150)` (NOT NULL).
  - `is_active`: `BOOLEAN` (NOT NULL, DEFAULT TRUE).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}department_name` on `name`.

##### B. Table: `{prefix}designation`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `name`: `VARCHAR(100)` (NOT NULL).
  - `is_active`: `BOOLEAN` (NOT NULL, DEFAULT TRUE).
- **Primary Key**: `id`
- **Additional Indexes**: `idx_{prefix}designation_name` on `name`.

##### C. Table: `{prefix}user`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `first_name`: `VARCHAR(100)` (NOT NULL).
  - `last_name`: `VARCHAR(100)` (NOT NULL).
  - `email`: `VARCHAR(254)` (NOT NULL, UNIQUE).
  - `password_hash`: `VARCHAR(255)` (NOT NULL).
  - `role`: `VARCHAR(12)` (NOT NULL). Valid values: `SUPER_ADMIN`, `SYSTEM_ADMIN`, `ORG_ADMIN`, `USER`, `AUDITOR`.
  - `reporting_manager_id`: `INTEGER` (FK to `{prefix}user(id)`, Nullable).
  - `department_id`: `INTEGER` (FK to `{prefix}department(id)`, Nullable).
  - `designation_id`: `INTEGER` (FK to `{prefix}designation(id)`, Nullable).
  - `is_active`: `BOOLEAN` (NOT NULL, DEFAULT TRUE).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}user_email` on `email`.
  - `idx_{prefix}user_reporting_manager` on `reporting_manager_id`.
  - `idx_{prefix}user_department` on `department_id`.
  - `idx_{prefix}user_designation` on `designation_id`.

##### D. Table: `{prefix}department_head`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `department_id`: `INTEGER` (FK to `{prefix}department(id)`, NOT NULL).
  - `user_id`: `INTEGER` (FK to `{prefix}user(id)`, NOT NULL).
  - `type`: `VARCHAR(20)` (NOT NULL). Valid values: `MAIN`, `DEPUTY`.
  - `is_active`: `BOOLEAN` (NOT NULL, DEFAULT TRUE).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}department_head_user` on `user_id`.
  - Unique Index: `uq_{prefix}department_head_main` on `(department_id)` where `type = 'MAIN' AND is_active = TRUE` (guarantees only one active MAIN head per department).

##### E. Table: `{prefix}team`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `name`: `VARCHAR(150)` (NOT NULL).
  - `department_id`: `INTEGER` (FK to `{prefix}department(id)`, NOT NULL).
  - `is_active`: `BOOLEAN` (NOT NULL, DEFAULT TRUE).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}team_name` on `name`.
  - `idx_{prefix}team_dept` on `department_id`.

##### F. Table: `{prefix}team_lead`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `team_id`: `INTEGER` (FK to `{prefix}team(id)`, NOT NULL).
  - `user_id`: `INTEGER` (FK to `{prefix}user(id)`, NOT NULL).
  - `type`: `VARCHAR(20)` (NOT NULL). Valid values: `MAIN`, `DEPUTY`.
  - `is_active`: `BOOLEAN` (NOT NULL, DEFAULT TRUE).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}team_lead_user` on `user_id`.
  - Unique Index: `uq_{prefix}team_lead_main` on `(team_id)` where `type = 'MAIN' AND is_active = TRUE` (guarantees only one active MAIN lead per team).

##### G. Table: `{prefix}team_member`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `user_id`: `INTEGER` (FK to `{prefix}user(id)`, NOT NULL).
  - `team_id`: `INTEGER` (FK to `{prefix}team(id)`, NOT NULL).
  - `is_active`: `BOOLEAN` (NOT NULL, DEFAULT TRUE).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}team_member_user_team` on `(user_id, team_id)`.

##### H. Table: `{prefix}revoked_token`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `jti`: `VARCHAR(255)` (NOT NULL, UNIQUE).
  - `expires_at`: `DATETIME` (NOT NULL).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}revoked_token_jti` on `jti`.
  - `idx_{prefix}revoked_token_expiry` on `expires_at`.

##### I. Table: `{prefix}system_configuration`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `key`: `VARCHAR(100)` (NOT NULL, UNIQUE).
  - `value`: `VARCHAR(255)` (NOT NULL).
  - `description`: `VARCHAR(255)` (Nullable).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}system_configuration_key` on `key`.

##### J. Table: `{prefix}audit_log`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `table_name`: `VARCHAR(100)` (NOT NULL). Store table names without prefix (e.g. 'user', 'department').
  - `table_row_id`: `INTEGER` (NOT NULL). Soft foreign key referencing the primary key of the target row in `table_name`.
  - `action`: `VARCHAR(6)` (NOT NULL). Valid values: `CREATE`, `UPDATE`, `DELETE`.
  - `date_time`: `DATETIME` (NOT NULL, DEFAULT CURRENT_TIMESTAMP).
  - `user_id`: `INTEGER` (FK to `{prefix}user(id)`, Nullable). Stores the ID of the user executing the change.
  - `description`: `TEXT` (Nullable).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}audit_log_table` on `table_name`.
  - `idx_{prefix}audit_log_user` on `user_id`.
  - `idx_{prefix}audit_log_row` on `(table_name, table_row_id)`.

##### K. Table: `{prefix}system_notification`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `user_id`: `INTEGER` (FK to `{prefix}user(id)`, NOT NULL).
  - `message`: `TEXT` (NOT NULL).
  - `is_read`: `BOOLEAN` (NOT NULL, DEFAULT FALSE).
  - `created_at`: `DATETIME` (NOT NULL, DEFAULT CURRENT_TIMESTAMP).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}system_notification_user` on `user_id`.

#### 3.1.2 - Backend Tasks to Implement
- Initialize the backend workspace with **Poetry**.
- Write the database connection engine to handle a single database session (using parameterized queries and input sanitization).
- Implement reporting manager cycle checking logic to prevent recursive hierarchy loops.
- Initialize database models and configure Alembic migrations.
- Seed database with designations, departments, configurations, and the bootstrapped Super Admin account using a CLI helper.
- Write JWT-based auth API endpoints:
  - `/api/auth/login`: Issue access and refresh tokens.
  - `/api/auth/refresh`: Perform token rotation.
  - `/api/auth/logout`: Revoke active token ID.
  - `/api/auth/password-update`: Change user password.
- Write Admin Creation API routes (Restricted to Super Admin):
  - `POST /api/admin/create-admin`: Create System Admin or Org Admin accounts.
  - `GET/PUT /api/admin/admins`: List and edit System Admin/Org Admin details.

#### 3.1.3 - Frontend Tasks to Implement
- Create the Login UI panel.
- Implement the dashboard shell with separate navigation sidebars for:
  - **Super Admin**: View configurations, create/edit System Admin and Org Admin accounts.
  - **System Admin**: Technical dashboards (health checks, manual backup actions).
  - **Org Admin**: Manage organizational assets (designations, users, departments, teams, memberships).
- Write background JWT token refresh triggers in frontend fetch utilities.

#### 3.1.4 - Human Verification & Local Testing
- **CLI Database Verification**: Run migrations: `poetry run alembic upgrade head`. Verify SQLite databases are generated in the `data/database/` directory. Check that tables have the defined prefix (e.g. `vdis_user`).
- **CLI Cycle Test**: Run a CLI test script. Attempt to assign A reports to B, and B reports to A. Confirm that the backend raises a database cycle error.
- **UI Login & Creation Validation**: Open the browser. Log in as Super Admin. Open the Admin creation page, create a System Admin, and log out. Verify you can log in as the newly created System Admin and see only the technical configuration dashboard.
- **Token Rotation Validation**: In the browser developer tools Network tab, verify that a new access token is requested before expiration, and that old tokens are added to the revoked database table.

---

### 3.2 - Step 2: Organizational Hierarchy and Account Management

#### 3.2.1 - Database Tables to Create
All required organizational tables are created in Step 1 to allow complete bootstrap. No new database tables are created in Step 2.

#### 3.2.2 - Backend Tasks to Implement
- Create API endpoints for user accounts and organizational divisions (Restricted to Org Admin):
  - `GET/POST/PUT /api/users`: Manage employee profiles (assign first name, last name, primary manager, designation, department). Write audit events to `{prefix}audit_log`.
  - `POST /api/users/bulk-import`: Support CSV-based user generation. Write audit events to `{prefix}audit_log`.
  - `GET/POST/PUT /api/departments`: Administer departments. Create, list, and update department heads (main and deputy) by writing entries to `{prefix}department_head`. Verify that a department has exactly one active `MAIN` head. Write audit events to `{prefix}audit_log`.
  - `GET/POST/PUT /api/teams`: Manage teams. Create, list, and update team leads (main and deputy) by writing entries to `{prefix}team_lead`. Verify that a team has exactly one active `MAIN` lead. Write audit events to `{prefix}audit_log`.
  - `POST /api/teams/members`: Link users to teams (insert to `{prefix}team_member`).
- Implement deactivation logic: When a user account is deactivated, prevent login, retain all owned documents, and reassign any pending document approvals to their primary manager. Write audit events to `{prefix}audit_log`.

#### 3.2.3 - Frontend Tasks to Implement
- Create the Org Admin Console:
  - User management interface: List employees, edit details, and trigger deactivation.
  - Structure builder: Forms to create designations, departments, teams, and user hierarchy relationships.
  - Bulk import component: File upload box for CSV user lists.

#### 3.2.4 - Human Verification & Local Testing
- **Org Setup Test**: Log in as Org Admin. Create designation "Manager". Create user X with designation "Manager". Create department "Finance". Assign X as `MAIN` head in `department_head` table, and assign user Y as `DEPUTY` head. Confirm both exist. Attempt to assign user Z as a second `MAIN` head. Verify that the database raises a unique constraint error.
- **Audit Log Test**: Modify a user's department in the UI. Open the database and query the `{prefix}audit_log` table. Verify that a new record is added containing: `table_name='user'`, `action='UPDATE'`, and the ID of the administrator who executed the change.
- **Deactivation Test**: Log in as Org Admin. Deactivate a manager who has pending approvals. Verify that the approvals are reassigned to their supervisor.

---

### 3.3 - Step 3: Configurations, Document Ingestion, Prompt Security & Multi-Approver Engine

#### 3.3.1 - Database Tables to Create

##### A. Table: `{prefix}heuristic_rule`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `rule_type`: `VARCHAR(7)` (NOT NULL). Valid values: `REGEX`, `KEYWORD`, `BASE64`.
  - `pattern`: `TEXT` (NOT NULL).
  - `status`: `VARCHAR(14)` (NOT NULL, DEFAULT 'ACTIVE'). Valid values: `ACTIVE`, `PENDING_REVIEW`.
  - `created_at`: `DATETIME` (NOT NULL, DEFAULT CURRENT_TIMESTAMP).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}heuristic_rule_type` on `rule_type`.

##### B. Table: `{prefix}document`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `title`: `VARCHAR(255)` (NOT NULL).
  - `file_path`: `VARCHAR(510)` (NOT NULL).
  - `file_hash`: `VARCHAR(64)` (NOT NULL).
  - `owner_id`: `INTEGER` (FK to `{prefix}user(id)`, NOT NULL).
  - `status`: `VARCHAR(8)` (NOT NULL, DEFAULT 'PENDING'). Valid values: `PENDING`, `APPROVED`, `REJECTED`, `ARCHIVED`.
  - `expiry_date`: `DATETIME` (Nullable).
  - `created_at`: `DATETIME` (NOT NULL, DEFAULT CURRENT_TIMESTAMP).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}document_hash` on `file_hash`.
  - `idx_{prefix}document_owner` on `owner_id`.

##### C. Table: `{prefix}document_approval`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `document_id`: `INTEGER` (FK to `{prefix}document(id)`, NOT NULL).
  - `approver_id`: `INTEGER` (FK to `{prefix}user(id)`, NOT NULL).
  - `status`: `VARCHAR(8)` (NOT NULL, DEFAULT 'PENDING'). Valid values: `PENDING`, `APPROVED`, `REJECTED`.
  - `rejection_reason`: `VARCHAR(100)` (Nullable).
  - `rejection_text`: `TEXT` (Nullable).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}document_approval_doc` on `document_id`.
  - `idx_{prefix}document_approval_appr` on `approver_id`.

#### 3.3.2 - Backend Tasks to Implement
- Create API endpoints for Configuration and Heuristics Management (Restricted to Super Admin):
  - `GET/PUT /api/admin/configurations`: Manage queue parameters and threshold rules in `{prefix}system_configuration`.
  - `GET/POST/PUT /api/admin/heuristics`: Manage database rules in `{prefix}heuristic_rule`.
- Implement a background security checker. This runs continuously, scanning files and chat inputs against patterns in `{prefix}heuristic_rule`.
- Implement local safety model wrapper (Ollama/vLLM interface).
- Implement safety auto-learning loop: If the safety model flags an unsafe pattern missing from `{prefix}heuristic_rule`, save the pattern with status `PENDING_REVIEW` and write a system alert into `{prefix}system_notification`.
- Create document upload API endpoint:
  - Save files under the storage base path dynamically loaded from `config.yaml`. For development and testing environments, this resolves to a local directory (e.g., `doc_storage_base_path/year/month/week/date`, situated one folder level up from `app/main.py`'s directory). For production, this will point to remote cloud storage such as an S3 bucket. Prefix files with a UUID.
  - Generate SHA-256 hash. Query database. Warn the user if a duplicate is found within their allowed organizational visibility.
- Implement the multi-approver workflow:
  - Require minimum 2 and maximum 5 approvers.
  - Create review API endpoints to accept approvals or rejection codes.
- Create daily background cron script:
  - Check approval age. After 14 days, post a notification to `{prefix}system_notification`. After 21 days, auto-escalate the request to the assignee's reporting manager.
  - Archive documents exceeding `expiry_date`.
- All database mutations must write history events to `{prefix}audit_log`.

#### 3.3.3 - Frontend Tasks to Implement
- Create the Super Admin Safety Console:
  - Settings panel to update `{prefix}system_configuration`.
  - Rule center to view, add, or approve/reject safety rules in `{prefix}heuristic_rule`.
  - Notification panel displaying unresolved alerts from `{prefix}system_notification`.
- Create the Document Upload interface: File upload area with size and type constraints, displaying warning alerts on duplicate hashes.
- Create the Approvals panel: List of pending files for managers with forms to approve or reject with codes.

#### 3.3.4 - Human Verification & Local Testing
- **Upload and Path Test**: Upload a PDF file. Verify that it is stored on disk inside `backend/data/documents/` in the correct subfolder structure with the UUID prefix.
- **Safety Checker Test**: Attempt to upload a file containing keyword "TEST_ATTACK_STRING" added to heuristics. Verify the API blocks the upload with an HTTP 400 Bad Request.
- **Duplicate Shield Test**: Upload the same file again as the same user. Verify the UI alerts the user of a duplicate. Upload as an unrelated department user and verify no alert appears.
- **Auto-Escalation Test**: Change a pending approval's timestamp in the database to 22 days ago. Run the escalation cron script. Verify that the approval assignee changes to the manager.
- **Audit Verification**: Confirm all table inserts or updates have written rows to `{prefix}audit_log` with correct `table_row_id` values.

---

### 3.4 - Step 4: Parsers, RAG Indexing & Dynamic ACL Filtering

#### 3.4.1 - Database Tables to Create

##### A. Table: `{prefix}document_access_grant`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `document_id`: `INTEGER` (FK to `{prefix}document(id)`, NOT NULL).
  - `user_id`: `INTEGER` (FK to `{prefix}user(id)`, NOT NULL).
  - `expiry_date`: `DATETIME` (Nullable).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}document_access_grant_user_doc` on `(user_id, document_id)`.

#### 3.4.2 - Backend Tasks to Implement
- Write text extractors to extract plaintext from: JSON, XML, HTML (via BeautifulSoup4), PDF (via pypdf), Word/DOCX, Excel/XLSX, PowerPoint/PPTX, and Markdown/TXT files.
- Write the local embedding and vector database indexing script using a deterministic, rule-based chunking strategy based on file type:
  - **PDFs and Word (DOC/DOCX)**: Split chunks at heading boundaries (section-aware). Enforce a soft limit of 800 tokens per chunk and an overlap of 120 tokens. If a heading section exceeds 800 tokens, split it at paragraph breaks.
  - **Spreadsheets (XLS/XLSX)**: Split sheets into exactly one chunk per sheet. Format and preserve the row and column context as structured text.
  - **Presentations (PPT/PPTX)**: Split slides into exactly one chunk per slide. Map the slide title as the chunk heading.
  - **JSON and XML**: Split at top-level keys or elements. Flatten nested data structures and preserve their full path context.
  - **Markdown and Plain Text (TXT)**: Split at heading boundaries (lines starting with `#`) or double newlines. Enforce a soft limit of 800 tokens per chunk and an overlap of 120 tokens.
  - **HTML**: Strip markup tags using BeautifulSoup4, then apply the heading-based split logic used for Markdown.
  - Generate embeddings for each chunk using the local Ollama model (with `nomic-embed-text` weights).
  - Insert vectors into the local Qdrant collection, storing strictly the `document_id` in point metadata.
  - Write the same text chunks into the local Whoosh text search index.
- Implement Dynamic ACL query logic:
  - Query database: Get list of allowed document IDs (owned by user, marked general, matched to their department/team head or lead listings, or explicitly granted in `{prefix}document_access_grant`).
  - Cache this document list (TTL: 60s) and invalidate immediately on organizational or permission updates.
- All database mutations must write history events to `{prefix}audit_log`.

#### 3.4.3 - Frontend Tasks to Implement
- Create the Document Browser UI: Lists all accessible files.
- Create the Access Request dialog: Forms to request access (temporary/permanent) to documents, showing abstract summaries.

#### 3.4.4 - Human Verification & Local Testing
- **Embedding Verification**: Upload a Markdown document. Call the local Qdrant collections API. Verify the point metadata payload contains only the `document_id`.
- **Search Isolation Test**: Log in as a user in Team A. Perform a text search. Verify that search results do not return any text passages from Team B's restricted files.

---

### 3.5 - Step 5: Chat Engine, SSE Streaming & Hashed Audit Logs

#### 3.5.1 - Database Tables to Create

##### A. Table: `{prefix}chat_session`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `user_id`: `INTEGER` (FK to `{prefix}user(id)`, NOT NULL).
  - `title`: `VARCHAR(255)` (Nullable).
  - `description`: `TEXT` (Nullable).
  - `created_at`: `DATETIME` (NOT NULL, DEFAULT CURRENT_TIMESTAMP).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}chat_session_user` on `user_id`.

##### B. Table: `{prefix}chat_message`
- **Engine Compatibility**: SQLite and PostgreSQL.
- **Columns**:
  - `id`: `INTEGER` (Primary Key, Autoincrement/Serial).
  - `session_id`: `INTEGER` (FK to `{prefix}chat_session(id)`, NOT NULL).
  - `role`: `VARCHAR(20)` (NOT NULL). (Values: `USER`, `ASSISTANT`).
  - `content`: `TEXT` (NOT NULL).
  - `created_at`: `DATETIME` (NOT NULL, DEFAULT CURRENT_TIMESTAMP).
- **Primary Key**: `id`
- **Additional Indexes**:
  - `idx_{prefix}chat_message_session` on `session_id`.

#### 3.5.2 - Backend Tasks to Implement
- Implement RAG search retrieval:
  - Query Qdrant and Whoosh for top matches, filtering by allowed document IDs.
  - Combine results using RRF and rerank using the local MiniLM reranker.
- Write chat execution logic:
  - Fetch previous chat message context (last 10 messages) from `{prefix}chat_message`. Summarize older messages using the local LLM.
  - Run heuristic prompt checks on user inputs.
  - Stream LLM tokens back to client using Server-Sent Events (SSE).
  - Run post-generation safety checks on LLM outputs before streaming.
- Implement session title and description generation: After the first 3 conversation turns, query the local LLM to generate a contextual title and a brief summary/description of the chat session, and save them to `{prefix}chat_session`. Periodically update the description as the conversation continues to enable user keyword searching.
- Implement the compliance log auditing:
  - Relational database stores plaintext chat sessions and message histories.
  - Write Portable Compliance Logs: For every chat, append a row to a local JSONL file containing the timestamp, user ID, and SHA-256 hashes of the prompt and response. Plaintext must never be written to this file.
- All database mutations must write history events to `{prefix}audit_log`.

#### 3.5.3 - Frontend Tasks to Implement
- Create the Chat Screen:
  - Left panel listing past chat sessions, complete with a search bar allowing users to search sessions by title and LLM-generated description.
  - Main conversation feed displaying streamed responses, citation cards, and search status alerts.

#### 3.5.4 - Human Verification & Local Testing
- **Chat Stream Test**: Initiate a chat. Verify the response streams in real time and includes clickable citation links to source documents.
- **Compliance Audit Check**: Open the local JSONL compliance log file. Verify that prompts and responses appear only as SHA-256 hashes. Verify that the SQL database contains the plaintext history matching the log timestamps.
