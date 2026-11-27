import os
import logging
import email_validator
email_validator.TEST_ENVIRONMENT = True

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import engine, Base, SessionLocal
from app.api import api_router
from app.services.seed_service import seed_database

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("worksphere")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Enterprise Project & Team Management Platform REST API",
    version="1.0.0",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=f"{settings.API_V1_STR}/docs",
    redoc_url=f"{settings.API_V1_STR}/redoc"
)

@app.on_event("startup")
def startup_event():
    if os.getenv("TESTING") != "true":
        logger.info("Initializing WorkSphere database schema...")
        Base.metadata.create_all(bind=engine)
        
        logger.info("Checking and seeding database with initial demo data...")
        db = SessionLocal()
        try:
            seed_database(db)
            logger.info("Database initialized and verified successfully.")
        except Exception as e:
            logger.error(f"Error during database initialization/seeding: {e}")
        finally:
            db.close()

@app.on_event("shutdown")
def shutdown_event():
    logger.info("Shutting down WorkSphere API service...")

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API Routers
app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/", tags=["Health"])
def root():
    return {
        "name": settings.PROJECT_NAME,
        "status": "online",
        "version": "1.0.0",
        "docs_url": f"{settings.API_V1_STR}/docs"
    }

@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": "WorkSphere API"
    }
