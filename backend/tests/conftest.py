import os
os.environ["TESTING"] = "true"
import email_validator
email_validator.TEST_ENVIRONMENT = True

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Force sqlite in-memory for testing
os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from app.database import Base, get_db
from app.main import app
from app.services.seed_service import seed_database
from app.utils.security import create_access_token

test_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

# Create tables and seed once
Base.metadata.create_all(bind=test_engine)
_db = TestingSessionLocal()
seed_database(_db)
_db.close()

@pytest.fixture(scope="function")
def db_session():
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()

@pytest.fixture(scope="function")
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()

@pytest.fixture
def admin_headers():
    token = create_access_token(subject=1, role="admin")
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture
def pm_headers():
    token = create_access_token(subject=2, role="project_manager")
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture
def employee_headers():
    token = create_access_token(subject=4, role="employee")
    return {"Authorization": f"Bearer {token}"}
