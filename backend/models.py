"""
WHY these models exist:
- These are DATABASE TABLES defined as Python classes (this is what an ORM does).
- Each class = one table in MySQL. Each class attribute = one column.
- SQLAlchemy automatically creates the actual MySQL tables from these definitions.

TABLE RELATIONSHIPS:
- User (patients + admins) -> has many Appointments
- Doctor -> has many Appointments
- An Appointment links a User (patient) to a Doctor at a specific date/time
"""

from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum, Text, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base
import enum


# WHY enums? Instead of allowing any random string for role/status,
# we restrict to specific allowed values. This prevents bad data.
class UserRole(str, enum.Enum):
    PATIENT = "patient"
    DOCTOR = "doctor"
    ADMIN = "admin"


class AppointmentStatus(str, enum.Enum):
    PENDING = "pending"      # Appointment requested, waiting for doctor
    CONFIRMED = "confirmed"  # Doctor accepted
    CANCELLED = "cancelled"  # Either party cancelled
    COMPLETED = "completed"  # Appointment happened


class User(Base):
    """
    WHY this table:
    - Stores ALL users (patients, doctors, and admins) in ONE table.
    - We use the 'role' field to distinguish between them.
    - This is simpler than having 3 separate user tables.
    
    WHY password_hash and not password?
    - We NEVER store plain text passwords! That's a huge security risk.
    - We store a "hash" (a one-way mathematical transformation).
    - When user logs in, we hash their input and compare with stored hash.
    """
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=False)
    phone = Column(String(20), nullable=True)
    role = Column(Enum(UserRole), default=UserRole.PATIENT, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # These lines create RELATIONSHIPS - so we can do user.appointments
    # to get all appointments for this user
    appointments_as_patient = relationship("Appointment", back_populates="patient", foreign_keys="Appointment.patient_id")


class Doctor(Base):
    """
    WHY a separate Doctor table instead of just using User with role=doctor?
    - Doctors have EXTRA information that regular users don't have:
      specialization, bio, available hours, fee, etc.
    - This keeps the User table clean and focused.
    - doctor.user_id links to the User table for auth info (name, email, password).
    """
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    specialization = Column(String(255), nullable=False)
    bio = Column(Text, nullable=True)
    qualification = Column(String(255), nullable=True)
    experience_years = Column(Integer, default=0)
    consultation_fee = Column(Integer, default=500)  # in rupees/cents
    available_from = Column(String(5), default="09:00")  # HH:MM format
    available_to = Column(String(5), default="17:00")
    is_available = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationship back to the User table
    user = relationship("User")
    # Relationship to appointments
    appointments = relationship("Appointment", back_populates="doctor")


class Appointment(Base):
    """
    WHY this table:
    - This is the CORE of our app - it connects a patient to a doctor at a specific time.
    - Think of it as a "booking record" - who booked, with whom, when, and current status.
    
    WHY status tracking?
    - Real appointments aren't instant - they go through states:
      Requested -> Confirmed -> Completed (or Cancelled)
    - This lets doctors confirm/reject appointments.
    """
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    patient_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False)
    appointment_date = Column(DateTime, nullable=False)
    reason = Column(Text, nullable=True)
    status = Column(Enum(AppointmentStatus), default=AppointmentStatus.PENDING)
    notes = Column(Text, nullable=True)  # Doctor's notes after appointment
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships - these let us do appointment.patient and appointment.doctor
    patient = relationship("User", foreign_keys=[patient_id])
    doctor = relationship("Doctor", back_populates="appointments")


# WHY we call Base.metadata.create_all() in main.py:
# This tells SQLAlchemy to look at all classes inheriting from Base
# and create the corresponding MySQL tables automatically.
# In production, you'd use Alembic for migrations instead.
