from sqlalchemy.orm import Session
from app.db.models import User

def check_hierarchy_cycle(db: Session, user_id: int, proposed_manager_id: int | None) -> bool:
    """
    Check if assigning proposed_manager_id as the manager of user_id creates a circular hierarchy.
    Also checks if the reporting chain exceeds the soft limit of 10 levels.
    
    Returns:
        bool: True if a cycle or depth violation is detected, False if the assignment is valid.
    """
    if proposed_manager_id is None:
        return False
        
    if user_id == proposed_manager_id:
        return True
        
    current_manager_id = proposed_manager_id
    depth = 1
    
    while current_manager_id is not None:
        if depth > 10:
            return True  # Depth limit of 10 levels exceeded
            
        if current_manager_id == user_id:
            return True  # Cycle detected
            
        # Fetch the manager's manager
        manager = db.query(User).filter(User.id == current_manager_id).first()
        if not manager:
            break
            
        current_manager_id = manager.reporting_manager_id
        depth += 1
        
    return False
