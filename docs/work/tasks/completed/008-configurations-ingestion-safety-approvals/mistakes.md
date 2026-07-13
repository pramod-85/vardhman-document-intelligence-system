# Mistakes: Configurations, Ingestion, Safety, and Approvals

## Lessons Learned
- *Mistake*: Initially checking duplicates system-wide without ACL checks could leak document presence across departments.
  *Correction*: Restricted duplicate checking only to files visible under the user's ACL.
- *Mistake*: Hardcoding the local Ollama base URL to `http://localhost:11434` prevents connecting to remote nodes on the local network or private cloud.
  *Correction*: Identified the need for configuration settings, which will be implemented in task `010`.
