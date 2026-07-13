# Findings: Document Access Control & RAG Indexing

- **Document-Type Specific Chunking**: 
  - Plain Text/Markdown: Heading boundaries (`#`) or double newlines (800 words soft limit, 120 words overlap).
  - PDFs: paragraph parsing with capitalized sentence boundary headers.
  - DOCX: native Heading styles extraction.
  - Excel: exactly one chunk per sheet, preserving cell references and context.
  - PowerPoint: exactly one chunk per slide, slide titles mapped as headings.
  - HTML: BeautifulSoup text element extraction with tags mapped as boundaries.
  - JSON/XML: structural top-level key/element split and flattening.
- **Chunk Validations**: Ensured clean ingestion by rejecting segments below 20 words, elements without alphanumeric text, and exact internal duplicate chunks.
- **Concurrency Locks**: Managed background tasks using DB-level status variables (`ingestion_cron_status`, `retirement_cron_status`). Adding stale lock timeouts (900 seconds) prevents locking if worker crashes.
- **Dynamic ACL RAG Filters**: Joining with `DocumentAccessScope` and filtering by status `'INGESTED'` in a distinct SQL outer query provides secure similarity searches.
- **Client Form Rules**: Added file picker `accept` filters and onChange script extension validation.
