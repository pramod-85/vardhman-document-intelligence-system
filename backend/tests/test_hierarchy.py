import sys
import os

# Add backend directory to python path
sys.path.insert(0, os.path.realpath(os.path.join(os.path.dirname(__file__), '..')))

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.core.database import Base
from app.db.models import User
from app.db.hierarchy import check_hierarchy_cycle

# Configure in-memory SQLite database for test runs
engine = create_engine("sqlite:///:memory:")
SessionLocal = sessionmaker(bind=engine)

def test_cycle_detection():
    print("Running cycle detection tests...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    try:
        # Create users
        user_a = User(first_name="A", last_name="User", email="a@test.com", password_hash="hash", role="USER")
        user_b = User(first_name="B", last_name="User", email="b@test.com", password_hash="hash", role="USER")
        user_c = User(first_name="C", last_name="User", email="c@test.com", password_hash="hash", role="USER")
        
        db.add_all([user_a, user_b, user_c])
        db.commit()
        
        # Test 1: Self loop (A reports to A)
        assert check_hierarchy_cycle(db, user_a.id, user_a.id) == True
        print("  ✅ Test 1: Self-loop detected successfully.")
        
        # Test 2: Simple cycle (A -> B, B -> A)
        user_a.reporting_manager_id = user_b.id
        db.commit()
        assert check_hierarchy_cycle(db, user_b.id, user_a.id) == True
        print("  ✅ Test 2: Simple 2-user cycle detected successfully.")
        
        # Test 3: Multi-user cycle (A -> B -> C -> A)
        user_a.reporting_manager_id = user_b.id
        user_b.reporting_manager_id = user_c.id
        db.commit()
        assert check_hierarchy_cycle(db, user_c.id, user_a.id) == True
        print("  ✅ Test 3: Multi-user cycle (3 users) detected successfully.")
        
        # Test 4: Valid reporting chain (A -> B -> C -> None)
        user_a.reporting_manager_id = user_b.id
        user_b.reporting_manager_id = user_c.id
        user_c.reporting_manager_id = None
        db.commit()
        assert check_hierarchy_cycle(db, user_a.id, user_b.id) == False
        assert check_hierarchy_cycle(db, user_b.id, user_c.id) == False
        print("  ✅ Test 4: Valid reporting hierarchy allowed successfully.")
        
        # Test 5: Depth limit violation (exceeds 10 levels)
        users = []
        for i in range(12):
            u = User(first_name=f"U{i}", last_name="User", email=f"u{i}@test.com", password_hash="hash", role="USER")
            db.add(u)
            db.flush()
            users.append(u)
            
        # Link users: U0 -> U1 -> U2 ... -> U11
        for i in range(11):
            users[i].reporting_manager_id = users[i+1].id
            
        db.commit()
        
        # Checking U0's path to U11 (length 11, exceeds limit of 10)
        assert check_hierarchy_cycle(db, users[0].id, users[1].id) == True
        print("  ✅ Test 5: Hierarchy depth limit violation (depth > 10) detected successfully.")
        
        print("\nAll hierarchy tests passed successfully!")
        
    finally:
        db.close()

if __name__ == "__main__":
    test_cycle_detection()
