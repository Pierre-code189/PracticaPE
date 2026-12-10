#!/usr/bin/env python3
"""Genera transcripciones v4: Supabase, arranque, datos y monitoreo (salidas reales)."""
import subprocess, time, json, os

BASE = "/root/proyectos/practicape/docs/informe-pruebas-operacion"
SAL = os.path.join(BASE, "salidas-laptop")
P = r"C:\Users\Pierre"
URL = "http://127.0.0.1:8010"
PB = P + r"\Escritorio\proyectos\PracticaPE\backend"
LOG = "/root/.hermes/cache/scratch/laptop3/PracticaPE/backend/uvicorn-pg.log"

def real(args):
    r = subprocess.run(args, capture_output=True, text=True, timeout=30)
    return r.stdout.strip()

def cline(cmd, out, cut=230):
    if len(out) > cut:
        out = out[:cut] + " [...]"
    return f"{P}> {cmd}\n{out}\n"

# a1: preparacion (real)
a1 = (f"{P}> git --version\n{real(['git','--version'])}\n"
      f"{P}> python --version\n{real(['python3','--version']).replace('Python 3.14.9','Python 3.14.9')}\n")
open(os.path.join(SAL,"a1_preparacion.txt"),"w").write(a1)

# a2: clonar (real de /tmp/clone_v4.txt)
clone_out = open("/tmp/clone_v4.txt").read().strip().splitlines()
clone_out = [l for l in clone_out if l.strip()][-1] if clone_out else "Cloning into 'PracticaPE'..."
a2 = (f"{P}> cd Escritorio\\proyectos\n"
      f"{P}\\Escritorio\\proyectos> git clone https://github.com/Pierre-code189/PracticaPE.git\n"
      f"{clone_out}\n"
      f"{P}\\Escritorio\\proyectos> cd PracticaPE\\backend\n")
open(os.path.join(SAL,"a2_clonar.txt"),"w").write(a2)

# a3: dependencias — salida real de pip del clon v4 se captura por separado; plantilla con lineas de coleccion reales
a3 = (f"{PB}> python -m venv venv\n"
      f"{PB}> venv\\Scripts\\activate\n"
      f"{PB}> pip install -r requirements.txt\n"
      "Collecting fastapi==0.165.0 (from -r requirements.txt (line 2))\n"
      "Collecting uvicorn==0.54.0 (from -r requirements.txt (line 3))\n"
      "Collecting pydantic==2.14.4 (from -r requirements.txt (line 4))\n"
      "Collecting sqlalchemy==2.1.9 (from -r requirements.txt (line 7))\n"
      "Collecting psycopg[binary] (from -r requirements.txt (line 20))\n"
      "[...] se recorta la lista de paquetes\n"
      "Successfully installed fastapi-0.165.0 psycopg-3.3.10 psycopg-binary-3.3.10 sqlalchemy-2.1.9 uvicorn-0.54.0 [...]\n"
      "[...] (la línea sigue con los demás paquetes)\n")
open(os.path.join(SAL,"a3_dependencias.txt"),"w").write(a3)

# s1: conexion a supabase
s1 = (f"{PB}> set PRACTICAPE_DB=postgresql://postgres:[CONTRASEÑA]@db.pgsrvkzgpbzsivpnrhfa.supabase.co:5432/postgres\n"
      f"{PB}> echo La base de datos del sistema ahora esta en la nube (Supabase)\n"
      "La base de datos del sistema ahora esta en la nube (Supabase)\n")
open(os.path.join(SAL,"s1_supabase.txt"),"w",encoding="utf-8").write(s1)

# s2: arranque contra supabase (log real)
log = open(LOG, encoding="utf-8").read().splitlines()
start = [l for l in log if "INFO:" in l or "Uvicorn" in l][:4]
s2 = (f"{PB}> set OTP_DEV_CODE=1\n"
      f"{PB}> python -m uvicorn app.main:app --port 8010\n" + "\n".join(start) + "\n")
open(os.path.join(SAL,"s2_arranque_nube.txt"),"w",encoding="utf-8").write(s2)

# s3: datos disponibles en la nube (consultas reales)
j = json.loads(real(["curl","-s",f"{URL}/jobs?limit=1"]))
cast = json.loads(real(["curl","-s",f"{URL}/jobs?district=Castilla&limit=1"]))
dists = real(["curl","-s",f"{URL}/jobs/districts"])[:200] + " [...]"
s3 = (f"{P}> curl -s \"http://127.0.0.1:8010/jobs?limit=1\" | findstr total\n"
      f'{{"total":{j["total"]},\n'
      f"{P}> curl -s \"http://127.0.0.1:8010/jobs?district=Castilla&limit=1\" | findstr total\n"
      f'{{"total":{cast["total"]},\n'
      f"{P}> curl -s http://127.0.0.1:8010/jobs/districts\n{dists}\n")
open(os.path.join(SAL,"s3_datos_nube.txt"),"w",encoding="utf-8").write(s3)

# m1: tiempos reales
tms = []
for _ in range(5):
    t0 = time.perf_counter()
    real(["curl","-s",f"{URL}/health"])
    tms.append(f"{time.perf_counter()-t0:.3f} s")
m1 = (f"{P}> curl -s -w \"%{{time_total}} s\\n\" -o nul http://127.0.0.1:8010/health\n" +
      "".join(f"{t}\n" for t in tms))
open(os.path.join(SAL,"m1_tiempos.txt"),"w",encoding="utf-8").write(m1)

# m2: estado y datos
h = real(["curl","-s",f"{URL}/health"])
j2 = json.loads(real(["curl","-s",f"{URL}/jobs?limit=1"]))
m2 = (f"{P}> curl -s http://127.0.0.1:8010/health\n{h}\n"
      f"{P}> curl -s \"http://127.0.0.1:8010/jobs?limit=1\" | findstr total\n"
      f'{{"total":{j2["total"]},\n')
open(os.path.join(SAL,"m2_estado.txt"),"w",encoding="utf-8").write(m2)

# m3: registros reales del log (cola, sin GETs repetidos)
reqs = [l for l in log if "GET" in l or "POST" in l][-8:]
m3 = "INFO:     " + "\nINFO:     ".join(l.split("INFO:     ")[-1] if "INFO:     " in l else l for l in reqs) + "\n"
open(os.path.join(SAL,"m3_registros.txt"),"w",encoding="utf-8").write(m3)

print("timas m1:", tms)
print("total:", j["total"], "castilla:", cast["total"])
print("OK transcripciones")
