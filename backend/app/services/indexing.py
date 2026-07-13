"""
Indexing Service: Handles document text chunking (by file type), chunk validation,
optional LLM refinement pass, embedding generation via Ollama,
and storage into local Qdrant (vector search) and Whoosh (full-text search) indices.
"""
import os
import io
import re
import logging
import httpx
import json
import hashlib
from datetime import datetime
from sqlalchemy.orm import Session

from pypdf import PdfReader
from docx import Document as DocxDocument
import openpyxl
from pptx import Presentation
from bs4 import BeautifulSoup

from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct
from whoosh import index as whoosh_index
from whoosh.fields import Schema, TEXT, ID, NUMERIC

from app.core.config import settings

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------
CHUNK_SIZE_LIMIT = 800     # Word limit per chunk for textual formats
CHUNK_OVERLAP = 120        # Overlap words for textual formats
QDRANT_COLLECTION = "vdis_documents"
EMBEDDING_DIM = 768       # nomic-embed-text output dimension
WHOOSH_INDEX_DIR = os.path.join("data", "whoosh_index")
QDRANT_STORAGE_DIR = os.path.join("data", "qdrant_storage")

# ---------------------------------------------------------------------------
# Per-File-Type Chunking Strategies
# ---------------------------------------------------------------------------
def chunk_document_by_type(content: bytes, filename: str) -> list[str]:
    """
    Parses and chunks a document based on its extension.
    Implementation matches PRD Section 5.1 rules.
    """
    _, ext = os.path.splitext(filename.lower())
    chunks = []
    
    try:
        # 1. Plain Text and Markdown
        if ext in [".txt", ".md"]:
            text = content.decode("utf-8", errors="ignore")
            lines = text.split("\n")
            current_chunk = []
            current_words = 0
            for line in lines:
                # Split at heading boundaries (lines starting with #) or double newlines (empty lines)
                if line.strip().startswith("#") or not line.strip():
                    if current_chunk:
                        chunks.append("\n".join(current_chunk))
                        current_chunk = []
                        current_words = 0
                if line.strip():
                    current_chunk.append(line)
                    current_words += len(line.split())
                    if current_words >= CHUNK_SIZE_LIMIT:
                        chunks.append("\n".join(current_chunk))
                        # Create overlap
                        words = "\n".join(current_chunk).split()
                        overlap_words = words[-CHUNK_OVERLAP:] if len(words) > CHUNK_OVERLAP else words
                        current_chunk = [" ".join(overlap_words)]
                        current_words = len(overlap_words)
            if current_chunk:
                chunks.append("\n".join(current_chunk))

        # 2. PDF
        elif ext == ".pdf":
            reader = PdfReader(io.BytesIO(content))
            current_chunk = []
            current_words = 0
            for page in reader.pages:
                page_text = page.extract_text() or ""
                paragraphs = page_text.split("\n\n")
                for para in paragraphs:
                    para = para.strip()
                    if not para:
                        continue
                    words_in_para = para.split()
                    # Treat short capitalized paragraph without ending punctuation as a heading boundary
                    is_heading = len(words_in_para) < 15 and para[0].isupper() and para[-1] not in ['.', '?', '!', ':']
                    
                    if is_heading and current_chunk:
                        chunks.append("\n\n".join(current_chunk))
                        current_chunk = []
                        current_words = 0
                    
                    current_chunk.append(para)
                    current_words += len(words_in_para)
                    
                    if current_words >= CHUNK_SIZE_LIMIT:
                        chunks.append("\n\n".join(current_chunk))
                        all_words = "\n\n".join(current_chunk).split()
                        overlap_words = all_words[-CHUNK_OVERLAP:] if len(all_words) > CHUNK_OVERLAP else all_words
                        current_chunk = [" ".join(overlap_words)]
                        current_words = len(overlap_words)
            if current_chunk:
                chunks.append("\n\n".join(current_chunk))

        # 3. Word (DOC/DOCX)
        elif ext in [".doc", ".docx"]:
            doc = DocxDocument(io.BytesIO(content))
            current_chunk = []
            current_words = 0
            for para in doc.paragraphs:
                text = para.text.strip()
                if not text:
                    continue
                # Split at heading boundaries (style or capitalization checks)
                is_heading = para.style.name.startswith("Heading") or (len(text.split()) < 15 and text.isupper())
                
                if is_heading and current_chunk:
                    chunks.append("\n".join(current_chunk))
                    current_chunk = []
                    current_words = 0
                
                current_chunk.append(text)
                current_words += len(text.split())
                if current_words >= CHUNK_SIZE_LIMIT:
                    chunks.append("\n".join(current_chunk))
                    all_words = "\n".join(current_chunk).split()
                    overlap_words = all_words[-CHUNK_OVERLAP:] if len(all_words) > CHUNK_OVERLAP else all_words
                    current_chunk = [" ".join(overlap_words)]
                    current_words = len(overlap_words)
            if current_chunk:
                chunks.append("\n".join(current_chunk))

        # 4. Excel (XLS/XLSX)
        elif ext in [".xls", ".xlsx"]:
            wb = openpyxl.load_workbook(io.BytesIO(content), read_only=True)
            for sheet in wb.worksheets:
                sheet_text = f"Sheet: {sheet.title}\n"
                rows_text = []
                for r_idx, row in enumerate(sheet.iter_rows(values_only=True), 1):
                    row_vals = [str(val) for val in row if val is not None]
                    if row_vals:
                        rows_text.append(f"Row {r_idx}: " + " | ".join(row_vals))
                if rows_text:
                    sheet_text += "\n".join(rows_text)
                    chunks.append(sheet_text)

        # 5. PowerPoint (PPT/PPTX)
        elif ext in [".ppt", ".pptx"]:
            prs = Presentation(io.BytesIO(content))
            for s_idx, slide in enumerate(prs.slides, 1):
                slide_text = f"Slide {s_idx}"
                if slide.shapes.title:
                    slide_text += f": {slide.shapes.title.text}\n"
                else:
                    slide_text += "\n"
                
                body_parts = []
                for shape in slide.shapes:
                    if shape != slide.shapes.title and hasattr(shape, "text") and shape.text.strip():
                        body_parts.append(shape.text.strip())
                if body_parts:
                    slide_text += "\n".join(body_parts)
                chunks.append(slide_text)

        # 6. HTML
        elif ext in [".html", ".htm"]:
            soup = BeautifulSoup(content, "html.parser")
            current_chunk = []
            current_words = 0
            for elem in soup.find_all(text=True):
                text = elem.strip()
                if not text:
                    continue
                parent_tag = elem.parent.name if elem.parent else ""
                is_heading = parent_tag in ["h1", "h2", "h3", "h4", "h5", "h6"]
                
                if is_heading and current_chunk:
                    chunks.append("\n".join(current_chunk))
                    current_chunk = []
                    current_words = 0
                
                current_chunk.append(text)
                current_words += len(text.split())
                if current_words >= CHUNK_SIZE_LIMIT:
                    chunks.append("\n".join(current_chunk))
                    all_words = "\n".join(current_chunk).split()
                    overlap_words = all_words[-CHUNK_OVERLAP:] if len(all_words) > CHUNK_OVERLAP else all_words
                    current_chunk = [" ".join(overlap_words)]
                    current_words = len(overlap_words)
            if current_chunk:
                chunks.append("\n".join(current_chunk))

        # 7. JSON
        elif ext == ".json":
            data = json.loads(content.decode("utf-8", errors="ignore"))
            if isinstance(data, dict):
                for key, val in data.items():
                    flat_val = json.dumps(val, indent=2, ensure_ascii=False)
                    chunks.append(f"Key: {key}\nValue: {flat_val}")
            elif isinstance(data, list):
                for idx, item in enumerate(data):
                    flat_val = json.dumps(item, indent=2, ensure_ascii=False)
                    chunks.append(f"Index {idx}\nValue: {flat_val}")
            else:
                chunks.append(str(data))

        # 8. XML
        elif ext == ".xml":
            soup = BeautifulSoup(content, "xml")
            root = soup.find()
            if root:
                for child in root.find_all(recursive=False):
                    chunks.append(child.prettify())
            else:
                chunks.append(content.decode("utf-8", errors="ignore"))

    except Exception as e:
        logger.error(f"Error during type-specific chunking of {filename}: {e}", exc_info=True)
        # Fallback word-based chunker
        text = content.decode("utf-8", errors="ignore")
        words = text.split()
        start = 0
        while start < len(words):
            end = start + CHUNK_SIZE_LIMIT
            chunks.append(" ".join(words[start:end]))
            start += CHUNK_SIZE_LIMIT - CHUNK_OVERLAP

    return chunks

# ---------------------------------------------------------------------------
# Chunk Validation
# ---------------------------------------------------------------------------
def validate_and_filter_chunks(chunks: list[str]) -> list[str]:
    """
    Validates and cleans chunks:
    - Rejects chunks < 20 tokens (words)
    - Rejects chunks with no alphanumeric characters
    - Rejects duplicate chunks within the same document
    """
    seen_hashes = set()
    filtered = []
    for chunk in chunks:
        chunk_clean = chunk.strip()
        words = chunk_clean.split()
        if len(words) < 20:
            continue
        if not any(char.isalnum() for char in chunk_clean):
            continue
        
        chunk_hash = hashlib.sha256(chunk_clean.encode("utf-8")).hexdigest()
        if chunk_hash in seen_hashes:
            continue
        
        seen_hashes.add(chunk_hash)
        filtered.append(chunk_clean)
    return filtered

# ---------------------------------------------------------------------------
# Optional LLM Chunk Boundary Refinement Pass
# ---------------------------------------------------------------------------
async def refine_chunks_with_llm(chunks: list[str]) -> list[str]:
    """
    Optional LLM pass to adjust chunk boundaries to ensure no cut-off sentences.
    Refines chunks in batches to avoid token overhead.
    """
    if not chunks:
        return []
        
    base_url = settings.llm.base_url.rstrip("/")
    model = settings.llm.general_model
    url = f"{base_url}/api/generate"
    
    refined_chunks = []
    batch_size = 5
    
    for i in range(0, len(chunks), batch_size):
        batch = chunks[i:i+batch_size]
        combined_text = "\n---CHUNK_BOUNDARY---\n".join(batch)
        
        prompt = (
            "You are an expert document chunk parser. Below are text chunks from a document separated by '---CHUNK_BOUNDARY---'.\n"
            "Some sentences might be cut off or split across these boundaries.\n"
            "Please adjust the boundaries so that each chunk is a complete, self-contained semantic thought, and no sentences are cut off.\n"
            "Do not merge the chunks into a single chunk. Keep the same number of chunks.\n"
            "CRITICAL: Do not modify, rewrite, summarize, or omit any text. Do not add any conversational preamble or explanation.\n"
            "Output the refined chunks separated exactly by '---CHUNK_BOUNDARY---'.\n\n"
            f"{combined_text}"
        )
        
        try:
            auth = None
            if settings.llm.username and settings.llm.password:
                auth = (settings.llm.username, settings.llm.password)
                
            async with httpx.AsyncClient(timeout=45.0) as client:
                response = await client.post(url, json={
                    "model": model,
                    "prompt": prompt,
                    "stream": False
                }, auth=auth)
                
                if response.status_code == 200:
                    result = response.json().get("response", "").strip()
                    parts = [p.strip() for p in result.split("---CHUNK_BOUNDARY---") if p.strip()]
                    if len(parts) > 0:
                        refined_chunks.extend(parts)
                        continue
        except Exception as e:
            logger.warning(f"LLM chunk refinement failed for batch starting at {i}: {e}. Falling back to original chunks.")
            
        # Fallback to original batch
        refined_chunks.extend(batch)
        
    return refined_chunks

# ---------------------------------------------------------------------------
# Embedding via Ollama
# ---------------------------------------------------------------------------
async def get_embeddings(texts: list[str]) -> list[list[float]]:
    """
    Request embeddings from the configured Ollama embedding model.
    """
    base_url = settings.llm.base_url.rstrip("/")
    model = settings.llm.embedding_model
    url = f"{base_url}/api/embed"

    embeddings = []
    auth = None
    if settings.llm.username and settings.llm.password:
        auth = (settings.llm.username, settings.llm.password)

    async with httpx.AsyncClient(timeout=600.0) as client:
        for text in texts:
            try:
                response = await client.post(url, json={
                    "model": model,
                    "input": text
                }, auth=auth)
                if response.status_code == 200:
                    data = response.json()
                    emb_list = data.get("embeddings", [])
                    if emb_list:
                        embeddings.append(emb_list[0])
                    else:
                        logger.warning(f"Empty embedding returned for chunk (len={len(text)})")
                        embeddings.append([0.0] * EMBEDDING_DIM)
                else:
                    logger.error(f"Embedding request failed: {response.status_code} - {response.text[:200]}")
                    embeddings.append([0.0] * EMBEDDING_DIM)
            except Exception as e:
                logger.error(f"Embedding request exception: {e}")
                embeddings.append([0.0] * EMBEDDING_DIM)

    return embeddings

# ---------------------------------------------------------------------------
# Qdrant Operations
# ---------------------------------------------------------------------------
def get_qdrant_client() -> QdrantClient:
    """Return a local file-backed Qdrant client."""
    os.makedirs(QDRANT_STORAGE_DIR, exist_ok=True)
    return QdrantClient(path=QDRANT_STORAGE_DIR)


def ensure_qdrant_collection(client: QdrantClient):
    """Create the collection if it does not exist."""
    collections = [c.name for c in client.get_collections().collections]
    if QDRANT_COLLECTION not in collections:
        client.create_collection(
            collection_name=QDRANT_COLLECTION,
            vectors_config=VectorParams(size=EMBEDDING_DIM, distance=Distance.COSINE)
        )
        logger.info(f"Created Qdrant collection '{QDRANT_COLLECTION}'")


def delete_document_vectors(client: QdrantClient, document_id: int):
    """Remove all vectors belonging to a specific document."""
    from qdrant_client.models import Filter, FieldCondition, MatchValue
    client.delete(
        collection_name=QDRANT_COLLECTION,
        points_selector=Filter(
            must=[FieldCondition(key="document_id", match=MatchValue(value=document_id))]
        )
    )


async def index_document_vectors(document_id: int, chunks: list[str]):
    """Generate embeddings and upsert into Qdrant."""
    if not chunks:
        logger.warning(f"No chunks to index for document {document_id}")
        return

    embeddings = await get_embeddings(chunks)

    client = get_qdrant_client()
    ensure_qdrant_collection(client)

    # Remove old vectors for this document (re-index safe)
    delete_document_vectors(client, document_id)

    points = []
    base_id = document_id * 100_000
    for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
        points.append(
            PointStruct(
                id=base_id + i,
                vector=embedding,
                payload={
                    "document_id": document_id,
                    "chunk_index": i,
                    "chunk_text": chunk[:500],  # store truncated text for display
                }
            )
        )

    client.upsert(collection_name=QDRANT_COLLECTION, points=points)
    logger.info(f"Indexed {len(points)} vectors for document {document_id} into Qdrant")

# ---------------------------------------------------------------------------
# Whoosh Operations
# ---------------------------------------------------------------------------
def get_whoosh_schema() -> Schema:
    return Schema(
        document_id=NUMERIC(stored=True, unique=False),
        chunk_index=NUMERIC(stored=True),
        content=TEXT(stored=True)
    )


def get_or_create_whoosh_index() -> whoosh_index.Index:
    """Return the Whoosh index, creating it if needed."""
    os.makedirs(WHOOSH_INDEX_DIR, exist_ok=True)
    if whoosh_index.exists_in(WHOOSH_INDEX_DIR):
        return whoosh_index.open_dir(WHOOSH_INDEX_DIR)
    return whoosh_index.create_in(WHOOSH_INDEX_DIR, get_whoosh_schema())


def delete_document_from_whoosh(ix: whoosh_index.Index, document_id: int):
    """Remove all indexed chunks for a document from Whoosh."""
    writer = ix.writer()
    with ix.searcher() as searcher:
        from whoosh.query import NumericRange
        results = searcher.search(NumericRange("document_id", document_id, document_id), limit=None)
        for hit in results:
            writer.delete_by_term("document_id", str(document_id))
            break
    writer.commit()


def index_document_whoosh(document_id: int, chunks: list[str]):
    """Add document chunks to the Whoosh full-text index."""
    if not chunks:
        return

    ix = get_or_create_whoosh_index()
    delete_document_from_whoosh(ix, document_id)

    writer = ix.writer()
    for i, chunk in enumerate(chunks):
        writer.add_document(
            document_id=document_id,
            chunk_index=i,
            content=chunk
        )
    writer.commit()
    logger.info(f"Indexed {len(chunks)} chunks for document {document_id} into Whoosh")

# ---------------------------------------------------------------------------
# Main Orchestrator (used by Cron/Worker)
# ---------------------------------------------------------------------------
async def index_document(document_id: int, file_content: bytes, filename: str, db: Session):
    """
    Full indexing pipeline:
      1. Extract and chunk based on file type.
      2. Validate and clean chunks.
      3. Refine boundaries with LLM if enabled.
      4. Generate embeddings and upsert into Qdrant.
      5. Index chunks into Whoosh for full-text search.
    """
    logger.info(f"Starting indexing pipeline for document {document_id} ({filename})")

    # 1. Type-specific chunking
    raw_chunks = chunk_document_by_type(file_content, filename)
    logger.info(f"Extracted {len(raw_chunks)} raw chunks from {filename}")

    # 2. Validation
    valid_chunks = validate_and_filter_chunks(raw_chunks)
    logger.info(f"Retained {len(valid_chunks)} valid chunks after filtering")

    if not valid_chunks:
        logger.warning(f"No valid chunks to index for document {document_id}. Skipping.")
        return

    # 3. Optional LLM Refinement
    from app.db.models import SystemConfiguration
    refinement_config = db.query(SystemConfiguration).filter(
        SystemConfiguration.key == "enable_llm_chunk_refinement"
    ).first()
    
    enable_refinement = refinement_config.value.lower() == "true" if refinement_config else False
    
    final_chunks = valid_chunks
    if enable_refinement:
        logger.info(f"Running LLM chunk boundary refinement pass for document {document_id}...")
        final_chunks = await refine_chunks_with_llm(valid_chunks)
        logger.info(f"Refined to {len(final_chunks)} chunks using LLM pass")

    # 4. Vector index (Qdrant)
    await index_document_vectors(document_id, final_chunks)

    # 5. Full-text index (Whoosh)
    index_document_whoosh(document_id, final_chunks)

    logger.info(f"Indexing complete for document {document_id}")


def remove_document_index(document_id: int):
    """Remove a document from both Qdrant and Whoosh indices."""
    try:
        client = get_qdrant_client()
        delete_document_vectors(client, document_id)
        logger.info(f"Removed document {document_id} vectors from Qdrant")
    except Exception as e:
        logger.error(f"Failed to remove document {document_id} from Qdrant: {e}")

    try:
        ix = get_or_create_whoosh_index()
        delete_document_from_whoosh(ix, document_id)
        logger.info(f"Removed document {document_id} from Whoosh index")
    except Exception as e:
        logger.error(f"Failed to remove document {document_id} from Whoosh: {e}")
