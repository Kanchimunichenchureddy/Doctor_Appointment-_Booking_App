"""
WHY this file exists:
- Handles all AUTHENTICATION logic (verifying who the user is)
- Uses JWT (JSON Web Tokens) - the industry standard for API auth

HOW JWT Works (simplified):
1. User logs in with email + password
2. Server verifies credentials are correct
3. Server creates a JWT token containing user info (id, role, email)
4. Server signs it with a SECRET_KEY (only server knows this)
5. Client stores the token and sends it with every request
6. Server verifies the signature to ensure token wasn't tampered with

WHY JWT over sessions?
- Stateless: Server doesn't need to store session data
- Scalable: Works across multiple servers
- Mobile-friendly: Easy to use with React frontend
"""

from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from database import get_db
from models import User
import os

# Password hashing - we use bcrypt which is the industry standard
# WHY hashing? Even if database is hacked, passwords are safe
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT configuration
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-this")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))

# HTTPBearer extracts the token from Authorization header
# Frontend sends: Authorization: Bearer <token>
security = HTTPBearer()


# ============ PASSWORD UTILITIES ============

def hash_password(password: str) -> str:
    """
    WHY hashing?
    - Converts "mypassword123" -> "$2b$12$LJ3m..." (unreadable hash)
    - This is ONE-WAY - you CANNOT reverse it to get original password
    - Even if someone steals the database, they can't get actual passwords
    """
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    When user logs in:
    1. Take their input password
    2. Hash it the same way
    3. Compare with stored hash
    4. If match -> correct password
    """
    return pwd_context.verify(plain_password, hashed_password)


# ============ TOKEN UTILITIES ============

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    WHY create a token?
    - After successful login, we give the user a "digital ID card" (token)
    - This token contains: user_id, role, expiration time
    - Signed with SECRET_KEY so it can't be faked
    
    WHAT goes in the token?
    - sub: user's email (subject)
    - user_id: for quick lookup
    - role: so we know if they're patient/doctor/admin
    - exp: when this token expires (for security)
    """
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def verify_token(token: str) -> dict:
    """
    WHY verify?
    - Every time user makes a request, we check if their token is valid
    - Checks: Is it signed correctly? Has it expired? Is the data intact?
    - Returns the decoded data if valid, raises error if not
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


# ============ CURRENT USER DEPENDENCIES ============
# These are used as FastAPI dependencies to get the logged-in user

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    """
    WHY this function?
    - Any endpoint that requires authentication uses this as a dependency
    - FastAPI automatically: 1) Extracts token from header
                           2) Verifies it
                           3) Finds the user in database
                           4) Returns the User object
    
    USAGE in endpoints:
        @router.get("/profile")
        def get_profile(current_user: User = Depends(get_current_user)):
            return current_user  # Already verified!
    """
    token = credentials.credentials
    payload = verify_token(token)
    email = payload.get("sub")
    if email is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials"
        )
    user = db.query(User).filter(User.email == email).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated"
        )
    return user


def require_role(allowed_roles: list):
    """
    WHY this factory function?
    - Different endpoints need different roles:
      - /admin/doctors -> only admins
      - /patient/book -> only patients
      - /doctor/appointments -> only doctors
    - This creates a reusable "role checker" for any set of allowed roles
    
    USAGE:
        @router.get("/admin-only")
        def admin_page(user = Depends(require_role(["admin"]))):
            ...
    """
    def role_checker(current_user: User = Depends(get_current_user)):
        if current_user.role.value not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required role: {', '.join(allowed_roles)}"
            )
        return current_user
    return role_checker


# Pre-defined role dependencies for common use cases
get_patient = require_role(["patient"])
get_doctor_user = require_role(["doctor"])
get_admin = require_role(["admin"])
get_admin_or_doctor = require_role(["admin", "doctor"])
