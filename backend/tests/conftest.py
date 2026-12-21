import os

os.environ["DATABASE_URL"] = "postgresql+psycopg://postgres:postgres@localhost:5432/twiggy_genie_test"
os.environ["JWT_SECRET"] = "test-secret-test-secret-test-secret-123456"
os.environ["APP_ENV"] = "local"

import psycopg
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text


def _ensure_test_db() -> None:
    with psycopg.connect("postgresql://postgres:postgres@localhost:5432/postgres", autocommit=True) as conn:
        exists = conn.execute("SELECT 1 FROM pg_database WHERE datname = 'twiggy_genie_test'").fetchone()
        if not exists:
            conn.execute("CREATE DATABASE twiggy_genie_test")


_ensure_test_db()

import app.models  # noqa: E402,F401
from app.database.base import Base  # noqa: E402
from app.database.connection import engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def schema():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield


@pytest.fixture(autouse=True)
def clean_users():
    yield
    with engine.begin() as conn:
        conn.execute(text("TRUNCATE users CASCADE"))


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c