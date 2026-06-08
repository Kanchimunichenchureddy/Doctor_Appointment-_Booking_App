"""
WHY main.py is the ENTRY POINT:
- This is where FastAPI app is created and configured
- It ties everything together: database, routes, middleware
- When you run "uvicorn main:app", this file is loaded first

ARCHITECTURE OVERVIEW:
1. Create FastAPI app
2. Include routers (patient, doctor, admin)
3. Create database tables on startup
4. Add CORS middleware (allows frontend to talk to backend)
5. Serve on a port

WHY CORS?
- Frontend runs on localhost:3000
- Backend runs on localhost:8000
- Browsers block cross-origin requests by default
- CORS middleware tells the browser "it's OK to let the frontend talk to backend"
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import patients, doctors, admin, admin_auth

# Create FastAPI application instance
app = FastAPI(
    title="Doctor Appointment Booking API",
    description="API for managing doctor appointments, patients, and doctors",
    version="1.0.0"
)

# ============ CORS MIDDLEWARE ============
# WHY: Frontend (React) and Backend (FastAPI) run on different ports
# Without CORS, the browser would block API requests from the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",   # React development server
        "http://localhost:5173",   # Vite development server
        "http://localhost:5174",   # Vite alt port
    ],
    allow_credentials=True,
    allow_methods=["*"],    # Allow all HTTP methods
    allow_headers=["*"],    # Allow all headers
)


# ============ DATABASE INITIALIZATION ============
# WHY create_all on startup?
# - Creates all tables defined in models.py if they don't exist
# - In production, you'd use Alembic migrations instead
@app.on_event("startup")
def startup():
    """Create database tables when the app starts"""
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("Database tables created successfully!")


# ============ INCLUDE ROUTERS ============
# WHY separate routers?
# - Keeps code organized by feature/role
# - Each router handles its own set of endpoints
# - prefix="/api/patient" means all patient endpoints start with /api/patient
# - This prevents URL conflicts between different routers
app.include_router(patients.router)
app.include_router(doctors.router)
app.include_router(admin.router)
app.include_router(admin_auth.router)


# ============ ROOT ENDPOINT ============

@app.get("/")
def root():
    """
    Health check endpoint
    - Verifies the API is running
    - Useful for monitoring and load balancers
    """
    return {
        "message": "Doctor Appointment Booking API",
        "version": "1.0.0",
        "docs": "/docs",  # Swagger UI at /docs
        "endpoints": {
            "patient": "/api/patient",
            "doctor": "/api/doctor",
            "admin": "/api/admin"
        }
    }


@app.get("/health")
def health_check():
    """Detailed health check"""
    return {"status": "healthy", "service": "doctor-appointment-api"}
