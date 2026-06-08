"""
WHY schemas exist:
- Models define DATABASE structure (tables, columns)
- Schemas define API structure (what data the frontend sends/receives)
- They VALIDATE incoming data automatically - if user sends bad data,
  FastAPI returns a clear error instead of crashing.
- Think of schemas as "contracts" between frontend and backend.

HOW they work:
- Pydantic automatically checks: are required fields present? Are types correct?
- Example: If email field expects a string and gets an integer, Pydantic rejects it.
"""

from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
from enum import Enum


# ============ ENUMS ============

class UserRoleEnum(str, Enum):
    PATIENT = "patient"
    DOCTOR = "doctor"
    ADMIN = "admin"


class AppointmentStatusEnum(str, Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"
    COMPLETED = "completed"


# ============ AUTH SCHEMAS ============

class UserRegister(BaseModel):
    """
    WHAT gets validated when patient registers:
    - email must be a valid email format
    - full_name must be provided
    - password must be provided (we hash it before storing!)
    """
    email: EmailStr
    full_name: str
    password: str
    phone: Optional[str] = None


class UserLogin(BaseModel):
    """Login only needs email + password"""
    email: EmailStr
    password: str


class Token(BaseModel):
    """
    WHY a token?
    - After login, server gives the client a JWT token.
    - Client includes this token in every request header.
    - Server verifies the token to know WHO is making the request.
    - This is stateless - server doesn't need to remember who's logged in.
    """
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    """
    WHY response schemas?
    - exactly Controls what data is sent back to the client.
    - Notice: password_hash is NEVER included! Security!
    - We never send internal IDs unless necessary.
    """
    id: int
    email: str
    full_name: str
    phone: Optional[str] = None
    role: UserRoleEnum
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True  # Allows converting SQLAlchemy model to Pydantic


# ============ DOCTOR SCHEMAS ============

class DoctorCreate(BaseModel):
    """Admin creates a doctor profile linked to an existing user"""
    user_id: int
    specialization: str
    bio: Optional[str] = None
    qualification: Optional[str] = None
    experience_years: int = 0
    consultation_fee: int = 500
    available_from: str = "09:00"
    available_to: str = "17:00"


class DoctorUpdate(BaseModel):
    """Admin can update doctor details"""
    specialization: Optional[str] = None
    bio: Optional[str] = None
    qualification: Optional[str] = None
    experience_years: Optional[int] = None
    consultation_fee: Optional[int] = None
    available_from: Optional[str] = None
    available_to: Optional[str] = None
    is_available: Optional[bool] = None


class DoctorResponse(BaseModel):
    """Complete doctor info including user data"""
    id: int
    user_id: int
    specialization: str
    bio: Optional[str] = None
    qualification: Optional[str] = None
    experience_years: int
    consultation_fee: int
    available_from: str
    available_to: str
    is_available: bool
    # Include user info so frontend can display name, email, phone
    user: Optional[UserResponse] = None

    class Config:
        from_attributes = True


# ============ APPOINTMENT SCHEMAS ============

class AppointmentCreate(BaseModel):
    """
    Patient creates an appointment:
    - doctor_id: which doctor to book
    - appointment_date: when to meet
    - reason: why the visit (optional but helpful for doctor)
    """
    doctor_id: int
    appointment_date: datetime
    reason: Optional[str] = None


class AppointmentUpdate(BaseModel):
    """
    Status can be updated by:
    - Doctor: confirm, cancel, or mark completed
    - Patient: cancel their own appointment
    """
    status: Optional[AppointmentStatusEnum] = None
    notes: Optional[str] = None


class AppointmentResponse(BaseModel):
    """
    Full appointment details sent back to client.
    Includes nested doctor and patient info so frontend doesn't need
    to make extra API calls to get names.
    """
    id: int
    patient_id: int
    doctor_id: int
    appointment_date: datetime
    reason: Optional[str] = None
    status: AppointmentStatusEnum
    notes: Optional[str] = None
    created_at: datetime
    # Nested objects - frontend can directly access appointment.doctor.user.full_name
    patient: Optional[UserResponse] = None
    doctor: Optional[DoctorResponse] = None

    class Config:
        from_attributes = True


# ============ ADMIN SCHEMAS ============

class AdminUserCreate(BaseModel):
    """Admin can create any user with any role"""
    email: EmailStr
    full_name: str
    password: str
    phone: Optional[str] = None
    role: UserRoleEnum = UserRoleEnum.PATIENT


class AdminUserUpdate(BaseModel):
    """Admin can update any user's details"""
    full_name: Optional[str] = None
    phone: Optional[str] = None
    role: Optional[UserRoleEnum] = None
    is_active: Optional[bool] = None


# ============ DASHBOARD SCHEMAS ============

class AdminDashboard(BaseModel):
    """Summary stats for admin dashboard"""
    total_patients: int
    total_doctors: int
    total_appointments: int
    pending_appointments: int
    today_appointments: int
