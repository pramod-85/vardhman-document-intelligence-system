import logging
from sqlalchemy.orm import Session
from whoosh.qparser import QueryParser
from whoosh.query import Or, And, NumericRange, Term
from app.services.indexing import get_qdrant_client, get_or_create_whoosh_index, QDRANT_COLLECTION, get_embeddings

logger = logging.getLogger(__name__)

async def retrieve_hybrid_context(
    query: str,
    allowed_doc_ids: list[int],
    k: int = 5
) -> list[dict]:
    """
    Hybrid Search Retrieval:
    1. Query Qdrant (vector index) with allowed_doc_ids filter.
    2. Query Whoosh (keyword text index) with allowed_doc_ids filter.
    3. Merge using Reciprocal Rank Fusion (RRF).
    4. Fetch full chunk content from Whoosh (resolving Qdrant's payload truncation).
    5. Return top k context chunks with document citations.
    """
    if not allowed_doc_ids:
        logger.info("Hybrid RAG: No allowed document IDs in access scope.")
        return []

    # 1. Fetch query vector embeddings
    query_vector = None
    try:
        embeddings = await get_embeddings([query])
        if embeddings:
            query_vector = embeddings[0]
    except Exception as e:
        logger.error(f"Hybrid RAG: failed to generate query embeddings: {e}")

    # Initialize results containers
    qdrant_results = []
    whoosh_results = []

    # 2. Qdrant Similarity Search
    if query_vector:
        try:
            client = get_qdrant_client()
            from qdrant_client.models import Filter, FieldCondition, MatchAny
            qdrant_filter = Filter(
                must=[FieldCondition(key="document_id", match=MatchAny(any=allowed_doc_ids))]
            )
            
            try:
                # Try modern query_points API (v1.10.0+)
                qdrant_hits = client.query_points(
                    collection_name=QDRANT_COLLECTION,
                    query=query_vector,
                    query_filter=qdrant_filter,
                    limit=20
                ).points
            except AttributeError:
                # Fallback to legacy search API
                qdrant_hits = client.search(
                    collection_name=QDRANT_COLLECTION,
                    query_vector=query_vector,
                    query_filter=qdrant_filter,
                    limit=20
                )
            
            for hit in qdrant_hits:
                qdrant_results.append({
                    "document_id": int(hit.payload["document_id"]),
                    "chunk_index": int(hit.payload["chunk_index"]),
                    "content_preview": hit.payload.get("chunk_text", ""),
                    "score": hit.score
                })
        except Exception as e:
            logger.error(f"Hybrid RAG: Qdrant vector search failed: {e}")

    # 3. Whoosh Keyword Search
    try:
        ix = get_or_create_whoosh_index()
        with ix.searcher() as searcher:
            # Filter by allowed document IDs in Whoosh
            doc_filter = Or([NumericRange("document_id", doc_id, doc_id) for doc_id in allowed_doc_ids])
            
            parser = QueryParser("content", ix.schema)
            # Parse query (escape special characters to prevent Whoosh syntax crash)
            safe_query_str = "".join([c if c.isalnum() or c.isspace() else " " for c in query]).strip()
            if safe_query_str:
                q = parser.parse(safe_query_str)
                whoosh_hits = searcher.search(q, filter=doc_filter, limit=20)
                for hit in whoosh_hits:
                    whoosh_results.append({
                        "document_id": int(hit["document_id"]),
                        "chunk_index": int(hit["chunk_index"]),
                        "content": hit["content"],
                        "score": hit.score
                    })
    except Exception as e:
        logger.error(f"Hybrid RAG: Whoosh text search failed: {e}")

    # 4. Merge results using Reciprocal Rank Fusion (RRF)
    # RRF_Score(d) = sum( 1.0 / (60.0 + rank) )
    rrf_scores = {}
    chunk_contents = {}

    # Rank Qdrant
    for rank, hit in enumerate(qdrant_results, start=1):
        key = (hit["document_id"], hit["chunk_index"])
        rrf_scores[key] = rrf_scores.get(key, 0.0) + 1.0 / (60.0 + rank)
        chunk_contents[key] = hit["content_preview"]

    # Rank Whoosh
    for rank, hit in enumerate(whoosh_results, start=1):
        key = (hit["document_id"], hit["chunk_index"])
        rrf_scores[key] = rrf_scores.get(key, 0.0) + 1.0 / (60.0 + rank)
        chunk_contents[key] = hit["content"]

    # 5. Resolve full chunk contents for any Qdrant-only hits (since vector payload is truncated to 500 chars)
    keys_needing_full_content = [k for k, text in chunk_contents.items() if len(text) <= 500]
    if keys_needing_full_content:
        try:
            ix = get_or_create_whoosh_index()
            with ix.searcher() as searcher:
                for key in keys_needing_full_content:
                    doc_id, chunk_idx = key
                    q = And([
                        NumericRange("document_id", doc_id, doc_id),
                        NumericRange("chunk_index", chunk_idx, chunk_idx)
                    ])
                    hits = searcher.search(q, limit=1)
                    if hits:
                        chunk_contents[key] = hits[0]["content"]
        except Exception as e:
            logger.error(f"Hybrid RAG: failed to resolve full chunk content from Whoosh: {e}")

    # Sort candidates by RRF score descending
    sorted_keys = sorted(rrf_scores.keys(), key=lambda k: rrf_scores[k], reverse=True)

    # 6. Build final ranked context list
    final_context = []
    for key in sorted_keys[:k]:
        doc_id, chunk_idx = key
        final_context.append({
            "document_id": doc_id,
            "chunk_index": chunk_idx,
            "content": chunk_contents[key],
            "rrf_score": rrf_scores[key]
        })

    return final_context
