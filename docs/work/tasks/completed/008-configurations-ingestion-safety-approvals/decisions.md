# Decisions: Configurations, Ingestion, Safety, and Approvals

## Architectural Decisions
1. **Local Safety Model Fallback**: If the local Ollama/vLLM server is offline, the safety check falls back to a simulated safety scorer checking for key blocking terms to prevent system crashes.
2. **Auto-Learning Safety Loop**: If the local model detects a new threat that is not catalogued in the heuristic rules database table, it dynamically adds the rule as `PENDING_REVIEW` and notifies the Super Admin.
3. **Partitioned File Storage**: Saved files are partitioned dynamically using a nested directory structure `year/month/week/date/` and prepended with a UUID to prevent filename collisions.
4. **Duplicate Warnings Scope**: Duplicate document checking calculates the content's SHA-256 hash. It warns only if a duplicate exists within the user's active access scope (owned, department-scoped, team-scoped, or explicitly granted) to protect data privacy.
