# Task Plan: Setup Connection to External Ollama LLM

## Part 1: Technical Specification

### Problem
The backend services currently query the local safety model and generate document summaries using a hardcoded local URL (`http://localhost:11434`). This prevents the system from connecting to external Ollama instances running on the network or private cloud.

### Affected Components
- **Static Configuration**: `config.yaml`
- **Backend Core Settings**: `backend/app/core/config.py`
- **Backend Services**: `backend/app/services/safety.py`, `backend/app/services/document.py`

### Acceptance Criteria
1. **GIVEN** a custom Ollama endpoint is configured in `config.yaml`, **WHEN** the backend server starts, **THEN** it validates the URL and reads it into system settings successfully.
2. **GIVEN** a custom Ollama endpoint is active, **WHEN** a document is uploaded, **THEN** the system queries the remote Ollama server for safety scanning and summary generation.
3. **GIVEN** the remote Ollama server is unreachable, **WHEN** a document is uploaded, **THEN** the system falls back to heuristic safety checks and local summary defaults without crashing.

---

## Part 2: Implementation Tasks

- `[x]` Task 1: Add configuration parameter `ollama_base_url` to `backend/config.yaml`
  - *Verify*: Read `backend/config.yaml` to ensure it is written.
- `[x]` Task 2: Update Settings schema in `config.py`
  - *Verify*: Start backend and check that it initializes without validation errors.
- `[x]` Task 3: Refactor safety queries to use settings base URL in `safety.py`
  - *Verify*: Ensure the code compiles.
- `[x]` Task 4: Refactor summary queries to use settings base URL in `document.py`
  - *Verify*: Ensure the code compiles.
- `[ ]` Task 5: Integration Verification
  - *Verify*: Upload a file and verify that the backend hits the remote Ollama server.
