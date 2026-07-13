# Decisions: Task 012: Chat Engine, SSE Streaming & Hashed Compliance Logs

1. **Context Document Name Resolution**: Instead of passing database internal indicators like `[Document ID: 5]` in the RAG prompt, the backend resolves document titles and feeds them in the prompt structure (e.g., `--- Source Document: Vardhman_Safety_Guidelines.pdf ---`).
2. **Citations Deduplication & Security**: Citations are deduplicated by `document_id` so that each document title appears once in the sources. The frontend displays citations as plain text badges without links, as users may be authorized to consult a document via chat but not view the raw file.
3. **Custom Inline HTML/Markdown Parser**: Since dependencies cannot be installed in the air-gapped system, we implemented a custom React Markdown-to-HTML parser using regex. It handles standard markdown elements along with inline HTML tags (`<sup>`, `<sub>`, `<strong>`, `<b>`, `<i>`) and sanitizes raw unmatched tags.
