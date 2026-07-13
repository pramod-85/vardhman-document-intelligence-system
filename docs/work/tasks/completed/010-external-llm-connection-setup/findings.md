# Findings: Setup Connection to External Ollama LLM

## Key Findings
- Centralizing connection strings inside `Settings` avoids configuration mismatch and allows secure deployment configuration using system environment variables in production.
- Verification checks confirm correct URL concatenation during API calls.
