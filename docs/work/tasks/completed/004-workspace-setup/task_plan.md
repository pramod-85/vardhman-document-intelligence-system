# Task Plan: Workspace and Dependency Setup

This task sets up the initial workspace structure, static configurations, and dependency files for the Vardhman Document Intelligence System.

## Proposed Steps

### Step 1: Create Data Directories
Create local database, documents, and backups directories inside `backend/data/`.
- **Target**: Create `backend/data/database/`, `backend/data/documents/`, `backend/data/backups/`.

### Step 2: Create Static Configuration
Create `config.yaml` at the project root.
- **Target**: Create `config.yaml` containing the development environment settings, database path, JWT durations, and Super Admin recovery hash.

### Step 3: Initialise Backend Dependencies
Set up Poetry and add backend dependencies.
- **Target**: Create `backend/pyproject.toml` and install packages.

### Step 4: Initialise Frontend Dependencies
Create Vite React TS project and configure Tailwind CSS v4.
- **Target**: Set up Vite React TS project and install Tailwind CSS v4 with its Vite plugin.

## Verification
- Verify directories exist.
- Verify `config.yaml` exists.
- Verify dependencies install successfully.
