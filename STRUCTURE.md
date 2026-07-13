# Project Structure: Vardhman Document Intelligence System

This document tracks the layout and purpose of directories and core files within the repository.

## Directory Layout

```text
2. Capstone project/
├── backend/                  # Python FastAPI Backend
│   ├── alembic/              # Alembic migration module
│   │   ├── env.py            # Migration runtime context configuration
│   │   ├── script.py.mako    # Revision script template
│   │   └── versions/         # Incremental schema migration scripts
│   ├── app/                  # Application code (API routes, services, schemas)
│   │   ├── api/              # API route controllers
│   │   │   ├── admin.py      # Administration router endpoints
│   │   │   ├── auth.py       # Authentication router endpoints
│   │   │   ├── dependencies.py # Shared API injection validators
│   │   │   └── document.py   # Document review, upload, and notification API
│   │   ├── cli/              # CLI administration modules
│   │   │   └── seed.py       # Seeding script for bootstrap configuration
│   │   ├── core/             # Application engines and constants
│   │   │   ├── config.py     # Configuration parsing settings loader
│   │   │   ├── database.py   # Connection engine and declarative base mapping
│   │   │   └── security.py   # Password hashing and JWT helpers
│   │   ├── db/               # Relational database components
│   │   │   ├── hierarchy.py  # Hierarchy cycle validation logic
│   │   │   └── models.py     # Database schema models (prefixed)
│   │   ├── services/         # Business logic and external service integrations
│   │   │   ├── approval.py   # Multi-approver escalation workflows
│   │   │   ├── cron.py       # Document ingestion and retirement cron tasks
│   │   │   ├── document.py   # File text extractors and allowed RAG ID resolvers
│   │   │   ├── indexing.py   # Deterministic chunking parsers and vector Qdrant/Whoosh sync
│   │   │   └── safety.py     # Regex heuristic prompt scan checks
│   │   └── main.py           # FastAPI server initializer & startup task triggers
│   ├── data/                 # Local data storage directories
│   │   ├── backups/          # Database backups and checksum logs
│   │   ├── database/         # SQLite local database (vdis.db)
│   │   └── documents/        # Uploaded source files (year/month/week/date partitioned)
│   ├── tests/                # Unit and integration test suites
│   │   └── test_hierarchy.py # Unit tests for circular reporting checks
│   ├── alembic.ini           # Alembic database migrations manager config
│   ├── poetry.lock           # Backend dependency lockfile
│   └── pyproject.toml        # Backend dependencies (FastAPI, SQLAlchemy, etc.)
├── docs/                     # Project Documentation
│   ├── reference/            # Source papers and external PDFs
│   ├── work/                 # Session progress logs and task folder system
│   │   ├── state/            # Active tasks tracker
│   │   └── tasks/            # Historical task records (active/completed)
│   ├── Vardhman_Document_Intelligence_System_PRD.md
│   └── Vardhman_Document_Intelligence_System_technical_implementation.md
├── frontend/                 # React TypeScript Frontend
│   ├── node_modules/         # Package dependencies directory
│   ├── src/                  # React source code components and hooks
│   │   ├── assets/           # Client graphic assets
│   │   ├── App.tsx           # App root component
│   │   ├── index.css         # Tailwind CSS v4 entrypoint
│   │   └── main.tsx          # React application mount script
│   ├── package.json          # Node packages and build scripts
│   ├── tsconfig.json         # TypeScript configuration
│   └── vite.config.ts        # Vite configuration integrated with Tailwind CSS v4
├── config.yaml               # Root static configuration settings
├── STRUCTURE.md              # Project structure tracker (this file)
└── README.md                 # Main workspace README
```

## Core Components

- **FastAPI Backend (`backend/`)**: Built using Python 3.12, using SQL Alchemy and Whoosh/Qdrant clients for indexing.
- **React Frontend (`frontend/`)**: Vite React TS application styled using Tailwind CSS v4.
- **Static Configuration (`config.yaml`)**: Stores active environment flag, JWT lifetimes, and recovery credential hash.
