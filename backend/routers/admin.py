"""
WHY this router exists:
- Admin has FULL CONTROL over the system
- Admin can:
  1. Manage doctors (CRUD - Create, Read, Update, Delete)
  2. Manage all users (view, activate/deactivate)
  3. View all appointments
  4. See dashboard statistics

DESIGN DECISION:
- Admins are the ONLY ones who can create doctor accounts
- This is intentional: in real clinics, not just anyone can register as a doctor
- Admin creates doctor -> doctor gets login credentials -> doctor logs in
"""

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from models import User, Doctor, Appointment, UserRole, AppointmentStatus
from schemas import (
    UserResponse, AdminUserCreate, AdminUserUpdate,
    DoctorCreate, DoctorUpdate, DoctorResponse,
    AppointmentResponse, AdminDashboard
)
from auth import (
    hash_password, get_current_user, get_admin
)

router = APIRouter(prefix="/api/admin", tags=["Admin"])


# ============ ADMIN DASHBOARD ============

@router.get("/dashboard", response_model=AdminDashboard)
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin)
):
    """
    WHY: Admin needs an overview of the system at a glance
    - Total counts help understand system usage
    - Pending appointments flag things needing attention
    - Today's appointments show the day's workload
    """
    total_patients = db.query(func.count(User.id)).filter(User.role == UserRole.PATIENT).scalar()
    total_doctors = db.query(func.count(Doctor.id)).scalar()
    total_appointments = db.query(func.count(Appointment.id)).scalar()
    pending_appointments = db.query(func.count(Appointment.id)).filter(
        Appointment.status == AppointmentStatus.PENDING
    ).scalar()

    # Today's appointments
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = today_start.replace(hour=23, minute=59, second=59)
    today_appointments = db.query(func.count(Appointment.id)).filter(
        Appointment.appointment_date >= today_start,
        Appointment.appointment_date <= today_end
    ).scalar()

    return AdminDashboard(
        total_patients=total_patients,
        total_doctors=total_doctors,
        total_appointments=total_appointments,
        pending_appointments=pending_appointments,
        today_appointments=today_appointments
    )


# ============ MANAGE USERS ============

@router.get("/users", response_model=list[UserResponse])
def list_all_users(
    role_filter: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin)
):
    """
    WHY: Admin needs to see all registered users
    - Can filter by role: ?role=patient, ?role=doctor
    - Useful for managing the system
    """
    query = db.query(User)
    if role_filter:
        try:
            role_enum = UserRole(role_filter)
            query = query.filter(User.role == role_enum)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid role filter: {role_filter}"
            )
    return query.all()


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    user_data: AdminUserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin)
):
    """
    WHY: Admin can create any user type
    - Useful for creating doctor accounts or additional admin accounts
    """
    existing = db.query(User).filter(User.email == user_data.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    new_user = User(
        email=user_data.email,
        full_name=user_data.full_name,
        password_hash=hash_password(user_data.password),
        phone=user_data.phone,
        role=user_data.role
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    update_data: AdminUserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin)
):
    """
    WHY: Admin can modify any user's details
    - Change roles (promote/demote)
    - Activate/deactivate accounts
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    if update_data.full_name is not None:
        user.full_name = update_data.full_name
    if update_data.phone is not None:
        user.phone = update_data.phone
    if update_data.role is not None:
        user.role = update_data.role
    if update_data.is_active is not None:
        user.is_active = update_data.is_active

    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin)
):
    """
    WHY: Admin can remove users
    - Soft delete by deactivating instead of actually deleting
    - Deletion is risky because of foreign key constraints
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    # Prevent admin from deleting themselves
    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own account"
        )

    # Soft delete - deactivate instead of removing
    user.is_active = False
    db.commit()
    return None


# ============ MANAGE DOCTORS ============

@router.get("/doctors", response_model=list[DoctorResponse])
def list_all_doctors(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin)
):
    """
    WHY: Admin needs to see all doctors in the system
    """
    doctors = db.query(Doctor).all()
    return doctors


@router.post("/doctors", response_model=DoctorResponse, status_code=status.HTTP_201_CREATED)
def create_doctor(
    doctor_data: DoctorCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin)
):
    """
    WHY: Admin creates a doctor profile
    
    PROCESS:
    1. First, a User account must exist (with role=doctor)
    2. Then, admin creates a Doctor profile linked to that user
    3. This two-step process is because:
       - User table handles auth (email, password)
       - Doctor table handles medical info (specialization, fees)
    """
    # Verify user exists
    user = db.query(User).filter(User.id == doctor_data.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    # Check if doctor profile already exists for this user
    existing = db.query(Doctor).filter(Doctor.user_id == doctor_data.user_id).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Doctor profile already exists for this user"
        )

    # Update user role to doctor if not already
    user.role = UserRole.DOCTOR

    new_doctor = Doctor(
        user_id=doctor_data.user_id,
        specialization=doctor_data.specialization,
        bio=doctor_data.bio,
        qualification=doctor_data.qualification,
        experience_years=doctor_data.experience_years,
        consultation_fee=doctor_data.consultation_fee,
        available_from=doctor_data.available_from,
        available_to=doctor_data.available_to,
    )
    db.add(new_doctor)
    db.commit()
    db.refresh(new_doctor)
    return new_doctor


@router.put("/doctors/{doctor_id}", response_model=DoctorResponse)
def update_doctor(
    doctor_id: int,
    update_data: DoctorUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin)
):
    """
    WHY: Admin can update doctor details
    - Change availability, fees, specialization, etc.
    """
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor not found"
        )

    if update_data.specialization is not None:
        doctor.specialization = update_data.specialization
    if update_data.bio is not None:
        doctor.bio = update_data.bio
    if update_data.qualification is not None:
        doctor.qualification = update_data.qualification
    if update_data.experience_years is not None:
        doctor.experience_years = update_data.experience_years
    if update_data.consultation_fee is not None:
        doctor.consultation_fee = update_data.consultation_fee
    if update_data.available_from is not None:
        doctor.available_from = update_data.available_from
    if update_data.available_to is not None:
        doctor.available_to = update_data.available_to
    if update_data.is_available is not None:
        doctor.is_available = update_data.is_available

    db.commit()
    db.refresh(doctor)
    return doctor


@router.delete("/doctors/{doctor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_doctor(
    doctor_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin)
):
    """
    WHY: Admin can remove a doctor from the system
    - Marks doctor as unavailable instead of deleting
    - Preserves appointment history
    """
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor not found"
        )

    # Soft delete - mark as unavailable
    doctor.is_available = False
    db.commit()
    return None


# ============ MANAGE APPOINTMENTS ============

@router.get("/appointments", response_model=list[AppointmentResponse])
def list_all_appointments(
    status_filter: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin)
):
    """
    WHY: Admin can see all appointments across the system
    - Useful for monitoring and reporting
    """
    query = db.query(Appointment)
    if status_filter:
        try:
            status_enum = AppointmentStatus(status_filter)
            query = query.filter(Appointment.status == status_enum)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status filter: {status_filter}"
            )
    return query.order_by(Appointment.appointment_date.desc()).all()
