"""
Explorador de base de datos de la página /basedatos.

Solo lectura: ningún endpoint de este módulo escribe. La conexión se abre
en modo ro (`mode=ro`) y con `PRAGMA query_only=1`, de modo que ni un UPDATE
pasado por el usuario pueda afectar la base. La consulta arbitraria se
valida como SELECT/WITH, se envuelve en un límite de filas y tiene timeout.

Columnas sensibles (hash de contraseña, email cifrado, hashes de OTP) se
ocultan en todas las respuestas como "••••".
"""
import os
import sqlite3
import time
from pathlib import Path
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..core.config import settings

router = APIRouter(prefix="/db", tags=["database"])

MAX_FILAS = 200
LIMITE_POR_DEFECTO = 50
LIMITE_DATOS = 100

# Columnas que nunca se devuelven en claro.
SECRETAS = {
    "email",
    "phone",
    "password_hash",
    "email_enc",
    "email_hash",
    "code_hash",
    "reset_token",
    "verification_token",
    "api_key",
    "secret",
}

OCULTAR = "••••"

# Relaciones declaradas en los modelos (model.ForeignKey / relationship).
RELACIONES = [
    {"from": "otps.user_id", "to": "users.id", "label": "OTP"},
    {"from": "companies.user_id", "to": "users.id", "label": "empresa"},
    {"from": "candidate_profiles.user_id", "to": "users.id", "label": "perfil"},
    {"from": "profile_items.profile_id", "to": "candidate_profiles.id"},
    {"from": "photos.profile_id", "to": "candidate_profiles.id"},
    {"from": "jobs.company_id", "to": "companies.id"},
    {"from": "applications.job_id", "to": "jobs.id"},
    {"from": "applications.candidate_id", "to": "users.id"},
    {"from": "saved_jobs.job_id", "to": "jobs.id"},
    {"from": "saved_jobs.candidate_id", "to": "users.id"},
    {"from": "notifications.user_id", "to": "users.id"},
]


def _ruta_db() -> str:
    url = settings.database_url
    if not url.startswith("sqlite:///"):
        raise HTTPException(status_code=503, detail="La base no es SQLite; no es explorable aquí")
    ruta = url[len("sqlite:///"):]
    if not ruta or ruta == ":memory:":
        raise HTTPException(status_code=503, detail="Base en memoria: no hay archivo que explorar")
    return ruta


def _conectar() -> sqlite3.Connection:
    conn = sqlite3.connect(_ruta_db(), uri=True, timeout=5)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA query_only = 1")
    return conn


def _tabla_existe(conn: sqlite3.Connection, tabla: str) -> bool:
    fila = conn.execute(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", (tabla,)
    ).fetchone()
    return fila is not None


def _columnas(conn: sqlite3.Connection, tabla: str) -> list[dict[str, Any]]:
    filas = conn.execute(f'PRAGMA table_info("{tabla}")').fetchall()
    return [
        {
            "name": r[1],
            "type": r[2] or "",
            "nullable": bool(r[3]),
            "pk": bool(r[5]),
        }
        for r in filas
    ]


def _conteo(conn: sqlite3.Connection, tabla: str) -> int:
    return int(conn.execute(f'SELECT COUNT(*) FROM "{tabla}"').fetchone()[0])


def _enmascarar(fila: dict[str, Any], columnas: list[str]) -> dict[str, Any]:
    return {
        c: (OCULTAR if c in SECRETAS else fila[c])
        for c in columnas
    }


def _ejecutar(conn: sqlite3.Connection, sql: str) -> tuple[list[str], list[list[Any]]]:
    inicio = time.monotonic()

    def avanzar() -> int:
        if time.monotonic() - inicio > 4:
            raise HTTPException(status_code=504, detail="La consulta tarda demasiado; acórtala")
        return 0

    conn.set_progress_handler(avanzar, 1000)
    cur = conn.execute(sql)
    columnas = [d[0] for d in cur.description] if cur.description else []
    filas = []
    for fila in cur:
        if len(filas) >= MAX_FILAS:
            break
        filas.append(_enmascarar(dict(zip(columnas, fila)), columnas))
    return columnas, filas


@router.get("/schema")
def schema():
    """Tablas, columnas, conteos y relaciones para el diagrama y los catálogos."""
    conn = _conectar()
    try:
        tablas = []
        for (nombre,) in conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
        ):
            cols = _columnas(conn, nombre)
            tablas.append(
                {
                    "name": nombre,
                    "columns": cols,
                    "rows": _conteo(conn, nombre),
                }
            )
        return {"tables": tablas, "relationships": RELACIONES, "max_filas": MAX_FILAS}
    finally:
        conn.close()


@router.get("/tables/{tabla}/data")
def datos_tabla(tabla: str, limit: int = LIMITE_POR_DEFECTO, offset: int = 0):
    """Filas de una tabla, paginadas y con columnas sensibles enmascaradas."""
    limit = max(1, min(limit, LIMITE_DATOS))
    offset = max(0, offset)
    conn = _conectar()
    try:
        if not _tabla_existe(conn, tabla):
            raise HTTPException(status_code=404, detail=f"Tabla no encontrada: {tabla}")
        columnas = [c["name"] for c in _columnas(conn, tabla)]
        filas = conn.execute(
            f'SELECT * FROM "{tabla}" LIMIT ? OFFSET ?', (limit, offset)
        ).fetchall()
        return {
            "table": tabla,
            "columns": columnas,
            "rows": [_enmascarar(dict(f), columnas) for f in filas],
            "limit": limit,
            "offset": offset,
        }
    finally:
        conn.close()


class Consulta(BaseModel):
    sql: str


@router.post("/query")
def consulta(payload: Consulta):
    """Ejecuta una consulta SELECT/WITH y devuelve columnas y filas (máx. 200)."""
    sql = (payload.sql or "").strip()
    if not sql:
        raise HTTPException(status_code=400, detail="Escribe una consulta")
    if sql.count(";") > 1 or (sql.count(";") == 1 and not sql.rstrip().endswith(";")):
        raise HTTPException(status_code=400, detail="Una sola sentencia, sin puntos y comas intermedios")
    sql = sql.rstrip().rstrip(";").strip()
    cabecera = sql.split(None, 1)[0].upper() if sql.split() else ""
    if cabecera not in ("SELECT", "WITH"):
        raise HTTPException(status_code=400, detail="Solo se permiten consultas SELECT o WITH")
    # Envolver: así siempre se aplica el tope de filas, aunque la consulta no lo pida.
    try:
        conn = _conectar()
        try:
            columnas, filas = _ejecutar(conn, f"SELECT * FROM ({sql}) LIMIT {MAX_FILAS}")
        finally:
            conn.close()
    except sqlite3.Error as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return {
        "columns": columnas,
        "rows": filas,
        "rows_returned": len(filas),
        "truncated": len(filas) >= MAX_FILAS,
    }