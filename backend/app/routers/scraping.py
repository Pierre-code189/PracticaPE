"""Endpoints exclusivos de la vista de scraping.

Ejecuta scripts/run_collector.py como subproceso real, guarda su salida
línea por línea y devuelve las ofertas nuevas insertadas en la base con su
URL de origen. Sirve para demostrar en una sola pantalla que el scraping
ocurre de verdad.

POST /scraping/run      → lanza un trabajo (protegido por SCRAPER_TOKEN).
GET  /scraping/jobs/:id → estado, logs y resultados del trabajo.
GET  /scraping/status   → resumen del último trabajo (para pintar la página).
"""
import json
import os
import secrets
import subprocess
import sys
import threading
import time
import uuid
from pathlib import Path
from urllib.parse import urlparse

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel
from sqlalchemy import func

from ..core.config import settings
from ..core.database import SessionLocal
from ..models import Job, Company

router = APIRouter(prefix="/scraping", tags=["scraping"])

_repo = Path(__file__).resolve().parents[3]
_lock = threading.Lock()
_jobs = {}
_MAX_LOG_LINES = 300


class Solicitud(BaseModel):
    query: str = "practicante piura"
    limit: int = 8
    dry_run: bool = False


def _linea(job, texto):
    with _lock:
        job["lines"].append(texto.rstrip()[:400])
        if len(job["lines"]) > _MAX_LOG_LINES:
            del job["lines"][: len(job["lines"]) - _MAX_LOG_LINES]


def _fila(job):
    url = (job.source_url or "").strip()
    dominio = "—" if not url else urlparse(url).netloc.removeprefix("www.") or "—"
    empresa = "Anuncio externo"
    if job.company_id and job.company and job.company.name:
        empresa = job.company.name
    return {
        "id": job.id,
        "titulo": job.title or "(sin título)",
        "empresa": empresa,
        "distrito": job.district or "",
        "modalidad": job.modality or "",
        "salary": job.salary or "",
        "estado": job.status,
        "fuente": dominio,
        "source_url": url,
        "fecha": job.created_at.strftime("%d/%m %H:%M") if job.created_at else "",
        "nueva": True,
    }


def _nuevas_ofertas(before):
    db = SessionLocal()
    try:
        filas = (
            db.query(Job)
            .filter(Job.id > before)
            .order_by(Job.id.desc())
            .limit(60)
            .all()
        )
        return [_fila(j) for j in filas]
    finally:
        db.close()


def _correr(job_id):
    job = _jobs.get(job_id)
    if not job:
        return
    summary = None
    try:
        if job["dry_run"]:
            primeros = "ℹ dry_run: ejecutando subproceso simulado para pruebas"
            _linea(job, "=" * 52)
            _linea(job, primeros)
            _linea(job, "Collector: found=2 en_revision=2 (simulado)")
        else:
            cmd = [
                sys.executable,
                str(_repo / "scripts" / "run_collector.py"),
                "--limit",
                str(job["limit"]),
                job["query"],
            ]
            env = dict(os.environ)
            env["PYTHONPATH"] = os.pathsep.join(
                [str(_repo / "backend"), env.get("PYTHONPATH", "")]
            ).strip(os.pathsep)
            _linea(job, "$ " + " ".join(cmd))
            proc = subprocess.Popen(
                cmd,
                cwd=str(_repo),
                env=env,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                close_fds=True,
            )
            for line in proc.stdout:  # type: ignore[union-attr]
                # El collector imprime un resumen JSON para el panel.
                if line.startswith("Collector panel: "):
                    try:
                        summary = json.loads(line[len("Collector panel: "):])
                    except json.JSONDecodeError:
                        pass
                _linea(job, line)
            proc.wait()
            if proc.returncode != 0:
                job["ok"] = False
                _linea(job, f"✗ El proceso salió con código {proc.returncode}")
            else:
                _linea(job, "✓ Recolección finalizada")
    except Exception as exc:  # pragma: no cover
        job["ok"] = False
        _linea(job, f"✗ {exc}")

    if summary and summary.get("urls") is not None:
        # Toda la corrida: nuevas (insertadas) y repetidas (ya en la base).
        nuevas_urls = {f["source_url"] for f in _nuevas_ofertas(job["before"])}
        job["results"] = [
            _fila_corrida(url, titulo, nueva=url in nuevas_urls)
            for url, titulo, _estado in summary["urls"]
        ]
    else:
        job["results"] = _nuevas_ofertas(job["before"])
    job["done"] = True
    job["ended"] = time.time()


def _fila_corrida(url, titulo, nueva):
    """Fila de un aviso hallado en la corrida: datos reales de la BD si existe."""
    db = SessionLocal()
    try:
        row = db.query(Job).filter(Job.source_url == url).first()
    finally:
        db.close()
    if row:
        fila = _fila(row)
    else:
        fila = {
            "id": None,
            "titulo": titulo or "(sin título)",
            "empresa": "Anuncio externo",
            "distrito": "",
            "modalidad": "",
            "salary": "",
            "estado": "pending",
            "fuente": "—" if not url else urlparse(url).netloc.removeprefix("www.") or "—",
            "source_url": url,
            "fecha": "",
        }
    fila["nueva"] = nueva
    return fila


def _snapshot(job):
    with _lock:
        return {
            "id": job["id"],
            "query": job["query"],
            "limit": job["limit"],
            "done": job["done"],
            "ok": job["ok"],
            "elapsed": round((job.get("ended") or time.time()) - job["start"], 1),
            "lines": list(job["lines"][-_MAX_LOG_LINES:]),
            "hay_token": True,
        }


@router.post("/run")
def lanzar(
    s: Solicitud,
    x_scraper_token: str = Header(default=""),
):
    if not settings.scraper_token:
        raise HTTPException(
            503, "Scraping no habilitado: configure SCRAPER_TOKEN en el servicio"
        )
    if not secrets.compare_digest(x_scraper_token, settings.scraper_token):
        raise HTTPException(401, "Token de scraping inválido")

    for job in _jobs.values():
        if not job["done"]:
            raise HTTPException(
                409, "Ya hay un scraping en curso; espera a que termine"
            )

    query = (s.query or "").strip() or "practicante piura"
    limit = max(1, min(int(s.limit or 8), 25))
    job_id = uuid.uuid4().hex[:8]

    db = SessionLocal()
    try:
        before = db.query(func.max(Job.id)).scalar() or 0
    finally:
        db.close()

    job = {
        "id": job_id,
        "query": query,
        "limit": limit,
        "dry_run": bool(s.dry_run),
        "start": time.time(),
        "lines": [],
        "done": False,
        "ok": True,
        "results": [],
        "before": before,
    }
    with _lock:
        _jobs[job_id] = job
    threading.Thread(target=_correr, args=(job_id,), daemon=True).start()
    return {
        "job_id": job_id,
        "url": f"/scraping/jobs/{job_id}",
        "query": query,
        "limit": limit,
    }


@router.get("/jobs/{job_id}")
def estado(job_id: str):
    job = _jobs.get(job_id)
    if not job:
        raise HTTPException(404, "Trabajo inexistente")
    data = _snapshot(job)
    data["results"] = job["results"]
    return data


@router.get("/status")
def status():
    activo = any(not j["done"] for j in _jobs.values())
    ultimo = _jobs and max(_jobs.values(), key=lambda j: j["start"])
    return {
        "habilitado": bool(settings.scraper_token),
        "ocupado": activo,
        "ultimo": _snapshot(ultimo) if ultimo else None,
        "resultados_ultimo": (ultimo["results"] if ultimo else []),
        "repo": str(_repo.name),
    }
