# Decisions: Setup Connection to External Ollama LLM

## Architectural Decisions
1. **Unified Configuration**: Centralized the Ollama connection base URL in `config.yaml` to ensure consistency between different backend services.
2. **Graceful Defaulting**: Provided `http://localhost:11434` as the default fallback parameter in Pydantic schema validation to maintain backward compatibility with local development setups.
3. **Nested Configurations**: Structured LLM connection credentials under a dedicated nested block `llm` in `backend/config.yaml` to match the relational database configuration hierarchy.
4. **Document Storage Decoupling**: Structured document storage settings under a nested block `doc_storage` with attribute `base_url` to allow switching to S3 or remote storage simply by updating the configuration.
5. **Codebase Setting Isolation**: Moved `environment` to a nested block `codebase` in `backend/config.yaml` to completely isolate project codebase running modes from core operational settings.
