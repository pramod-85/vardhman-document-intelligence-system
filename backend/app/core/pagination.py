from sqlalchemy.orm import Query
from sqlalchemy import desc

def paginate_query(query: Query, model_class, page: int | None = None, page_size: int = 10):
    """
    Common database query pagination and sorting helper.
    Always sorts by 'id' descending (newest first).
    If page is None, returns all items sorted.
    If page is specified, returns a paginated dictionary structure.
    """
    # Default sort by id descending (if ID column exists)
    if hasattr(model_class, "id"):
        query = query.order_by(desc(model_class.id))
        
    total_count = query.count()
    
    if page is None:
        return query.all(), total_count
        
    offset = (page - 1) * page_size
    items = query.offset(offset).limit(page_size).all()
    
    return {
        "items": items,
        "total_count": total_count,
        "page": page,
        "page_size": page_size,
        "total_pages": (total_count + page_size - 1) // page_size if total_count > 0 else 1
    }, total_count
