from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import decode_token
from app.db.models import User, RevokedToken

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    """Dependency to retrieve and validate the current authenticated user."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    payload = decode_token(token)
    if payload is None:
        raise credentials_exception
        
    # Check token type
    if payload.get("type") != "access":
        raise credentials_exception
        
    # Check if token has been blacklisted
    jti = payload.get("jti")
    if jti:
        revoked = db.query(RevokedToken).filter(RevokedToken.jti == jti).first()
        if revoked:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has been revoked",
            )
            
    user_id = payload.get("sub")
    if user_id is None:
        raise credentials_exception
        
    # Fetch active user
    user = db.query(User).filter(User.id == int(user_id)).first()
    if user is None or not user.is_active:
        raise credentials_exception
        
    return user

def get_current_super_admin(current_user: User = Depends(get_current_user)) -> User:
    """Dependency to verify the authenticated user holds the Super Admin role."""
    if current_user.role != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Operation restricted to Super Admin accounts only",
        )
    return current_user

def get_current_admin(current_user: User = Depends(get_current_user)) -> User:
    """Dependency to verify the user holds an administrative role (Super Admin, System Admin, or Org Admin)."""
    if current_user.role not in ["SUPER_ADMIN", "SYSTEM_ADMIN", "ORG_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Operation restricted to administrative accounts only",
        )
    return current_user
