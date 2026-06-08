# 🏥 Doctor Appointment Booking App

A full-stack web application for booking doctor appointments with role-based access for patients, doctors, and administrators.

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18 + Vite |
| **Backend** | Python FastAPI |
| **Database** | MySQL |
| **Auth** | JWT (JSON Web Tokens) |

## 📁 Project Structure

```
Doctor_Appointment_Booking_App/
├── backend/
│   ├── main.py              # FastAPI entry point
│   ├── database.py          # MySQL connection setup
│   ├── models.py            # Database tables (SQLAlchemy)
│   ├── schemas.py           # Request/Response validation
│   ├── auth.py              # JWT authentication
│   ├── setup_database.py    # DB setup & seed data
│   ├── requirements.txt     # Python dependencies
│   └── routers/
│       ├── patients.py      # Patient API endpoints
│       ├── doctors.py       # Doctor API endpoints
│       ├── admin.py         # Admin management endpoints
│       └── admin_auth.py    # Admin login endpoint
└── frontend/
    ├── package.json
    ├── index.html
    └── src/
        ├── main.jsx         # React entry point
        ├── App.jsx          # Routes configuration
        ├── index.css        # Global styles
        ├── context/
        │   └── AuthContext.jsx  # Auth state management
        ├── services/
        │   └── api.js       # API client
        ├── components/
        │   └── Navbar.jsx   # Shared navigation
        └── pages/
            ├── LandingPage.jsx
            ├── patient/
            │   ├── PatientLogin.jsx
            │   ├── PatientRegister.jsx
            │   └── PatientDashboard.jsx
            ├── doctor/
            │   ├── DoctorLogin.jsx
            │   └── DoctorDashboard.jsx
            └── admin/
                ├── AdminLogin.jsx
                ├── AdminDashboard.jsx
                ├── AdminManageDoctors.jsx
                └── AdminManageUsers.jsx
```

## 🚀 Setup Instructions

### Prerequisites

- Python 3.8+
- Node.js 16+
- MySQL Server

### 1. Database Setup

```bash
# Update MySQL credentials in backend/.env
# Then run the setup script:
cd backend
pip install -r requirements.txt
python setup_database.py
```

This creates:
- Database `doctor_appointment_db`
- All required tables
- Sample data with login credentials

### 2. Backend Setup

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:3000

## 🔐 Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@hospital.com | admin123 |
| Patient | patient@example.com | patient123 |
| Doctor | dr.smith@hospital.com | doctor123 |
| Doctor | dr.patel@hospital.com | doctor123 |

## 🎯 Features

### Patient
- Register & Login
- Browse available doctors
- Book appointments
- View & cancel appointments

### Doctor
- Login
- View assigned appointments
- Confirm/Reject/Complete appointments
- Filter by status

### Admin
- Dashboard with statistics
- Manage doctors (Add/Edit/Deactivate)
- Manage users (Create/View/Edit/Deactivate)
- View all appointments

## 📡 API Endpoints

### Patient
- `POST /api/patient/register` - Register
- `POST /api/patient/login` - Login
- `GET /api/patient/doctors` - List doctors
- `POST /api/patient/appointments` - Book appointment
- `GET /api/patient/appointments` - View appointments
- `PUT /api/patient/appointments/{id}/cancel` - Cancel

### Doctor
- `POST /api/doctor/login` - Login
- `GET /api/doctor/appointments` - View appointments
- `PUT /api/doctor/appointments/{id}` - Update status

### Admin
- `POST /api/admin/login` - Login
- `GET /api/admin/dashboard` - Statistics
- `POST /api/admin/users` - Create user
- `GET /api/admin/doctors` - List doctors
- `POST /api/admin/doctors` - Add doctor
# Doctor_Appointment-_Booking_App
