# Findings: Configurations, Ingestion, Safety, and Approvals

## Key Findings
- Scanning files byte-by-byte for Base64 blocks and recursively running safety checks is highly effective for identifying hidden payloads.
- Restricting duplicate checks to the user's ACL prevents malicious users from querying the system with random file hashes to find out if a sensitive document exists in other departments.
- Automatically escalating approvals to the reporting manager after 21 days keeps the document review queue moving.
