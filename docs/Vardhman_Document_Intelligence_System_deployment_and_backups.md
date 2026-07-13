# Vardhman Document Intelligence System: Deployment and Backups Specification

This document details the local deployment process, application security controls, and backup procedures for the Vardhman Document Intelligence System. The system runs in a local environment for development, testing, and demonstrations, with guidelines prepared for future production setups.

---

## 1. Local Development and Testing Deployment

### Prerequisites
- Python 3.11 or 3.12 installed locally.
- Node.js (version 18 or later) installed locally.
- Poetry dependency manager installed.

### Setup and Startup Steps

1. **Workspace Setup**:
   - Clone the project repository to the local machine.
   - Create the local directories for database storage and document uploads:
     ```bash
     mkdir -p backend/data/database
     mkdir -p backend/data/documents
     mkdir -p backend/data/backups
     ```

2. **Backend Configuration**:
   - Navigate to the backend directory:
     ```bash
     cd backend
     ```
   - Install dependencies using Poetry:
     ```bash
     poetry install
     ```
   - Copy the configuration template to create `config.yaml` at the root directory:
     ```yaml
     environment: "development"
     db_table_prefix: "vdis_"
     doc_storage_base_url: "./data/documents"
     jwt_secret_key: "development_only_secret_key_change_in_production"
     
     # Database connection configuration (single user)
     database:
       db_user: "dev_db_user"
       db_pass: "dev_db_password"
       db_url: "sqlite:///./data/database/vdis.db"
     ```

3. **Database Migration**:
   - Apply schema changes using Alembic:
     ```bash
     poetry run alembic upgrade head
     ```
   - Initialize the Super Admin user:
     ```bash
     poetry run python -m app.cli create-super-admin
     ```

4. **Start the API Server**:
   - Start the FastAPI application on local port 8000:
     ```bash
     poetry run uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
     ```

5. **Start the Frontend**:
   - Navigate to the frontend directory:
     ```bash
     cd ../frontend
     ```
   - Install packages and start the Vite dev server:
     ```bash
     npm install
     npm run dev
     ```

---

## 2. Infrastructure Security

### Local Environment Port Policy
- **FastAPI API Server**: Restrict to `127.0.0.1:8000`. Do not expose port 8000 to the external local area network (LAN).
- **Vite Frontend Server**: Restrict to `127.0.0.1:5173`.
- **SQLite Database Files**: Set file system permissions on `backend/data/database/vdis.db` to read/write only for the operating system user running the backend process.

### SSL/TLS Certificate Configuration (Local)
- Even in development, secure traffic using HTTPS. Generate self-signed certificates locally using OpenSSL:
  ```bash
  openssl req -x509 -newkey rsa:4096 -keyout dev_key.pem -out dev_cert.pem -sha256 -days 365 -nodes
  ```
- Configure the FastAPI server to run with these files:
  ```bash
  poetry run uvicorn app.main:app --host 127.0.0.1 --port 8000 --ssl-keyfile=dev_key.pem --ssl-certfile=dev_cert.pem
  ```

---

## 3. Backup and Verification Procedures

### Backup Storage Directory
Save all backup outputs in a local folder: `./backend/data/backups/`. For production setups, this directory will be replaced by a local NAS mount.

### Backup Shell Script (`backend/app/services/backup.sh`)
```bash
#!/bin/bash
# Local backup script for development and testing

BACKUP_DIR="./data/backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
mkdir -p "$BACKUP_DIR"

# 1. Back up SQLite Database
cp "./data/database/vdis.db" "$BACKUP_DIR/vdis_db_$TIMESTAMP.db"

# 2. Back up Whoosh Search Index
tar -czf "$BACKUP_DIR/vdis_index_$TIMESTAMP.tar.gz" "./data/index"

# 3. Compute Checksums
sha256sum "$BACKUP_DIR/vdis_db_$TIMESTAMP.db" > "$BACKUP_DIR/vdis_db_$TIMESTAMP.db.sha256"
sha256sum "$BACKUP_DIR/vdis_index_$TIMESTAMP.tar.gz" > "$BACKUP_DIR/vdis_index_$TIMESTAMP.tar.gz.sha256"

# 4. Verify Backup Status
if sha256sum -c "$BACKUP_DIR/vdis_db_$TIMESTAMP.db.sha256" && sha256sum -c "$BACKUP_DIR/vdis_index_$TIMESTAMP.tar.gz.sha256"; then
    echo "Backup completed and verified successfully."
    exit 0
else
    echo "Backup verification failed!"
    exit 1
fi
```

### Human Verification of Backups
- Run the backup script: `bash backend/app/services/backup.sh`.
- Check the output files in `./data/backups/`. Verify that the `.db` file, the compressed index tarball, and their matching `.sha256` checksum files exist.
- Modify one character inside the backed-up database file and run `sha256sum -c vdis_db_timestamp.db.sha256` manually. Verify that the checksum command fails, proving that verification detects data changes.
