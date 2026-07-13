import sys
import os

# Add current directory to path
sys.path.append(os.path.dirname(__file__))

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.db.models import User
from app.core.security import get_password_hash
from app.core.config import settings

def main():
    new_password = "SuperAdminReset2026!"
    
    # Configure database
    db_url = settings.database.db_url
    if db_url.startswith("sqlite:///./"):
        # Make the database path absolute relative to this folder
        db_path = os.path.join(os.path.dirname(__file__), db_url.replace("sqlite:///./", ""))
        db_url = f"sqlite:///{db_path}"
        
    print(f"Connecting to database: {db_url}")
    engine = create_engine(db_url)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()
    
    try:
        user = db.query(User).filter(User.role == "SUPER_ADMIN").first()
        if not user:
            print(f"Error: No SUPER_ADMIN user found in database.")
            return
            
        user.password_hash = get_password_hash(new_password)
        db.commit()
        print(f"Success: Password for {user.email} reset to: {new_password}")
    except Exception as e:
        print(f"Error resetting password: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    main()
