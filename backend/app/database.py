import os
import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

logger = logging.getLogger("worksphere.database")

Base = declarative_base()

def get_engine():
    db_url = settings.DATABASE_URL
    connect_args = {}
    
    if db_url.startswith("sqlite"):
        connect_args["check_same_thread"] = False
        return create_engine(db_url, connect_args=connect_args)
    
    try:
        # Attempt PostgreSQL connection with 1s timeout to avoid delays if daemon is off
        engine = create_engine(
            db_url,
            pool_pre_ping=True,
            pool_size=10,
            max_overflow=20,
            connect_args={"connect_timeout": 1}
        )
        # Test connection
        with engine.connect() as conn:
            pass
        logger.info(f"Connected to PostgreSQL database at {db_url}")
        return engine
    except Exception as e:
        if settings.ENABLE_SQLITE_FALLBACK:
            sqlite_url = "sqlite:///./worksphere.db"
            logger.warning(
                f"PostgreSQL connection failed ({e}). "
                f"Falling back to local SQLite database at {sqlite_url} for seamless development."
            )
            return create_engine(sqlite_url, connect_args={"check_same_thread": False})
        raise e

engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
