"""Tests del panel de scraping (POST /scraping/run + GET /scraping/jobs/:id).

Replica el fixture de cliente de test_api.py sin importarlo: pytest no
descubre fixtures entre módulos con nombres duplicados.
"""
import os

os.environ.setdefault("OTP_DEV_CODE", "1")
os.environ.setdefault("SECRET_KEY", "test-secret-key-for-practicape-tests-only-1234567890")
os.environ.setdefault("PRACTICAPE_DB", "sqlite:///:memory:")

import time

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.core.database import Base, get_db
from app.core.limiter import limiter
from app.main import app

# StaticPool: todas las conexiones comparten la misma BD in-memory; sin esto,
# cada conexión nueva vería una base vacía y las rutas fallarían sin tabla.
_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
_Session = sessionmaker(bind=_engine, autoflush=False, autocommit=False)


@pytest.fixture(scope="module", autouse=True)
def tablas():
    Base.metadata.create_all(bind=_engine)
    yield
    Base.metadata.drop_all(bind=_engine)


@pytest.fixture()
def client():
    connection = _engine.connect()
    tx = connection.begin()
    session = _Session(bind=connection)

    def _override():
        try:
            yield session
        finally:
            pass

    app.dependency_overrides[get_db] = _override
    limiter.reset()
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c
    session.close()
    tx.rollback()
    connection.close()
    app.dependency_overrides.pop(get_db, None)


@pytest.fixture()
def api(client, monkeypatch):
    settings.scraper_token = "tok-panel"
    # La ruta consultará la BD con SessionLocal propio (hilo aparte); en pruebas
    # apuntamos ese SessionLocal al mismo motor en memoria de los tests.
    from app.routers import scraping

    monkeypatch.setattr(scraping, "SessionLocal", _Session)
    return client


def test_sin_configurar_devuelve_503(client, monkeypatch):
    original = settings.scraper_token
    monkeypatch.setattr(settings, "scraper_token", "")
    r = client.post("/scraping/run", json={"query": "practicante piura"})
    settings.scraper_token = original
    assert r.status_code == 503


def test_run_requiere_token(api):
    r = api.post(
        "/scraping/run", json={"query": "practicante piura", "dry_run": True}
    )
    assert r.status_code == 401

    r = api.post(
        "/scraping/run",
        json={"query": "practicante piura", "dry_run": True},
        headers={"x-scraper-token": "tok-panel"},
    )
    assert r.status_code == 200
    assert set(r.json()) == {"job_id", "url", "query", "limit"}


def test_job_inexistente_es_404(api):
    assert api.get("/scraping/jobs/zzz").status_code == 404


def test_dry_run_registra_logs_y_termina(api):
    r = api.post(
        "/scraping/run",
        json={"query": "practicante piura", "dry_run": True},
        headers={"x-scraper-token": "tok-panel"},
    )
    job_id = r.json()["job_id"]
    data = {}
    for _ in range(60):
        data = api.get(f"/scraping/jobs/{job_id}").json()
        if data["done"]:
            break
        time.sleep(0.05)
    assert data["done"] is True
    assert any("dry_run" in line for line in data["lines"])
    assert data["ok"] is True
    assert isinstance(data["results"], list)


def test_status_informa_habilitado(api):
    data = api.get("/scraping/status").json()
    assert data["habilitado"] is True
    assert "repo" in data
