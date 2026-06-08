"""
WHY this router exists:
- Handles everything for PATIENT role users
- Patient registration and login are here (not in a separate auth router)
  because registration = creating a patient user

FLOW:
1. Patient registers -> account created with role="patient"
2. Patient logs in -> gets JWT token
3. Patient views doctors -> picks one to book
4. Patient books appointment -> goes to "pending" status
5. Patient views their appointments -> sees status updates
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from models import User, Doctor, Appointment, UserRole, AppointmentStatus
from schemas import (
    UserRegister, UserLogin, Token, UserResponse,
    DoctorResponse, AppointmentCreate, AppointmentResponse
)
from auth import (
    hash_password, verify_password, create_access_token,
    get_current_user, get_patient
)

router = APIRouter(prefix="/api/patient", tags=["Patient"])


# ============ AUTH ENDPOINTS ============

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register_patient(patient_data: UserRegister, db: Session = Depends(get_db)):
    """
    WHY this endpoint:
    - New patient creates an account
    - We check if email already exists (prevents duplicate accounts)
    - We hash the password before storing (NEVER store plain passwords!)
    
    WHAT happens:
    1. Check if email is taken
    2. Hash the password
    3. Create User with role=PATIENT
    4. Return user data (without password)
    """
    # Check if email already registered
    existing_user = db.query(User).filter(User.email == patient_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # Create new user with hashed password
    new_user = User(
        email=patient_data.email,
        full_name=patient_data.full_name,
        password_hash=hash_password(patient_data.password),
        phone=patient_data.phone,
        role=UserRole.PATIENT
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)  # Refresh to get the auto-generated ID

    return new_user


@router.post("/login", response_model=Token)
def login_patient(credentials: UserLogin, db: Session = Depends(get_db)):
    """
    WHY login endpoint:
    - Verifies credentials and returns a JWT token
    - Token is used for all subsequent authenticated requests
    
    WHAT happens:
    1. Find user by email
    2. Verify password against stored hash
    3. Create JWT token with user info
    4. Return token to client
    """
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    if user.role != UserRole.PATIENT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This is the patient login. Use the appropriate login endpoint."
        )

    # Create token with user identity
    token_data = {
        "sub": user.email,
        "user_id": user.id,
        "role": user.role.value
    }
    access_token = create_access_token(data=token_data)

    return {"access_token": access_token, "token_type": "bearer"}


# ============ PROFILE ENDPOINT ============

@router.get("/profile", response_model=UserResponse)
def get_patient_profile(current_user: User = Depends(get_patient)):
    """
    WHY: Patient can view their own profile
    - Depends(get_patient) ensures only patients can access this
    - current_user is automatically populated by FastAPI dependency injection
    """
    return current_user


# ============ VIEW DOCTORS ============

@router.get("/doctors", response_model=list[DoctorResponse])
def view_available_doctors(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_patient)
):
    """
    WHY: Patient needs to see all available doctors to book one
    - Only shows doctors where is_available=True
    - Includes doctor's user info (name, email) via relationship
    - Patient can browse by specialization
    
    DATA FLOW:
    1. Query Doctor table where is_available=True
    2. For each doctor, also fetch their User record (for name, email)
    3. Return as list of doctor objects
    """
    doctors = db.query(Doctor).filter(Doctor.is_available == True).all()
    return doctors


@router.get("/doctors/{doctor_id}", response_model=DoctorResponse)
def view_doctor_detail(
    doctor_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_patient)
):
    """
    WHY: Patient may want to see detailed info about a specific doctor
    before booking
    """
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor not found"
        )
    return doctor


# ============ BOOK APPOINTMENT ============

@router.post("/appointments", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
def book_appointment(
    appointment_data: AppointmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_patient)
):
    """
    WHY: Core feature - patient books an appointment with a doctor
    
    WHAT happens:
    1. Verify the doctor exists and is available
    2. Check for time conflicts (optional but good practice)
    3. Create appointment with status=PENDING
    4. Return appointment details
    
    WHY status starts as PENDING:
    - Doctor needs to confirm the appointment
    - This mimics real-world: you request, they confirm
    """
    # Verify doctor exists and is available
    doctor = db.query(Doctor).filter(
        Doctor.id == appointment_data.doctor_id,
        Doctor.is_available == True
    ).first()
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor not found or not available"
        )

    # Check if patient already has an appointment at the same time
    existing = db.query(Appointment).filter(
        Appointment.patient_id == current_user.id,
        Appointment.doctor_id == appointment_data.doctor_id,
        Appointment.appointment_date == appointment_data.appointment_date,
        Appointment.status.in_([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED])
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You already have an appointment at this time"
        )

    # Create the appointment
    new_appointment = Appointment(
        patient_id=current_user.id,
        doctor_id=appointment_data.doctor_id,
        appointment_date=appointment_data.appointment_date,
        reason=appointment_data.reason,
        status=AppointmentStatus.PENDING
    )
    db.add(new_appointment)
    db.commit()
    db.refresh(new_appointment)

    return new_appointment


# ============ VIEW MY APPOINTMENTS ============

@router.get("/appointments", response_model=list[AppointmentResponse])
def view_my_appointments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_patient)
):
    """
    WHY: Patient wants to see all their appointments
    - Filtered by patient_id = current user
    - Ordered by date (most recent first)
    - Includes doctor info so patient knows who they're seeing
    """
    appointments = db.query(Appointment).filter(
        Appointment.patient_id == current_user.id
    ).order_by(Appointment.appointment_date.desc()).all()
    return appointments


# ============ CANCEL APPOINTMENT ============

@router.put("/appointments/{appointment_id}/cancel", response_model=AppointmentResponse)
def cancel_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_patient)
):
    """
    WHY: Patient should be able to cancel their own appointment
    
    RULES:
    - Can only cancel PENDING or CONFIRMED appointments
    - Can only cancel YOUR OWN appointments (not others')
    - Cannot cancel already completed or cancelled appointments
    """
    appointment = db.query(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.patient_id == current_user.id
    ).first()

    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Appointment not found"
        )

    if appointment.status not in [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel appointment with status: {appointment.status.value}"
        )

    appointment.status = AppointmentStatus.CANCELLED
    db.commit()
    db.refresh(appointment)

    return appointment
