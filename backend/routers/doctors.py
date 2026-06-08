"""
WHY this router exists:
- Handles the DOCTOR's view of the application
- Doctors primarily need to:
  1. See their profile
  2. View appointments assigned to them
  3. Confirm/reject/complete appointments
  4. Add notes to appointments

FLOW:
1. Doctor logs in (via admin-created account) -> gets token
2. Doctor views their appointments -> sees pending requests
3. Doctor confirms/rejects -> patient sees status update
4. Doctor completes appointment -> adds notes if needed
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from models import User, Doctor, Appointment, UserRole, AppointmentStatus
from schemas import (
    Token, UserLogin, UserResponse, DoctorResponse,
    AppointmentResponse, AppointmentUpdate
)
from auth import (
    verify_password, create_access_token,
    get_current_user, get_doctor_user
)

router = APIRouter(prefix="/api/doctor", tags=["Doctor"])


# ============ DOCTOR LOGIN ============

@router.post("/login", response_model=Token)
def login_doctor(credentials: UserLogin, db: Session = Depends(get_db)):
    """
    WHY separate login for each role?
    - Prevents a patient from accidentally logging into doctor portal
    - Each role has different dashboard/features
    - Cleaner UX - each portal has its own login page
    """
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    if user.role != UserRole.DOCTOR:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This is the doctor login. Use the appropriate login endpoint."
        )

    token_data = {
        "sub": user.email,
        "user_id": user.id,
        "role": user.role.value
    }
    access_token = create_access_token(data=token_data)

    return {"access_token": access_token, "token_type": "bearer"}


# ============ DOCTOR PROFILE ============

@router.get("/profile", response_model=DoctorResponse)
def get_doctor_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_doctor_user)
):
    """
    WHY: Doctor needs to see their own profile with specialization, fees, etc.
    - Joins User data (name, email) with Doctor data (specialization, fees)
    """
    doctor_profile = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor profile not found. Contact admin."
        )
    return doctor_profile


# ============ VIEW APPOINTMENTS ============

@router.get("/appointments", response_model=list[AppointmentResponse])
def view_doctor_appointments(
    status_filter: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_doctor_user)
):
    """
    WHY: Doctor needs to see all their appointments
    
    OPTIONAL FILTER:
    - ?status=pending -> only pending appointments
    - ?status=confirmed -> only confirmed ones
    - No filter -> all appointments
    
    INCLUDES:
    - Patient info (name, phone, email) so doctor knows who they're meeting
    """
    doctor_profile = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor profile not found"
        )

    query = db.query(Appointment).filter(
        Appointment.doctor_id == doctor_profile.id
    )

    # Apply status filter if provided
    if status_filter:
        try:
            status_enum = AppointmentStatus(status_filter)
            query = query.filter(Appointment.status == status_enum)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status filter: {status_filter}"
            )

    appointments = query.order_by(Appointment.appointment_date.desc()).all()
    return appointments


@router.get("/appointments/{appointment_id}", response_model=AppointmentResponse)
def view_single_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_doctor_user)
):
    """
    WHY: Doctor may want to see details of a specific appointment
    """
    doctor_profile = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor profile not found"
        )

    appointment = db.query(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.doctor_id == doctor_profile.id
    ).first()

    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Appointment not found"
        )

    return appointment


# ============ UPDATE APPOINTMENT ============

@router.put("/appointments/{appointment_id}", response_model=AppointmentResponse)
def update_appointment(
    appointment_id: int,
    update_data: AppointmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_doctor_user)
):
    """
    WHY: Doctor needs to manage their appointments
    
    WHAT CAN THE DOCTOR DO?
    - CONFIRM a pending appointment (patient gets notified)
    - COMPLETE an appointment (marks it as done)
    - CANCEL an appointment (with reason)
    - ADD notes (observations, prescriptions, etc.)
    
    RULES:
    - Can only update own appointments
    - Can't confirm already completed/cancelled ones
    """
    doctor_profile = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor profile not found"
        )

    appointment = db.query(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.doctor_id == doctor_profile.id
    ).first()

    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Appointment not found"
        )

    # Validate status transitions
    if update_data.status:
        current_status = appointment.status
        valid_transitions = {
            AppointmentStatus.PENDING: [AppointmentStatus.CONFIRMED, AppointmentStatus.CANCELLED],
            AppointmentStatus.CONFIRMED: [AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED],
            AppointmentStatus.CANCELLED: [],
            AppointmentStatus.COMPLETED: []
        }
        if update_data.status not in valid_transitions.get(current_status, []):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot change status from {current_status.value} to {update_data.status.value}"
            )
        appointment.status = update_data.status

    if update_data.notes is not None:
        appointment.notes = update_data.notes

    db.commit()
    db.refresh(appointment)

    return appointment
