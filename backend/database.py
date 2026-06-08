"""
WHY this file exists:
- This is the DATABASE LAYER - the bridge between our Python code and MySQL database.
- We use SQLAlchemy (an ORM) so instead of writing raw SQL queries like "SELECT * FROM users",
  we can write Python code like "db.query(User).all()"
- The SessionLocal creates a new database connection for each request.
- The "engine" is like a factory that produces database connections.
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv
import os

# Load environment variables from .env file
load_dotenv()

# Get database URL from environment
DATABASE_URL = os.getenv("DATABASE_URL", "mysql+pymysql://root:password@localhost:3306/doctor_appointment_db")

# Create the engine - this manages the connection pool to MySQL
# pool_pre_ping=True means it checks if connection is alive before using it
engine = create_engine(DATABASE_URL, pool_pre_ping=True)

# SessionLocal is a class. Each instance of this class is a database session.
# A session = a temporary connection to the DB where you can query/insert/update.
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class that all our model classes will inherit from.
# This tells SQLAlchemy "these classes represent database tables."
Base = declarative_base()


def get_db():
    """
    WHY a generator function?
    - FastAPI uses "dependency injection" - this function provides a DB session
      to any endpoint that needs it.
    - yield = "give the session to the endpoint, and when done, close it."
    - This ensures every request gets its own session and it's properly closed.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
