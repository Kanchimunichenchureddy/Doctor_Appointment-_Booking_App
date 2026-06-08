"""
WHY this file:
- Adds the admin login endpoint that was missing from admin.py
- Admin login works differently from patient/doctor:
  1. No role restriction on the login endpoint itself
  2. Verifies user exists and has admin role after authentication
  3. Returns JWT token with admin role
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from models import User, UserRole
from schemas import Token, UserLogin, UserResponse
from auth import verify_password, create_access_token, get_admin

router = APIRouter(prefix="/api/admin", tags=["Admin Auth"])


@router.post("/login", response_model=Token)
def login_admin(credentials: UserLogin, db: Session = Depends(get_db)):
    """
    WHY: Admin-specific login endpoint
    - Same as other logins but checks for admin role
    - Prevents non-admin users from accessing admin portal
    """
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    if user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This is the admin login. Use the appropriate login endpoint."
        )

    token_data = {
        "sub": user.email,
        "user_id": user.id,
        "role": user.role.value
    }
    access_token = create_access_token(data=token_data)

    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/profile", response_model=UserResponse)
def get_admin_profile(current_user: User = Depends(get_admin)):
    """
    WHY: Admin needs to see their own profile after login
    - Returns real user data from database instead of hardcoded info
    - Matches the pattern used by patient/doctor profiles
    """
    return current_user
