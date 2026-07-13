# Mistakes: Task 012: Chat Engine, SSE Streaming & Hashed Compliance Logs

1. **Pydantic Types Mismatch**: Declared `created_at` as a `str` in the response models which conflicted with the `datetime` objects stored in SQLite, raising a `ResponseValidationError`.
2. **Qdrant Client search Method Deletion**: Assumed `.search()` is present in all `qdrant-client` versions. It is deprecated in favor of `query_points` on newer versions.
3. **Smooth Scroll Render Thread Lock**: Using `behavior: 'smooth'` in `scrollIntoView` during character-by-character SSE streaming caused Chrome to freeze rendering of text until the window reflowed.
