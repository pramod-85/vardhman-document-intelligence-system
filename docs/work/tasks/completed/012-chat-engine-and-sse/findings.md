# Findings: Task 012: Chat Engine, SSE Streaming & Hashed Compliance Logs

1. **Qdrant API Versioning**: Modern versions of `qdrant-client` (v1.10.0+) deprecated the `.search()` method. A try-except fallback trying `.query_points()` first and falling back to `.search()` ensures compatibility across dev, testing, and production environments.
2. **FastAPI Pydantic Date Serialization**: Returning raw Python `datetime` objects in Pydantic models with `from_attributes = True` requires the Pydantic type to be declared as `datetime` (not `str`). declared as `datetime`, FastAPI/Pydantic automatically serializes it to an ISO-8601 string.
3. **Browser Paint Lockup on SSE Streaming**: Rapidly scrolling the page with `scrollIntoView({ behavior: 'smooth' })` on every token chunk (multiple times per second) chokes the browser's repaint cycle, causing the text to look frozen. Using `behavior: 'auto'` (instant) solves this performance bottleneck.
