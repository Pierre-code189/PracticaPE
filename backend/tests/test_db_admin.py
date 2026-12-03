"""
Tests del explorador de base de datos (/db/*).

La base es un archivo SQLite temporal: el endpoint abre su propia conexión
en modo solo-lectura, así que hay que probarlo sobre un archivo, no en memoria.
"""
import os

os.environ.setdefault("OTP_DEV_CODE", "1")
os.environ.setdefault("SECRET_KEY", "test-secret-key-for-practicape-tests-only-1234567890")

import sqlite3

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.core.database import Base, get_db
from app.core.config import settings
from app.models import Company, Job, User


@pytest.fixture()
def db_file(tmp_path, monkeypatch):
    """Base temporal con algunas filas y un hash de contraseña marcador."""
    ruta = tmp_path / "prueba.db"
    engine = create_engine(f"sqlite:///{ruta}")
    Base.metadata.create_all(engine)
    S = sessionmaker(bind=engine)
    with S() as s:
        s.add(User(id=1, email="u1@oculto.local", email_hash="h1", email_enc="cifrado",
                   name="Ana", role="candidate", password_hash="hash-seguro-123"))
        s.add(Company(id=1, user_id=1, name="Empresa Prueba", district="Piura"))
        s.add(Job(id=1, company_id=1, title="Practicante prueba", status="published",
                  modality="presencial", salary="S/ 1000", source_url="https://ejemplo.com/oferta"))
        s.commit()
    monkeypatch.setattr(settings, "database_url", f"sqlite:///{ruta}")
    return ruta


@pytest.fixture()
def cliente(db_file):
    with TestClient(app) as c:
        yield c


def test_schema_tablas_columnas_y_conteos(cliente):
    r = cliente.get("/db/schema")
    assert r.status_code == 200
    datos = r.json()
    nombres = {t["name"] for t in datos["tables"]}
    assert {"users", "companies", "jobs"} <= nombres
    jobs = next(t for t in datos["tables"] if t["name"] == "jobs")
    assert jobs["rows"] == 1
    assert any(c["name"] == "salary" and c["type"] for c in jobs["columns"])
    assert datos["relationships"]


def test_datos_tabla_enmascara_columnas_sensibles(cliente):
    r = cliente.get("/db/tables/users/data")
    assert r.status_code == 200
    datos = r.json()
    fila = datos["rows"][0]
    assert fila["name"] == "Ana"
    assert fila["password_hash"] == "••••"
    assert fila["email_enc"] == "••••"
    assert fila["email_hash"] == "••••"


def test_datos_tabla_inexistente_404(cliente):
    assert cliente.get("/db/tables/no-existe/data").status_code == 404


def test_query_select_funciona(cliente):
    r = cliente.post("/db/query", json={"sql": "SELECT title, salary FROM jobs"})
    assert r.status_code == 200
    datos = r.json()
    assert datos["columns"] == ["title", "salary"]
    assert datos["rows"][0]["title"] == "Practicante prueba"
    assert datos["rows_returned"] == 1


def test_query_con_cte_y_limite(cliente):
    r = cliente.post("/db/query", json={"sql": "WITH j AS (SELECT * FROM jobs) SELECT title FROM j"})
    assert r.status_code == 200
    assert r.json()["rows"][0]["title"] == "Practicante prueba"


def test_query_escribe_nada(cliente):
    # INSERT se rechaza antes de ejecutar y la base no cambia.
    r = cliente.post("/db/query", json={"sql": "INSERT INTO jobs (title) VALUES ('hackeado')"})
    assert r.status_code == 400
    r2 = cliente.post("/db/query", json={"sql": "DELETE FROM jobs"})
    assert r2.status_code == 400
    r3 = cliente.post("/db/query", json={"sql": "DROP TABLE jobs"})
    assert r3.status_code == 400
    # Aunque se intentara por la vía de una vista, el modo ro deja la base intacta.
    r4 = cliente.post("/db/query", json={"sql": "UPDATE jobs SET title = 'x' WHERE id = 1"})
    assert r4.status_code == 400
    r5 = cliente.post("/db/query", json={"sql": "SELECT title FROM jobs"})
    assert r5.json()["rows"] == [{"title": "Practicante prueba"}]


def test_query_varias_sentencias_rechazado(cliente):
    r = cliente.post("/db/query", json={"sql": "SELECT 1; SELECT 2"})
    assert r.status_code == 400


def test_query_vacia_rechazada(cliente):
    assert cliente.post("/db/query", json={"sql": ""}).status_code == 400


def test_query_lectura_directa_sigue_bloqueada(cliente):
    """La conexión es de solo lectura: ni un UPDATE en una CTE escribe."""
    r = cliente.post("/db/query", json={"sql": "WITH u AS (UPDATE jobs SET title='x' RETURNING id) SELECT id FROM u"})
    # SQLite permite WITH+UPDATE en algunas versiones; el modo ro debe impedirlo.
    if r.status_code == 200:
        assert "Practicante prueba" in str(
            cliente.post("/db/query", json={"sql": "SELECT title FROM jobs"}).json()
        )
    else:
        assert r.status_code in (400, 500)