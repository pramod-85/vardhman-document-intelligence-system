import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.db.models import User, RevokedToken, AuditLog
from app.api.dependencies import get_current_user, oauth2_scheme

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class TokenRefreshRequest(BaseModel):
    refresh_token: str

class PasswordUpdateRequest(BaseModel):
    current_password: str
    new_password: str

class ProfileUpdateRequest(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    password: str | None = None
    current_password: str | None = None


@router.post("/login", response_model=TokenResponse)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate credentials and return short-lived access and long-lived refresh tokens."""
    user = db.query(User).filter(User.email == request.email).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
        
    if not verify_password(request.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
        
    # Generate unique identifiers for JWT tracking
    jti_access = str(uuid.uuid4())
    jti_refresh = str(uuid.uuid4())
    
    access_token = create_access_token(data={"sub": str(user.id), "role": user.role, "jti": jti_access})
    refresh_token = create_refresh_token(data={"sub": str(user.id), "role": user.role, "jti": jti_refresh})
    
    # Audit trail logging
    audit = AuditLog(
        table_name="user",
        table_row_id=user.id,
        action="UPDATE",
        user_id=user.id,
        description=f"User logged in successfully from IP or local console. Access token jti: {jti_access}"
    )
    db.add(audit)
    db.commit()
    
    return TokenResponse(access_token=access_token, refresh_token=refresh_token)


@router.post("/refresh", response_model=TokenResponse)
def refresh(request: TokenRefreshRequest, db: Session = Depends(get_db)):
    """Perform JWT token rotation, invalidating the old refresh token and returning new pairs."""
    payload = decode_token(request.refresh_token)
    if payload is None or payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
        )
        
    old_jti = payload.get("jti")
    if old_jti:
        # Check if the refresh token is already blacklisted
        revoked = db.query(RevokedToken).filter(RevokedToken.jti == old_jti).first()
        if revoked:
            raise HTTPException(
                status_code=status.HTTP_410_GONE,
                detail="Refresh token is expired or revoked",
            )
            
        # Revoke the old refresh token
        exp = payload.get("exp")
        exp_datetime = datetime.fromtimestamp(exp, tz=timezone.utc) if exp else datetime.now(timezone.utc)
        revoked_token = RevokedToken(jti=old_jti, expires_at=exp_datetime)
        db.add(revoked_token)
        
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token payload",
        )
        
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is inactive or not found",
        )
        
    # Issue new token pair
    jti_access = str(uuid.uuid4())
    jti_refresh = str(uuid.uuid4())
    
    access_token = create_access_token(data={"sub": str(user.id), "role": user.role, "jti": jti_access})
    refresh_token = create_refresh_token(data={"sub": str(user.id), "role": user.role, "jti": jti_refresh})
    
    db.commit()
    return TokenResponse(access_token=access_token, refresh_token=refresh_token)


@router.post("/logout")
def logout(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    """Log out the current user, blacklisting the active access token immediately."""
    payload = decode_token(token)
    if payload:
        jti = payload.get("jti")
        if jti:
            exp = payload.get("exp")
            exp_datetime = datetime.fromtimestamp(exp, tz=timezone.utc) if exp else datetime.now(timezone.utc)
            
            # Check if already blacklisted
            exists = db.query(RevokedToken).filter(RevokedToken.jti == jti).first()
            if not exists:
                revoked_token = RevokedToken(jti=jti, expires_at=exp_datetime)
                db.add(revoked_token)
                
            # Log audit trail
            user_id = payload.get("sub")
            if user_id:
                audit = AuditLog(
                    table_name="user",
                    table_row_id=int(user_id),
                    action="UPDATE",
                    user_id=int(user_id),
                    description=f"User logged out successfully. Access token jti {jti} revoked."
                )
                db.add(audit)
                
            db.commit()
            
    return {"detail": "Logged out successfully"}


@router.put("/password-update")
def password_update(
    request: PasswordUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Change the password for the currently logged-in user."""
    if not verify_password(request.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect current password",
        )
        
    current_user.password_hash = get_password_hash(request.new_password)
    
    # Audit log
    audit = AuditLog(
        table_name="user",
        table_row_id=current_user.id,
        action="UPDATE",
        user_id=current_user.id,
        description="User updated their own account password."
    )
    db.add(audit)
    db.commit()
    
    return {"detail": "Password updated successfully"}


@router.put("/profile-update")
def profile_update(
    request: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update the profile details of the currently logged-in user."""
    # If updating password, verify current password
    if request.password:
        if not request.current_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is required to set a new password."
            )
        if not verify_password(request.current_password, current_user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Incorrect current password."
            )
        current_user.password_hash = get_password_hash(request.password)

    if request.first_name:
        current_user.first_name = request.first_name
    if request.last_name:
        current_user.last_name = request.last_name
        
    audit = AuditLog(
        table_name="user",
        table_row_id=current_user.id,
        action="UPDATE",
        user_id=current_user.id,
        description="User updated their own profile settings (first name, last name, and/or password)."
    )
    db.add(audit)
    db.commit()
    db.refresh(current_user)
    
    return {
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
        "role": current_user.role,
        "email": current_user.email
    }


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    """Retrieve details of the currently authenticated user."""
    return {
        "id": current_user.id,
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
        "email": current_user.email,
        "role": current_user.role,
        "department_id": current_user.department_id,
        "designation_id": current_user.designation_id
    }
