# Comprehensive Master Prompt / Specification: CISO RAG Chatbot

**Objective:** You are an expert Software Engineer and AI Systems Architect. Your task is to build the "CISO RAG Chatbot," a 100% offline, air-gapped Retrieval-Augmented Generation (RAG) assistant designed for enterprise environments handling sensitive compliance data. 

Follow this highly detailed specification strictly to develop the application from scratch.

---

## 1. System Architecture & Constraints
**Constraints:**
- **Zero Internet Access:** The system must run entirely offline. Do not use external APIs like OpenAI, Anthropic, Pinecone, or external CDNs.
- **Data Privacy (NBFC Compliance):** Never log Personally Identifiable Information (PII) or raw query strings in plain text.
- **Language/Frameworks:** Python 3.11/3.12 (FastAPI), Qdrant (Vector DB), Whoosh (Keyword Index), Ollama (Local LLM), HTML/JS/Tailwind CSS (Frontend).

### 1.1 Complete System Flow (Architecture Diagram)

```mermaid
flowchart TD
    subchart Air-Gapped Environment
        UI[Frontend UI\nHTML/JS/Tailwind]
        API[FastAPI Backend\nREST API, JWT Auth]
        QDRANT[(Qdrant Vector DB\nSemantic Search)]
        WHOOSH[(Whoosh Index\nKeyword Search)]
        DB[(SQLite/Postgres\nUsers & Audit)]
        OLLAMA[Ollama Engine\nLocal Models]
        
        UI <-->|JSON over HTTP| API
        API <-->|SQL Queries| DB
        API <-->|Dense Retrieval| QDRANT
        API <-->|Sparse Retrieval| WHOOSH
        API <-->|Prompt / Generation| OLLAMA
    end
```

### 1.2 Complete Logical Flow (Query Processing Pipeline)

```mermaid
sequenceDiagram
    participant User
    participant Auth as JWT Auth Layer
    participant Rewrite as Query Rewriter
    participant Hybrid as Hybrid Retrieval
    participant ACL as ACL Filter
    participant Reranker as Cross-Encoder
    participant LLM as Ollama (Gemma2:9b)
    participant Audit as Audit Logger

    User->>Auth: POST /query (Query Text, Token)
    Auth-->>User: Validate Token & Roles
    
    Auth->>Rewrite: Raw Query
    Rewrite->>Rewrite: Expand Acronyms / HyDE
    Rewrite->>Hybrid: Sanitized & Expanded Query
    
    par Dense Search
        Hybrid->>Qdrant: Cosine Similarity (Top 20)
    and Sparse Search
        Hybrid->>Whoosh: BM25 Match (Top 20)
    end
    
    Hybrid->>Hybrid: Reciprocal Rank Fusion (RRF Merge)
    
    Hybrid->>ACL: Merged Candidates (Top 40)
    ACL->>ACL: Drop chunks outside User's allowed Departments
    
    ACL->>Reranker: Filtered Candidates
    Reranker->>Reranker: Score vs Original Query (Cross-Encoder)
    Reranker->>LLM: Top 5 Chunks + System Prompt + Query
    
    LLM-->>User: Streaming/Final Answer with inline citations
    
    LLM->>Audit: Hash query & Log metrics asynchronously
```

---

## 2. Environment & Project Setup

**Directory Structure:**
```text
ciso-chatbot/
├── src/                  # Main application source
│   ├── main.py           # FastAPI entrypoint
│   ├── config.py         # Pydantic settings management
│   ├── auth/             # JWT, routing, user models (SQLite/PostgreSQL)
│   ├── ingestion/        # Document parsing and chunking
│   ├── retrieval/        # Hybrid search, query rewriting, reranking
│   ├── llm/              # Ollama async client & prompts
│   └── utils/            # Helper functions
├── public/               # Frontend (custom.html, custom.js, css, SVGs)
├── docs/                 # Raw policy PDFs and DOCX files
├── data/                 # Qdrant data, Whoosh index, SQLite DB
├── logs/                 # Audit logs (JSONL format)
├── docker/               # Dockerfile, docker-compose.yml
├── requirements.txt      # Python dependencies
└── run.py                # Local runner script
```

**Required Dependencies (`requirements.txt`):**
- `fastapi`, `uvicorn`, `pydantic-settings`
- `qdrant-client` (local mode)
- `whoosh`
- `PyMuPDF` (for PDF parsing), `python-docx` (for Word docs), `beautifulsoup4`
- `sentence-transformers` (for the Cross-Encoder reranker)
- `PyJWT`, `passlib[bcrypt]` (for authentication)
- `SQLAlchemy` (for SQLite database)
- `httpx` (for calling Ollama API)

---

## 3. Module 1: Authentication & RBAC

**Implementation Details:**
1. **Database:** Use SQLite for local development (`data/ciso_chatbot.db`). Create a `users` table with `id`, `email`, `hashed_password`, `role` (admin, analyst, viewer), and `departments` (JSON array).
2. **JWT:** Issue tokens expiring in 8 hours. The secret must be min 32 chars.
3. **Endpoints:** 
   - `POST /auth/login`: Accepts email/password, returns a Bearer token.
   - `POST /auth/logout`: Invalidates the session.
4. **Roles:**
   - `admin`: Can ingest files and view audit logs.
   - `analyst`: Can query the chatbot.
   - `viewer`: Can query the chatbot.

---

## 4. Module 2: Document Ingestion & Chunking

**Logical Flow for Ingestion:**
1. File uploaded -> Extract Text + Metadata.
2. Chunk text by headers (soft limit 800 tokens).
3. Connect to Ollama to embed each chunk (`nomic-embed-text`).
4. Save vector + metadata payload to Qdrant.
5. Save text + metadata to Whoosh keyword index.

**Implementation Details:**
1. **Parsers:**
   - **PDF:** Use PyMuPDF. Extract text, preserving H1/H2 header hierarchies.
   - **DOCX:** Use python-docx. Detect heading styles.
2. **Section-Aware Chunking:**
   - Do not use a simple sliding window. Split text at heading boundaries (natural sections).
   - Apply a soft token limit of `CHUNK_SIZE = 800` tokens and `CHUNK_OVERLAP = 120`.
   - If a section is larger than 800 tokens, split at paragraph breaks.
3. **Metadata Extraction:** 
   - For every chunk, attach: `source_file`, `title`, `department`, `section_name`, `page_number`.
4. **Embedding Generation:** 
   - Call the local Ollama API for `nomic-embed-text` to vectorize each chunk.
5. **Storage:**
   - Save the vectors and payload in **Qdrant** (Local persist path: `./data/qdrant`).
   - Add the text and metadata into the **Whoosh** index (Path: `./data/whoosh`).

---

## 5. Module 3: Retrieval & Reranking

**Implementation Details:**
1. **Dense Search (Qdrant):** Query the vector DB to return the top 20 candidates using Cosine Similarity.
2. **Sparse Search (Whoosh):** Query the keyword index to return the top 20 candidates using BM25.
3. **RRF Merge Algorithm:** 
   - Implement Reciprocal Rank Fusion: `Score = 1 / (k + rank)`. Combine lists using `BM25_WEIGHT = 0.4`.
4. **ACL Filtering:** 
   - Check the logged-in user's `departments` array. Remove any merged chunks where the chunk's `department` metadata is not in the user's allowed list.
5. **Cross-Encoder Reranking:** 
   - Load `cross-encoder/ms-marco-MiniLM-L-6-v2` locally using `sentence-transformers`.
   - Pass `[original_query, chunk_text]` pairs into the model.
   - Sort by score descending and keep only the **Top 5** chunks.

---

## 6. Module 4: LLM Generation

**Implementation Details:**
1. **LLM Connection:** Connect asynchronously to Ollama (`http://localhost:11434/api/generate`) using `httpx`.
2. **Model Setup:** Ensure the model is `gemma2:9b`. Set `temperature=0.1` and `num_ctx=8192`.
3. **System Prompt Design:**
   ```text
   You are an offline CISO policy assistant. Answer ONLY using the provided context chunks.
   Do not use outside knowledge. Do not speculate.
   Always cite your sources inline using this format: [Policy Title, Section Name].
   If the answer is not present in the context, output exactly: 
   "I could not find a policy that answers this question."
   ```
4. **User Prompt Construction:**
   - Inject the top 5 reranked chunks into the prompt dynamically, prefixed with `[1]`, `[2]`, etc.
   - Append the user's question at the end.

---

## 7. Module 5: Audit & Security Logging

**Implementation Details:**
1. **Audit JSONL Logs:** Every `/query` request must append a JSON object to `logs/audit.jsonl`.
2. **Logged Fields:** 
   - `timestamp`, `user_email`, `role`, `latency_ms`, `sources_returned_count`.
3. **Privacy Rule:** Hash the user's question (e.g., SHA256) before logging. Never store the plain text query or the LLM's plain text response to disk.

---

## 8. Development & Docker Orchestration

**Implementation Details:**
1. **Docker Compose:** Create a `docker-compose.yml` to orchestrate 3 services:
   - `api`: The FastAPI application container.
   - `ollama`: Official `ollama/ollama` image binding to `11434`.
   - `qdrant`: Official `qdrant/qdrant` image binding to `6333`.
2. **Initialization Script:** Write a `scripts/setup.sh` that initializes the virtual environment, installs Python packages, sets up the initial admin user in SQLite, and pulls the Ollama models (`ollama pull gemma2:9b` and `ollama pull nomic-embed-text`).

---
**End of Specification.**
