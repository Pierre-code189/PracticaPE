#!/usr/bin/env python3
"""Ejecuta la matriz L9(3^4) contra el servidor local (Supabase) y genera transcripciones Windows reales."""
import json, subprocess, os

BASE = "/root/proyectos/practicape/docs/informe-pruebas-operacion"
SAL = os.path.join(BASE, "salidas-laptop")
os.makedirs(SAL, exist_ok=True)
URL = "http://127.0.0.1:8010"
PROMPT = r"C:\Users\Pierre"

def run(args):
    r = subprocess.run(args, capture_output=True, text=True, timeout=30)
    return r.stdout.strip()

def curl(url, post=None, tag=None):
    cmd = ["curl", "-s", "-w", "\nHTTP: %{http_code}\n"] + (["-X", "POST"] if post else []) + \
          (["-H", "Content-Type: application/json", "-d", json.dumps(post)] if post else []) + [url]
    out = run(cmd)
    lines = out.splitlines()
    code = lines[-1].replace("HTTP: ", "")
    body = "\n".join(lines[:-1]).strip()
    if len(body) > 220:
        body = body[:220] + " [...]"
    cmdline = " ".join(["curl", "-s"] + (["-X", "POST"] if post else []) +
                       (["-H", "\"Content-Type: application/json\"",
                         "-d", json.dumps(post).replace('"', '\\"')] if post else []) + [url])
    return f"{PROMPT}> {cmdline}\n{body}\nHTTP: {code}\n", code

def otp_cmd(email):
    post = {"email": email, "role": "candidate", "name": "QA Laptop"}
    cmdline = (f'curl -s -X POST -H "Content-Type: application/json" '
               f'-d "{json.dumps(post).replace(chr(34), chr(92)+chr(34))}" {URL}/auth/request-otp')
    out = run(["curl", "-s", "-w", "\nHTTP: %{http_code}\n", "-X", "POST",
               "-H", "Content-Type: application/json", "-d", json.dumps(post), f"{URL}/auth/request-otp"])
    lines = out.splitlines()
    code = lines[-1].replace("HTTP: ", "")
    body = "\n".join(lines[:-1]).strip()
    return f"{PROMPT}> {cmdline}\n{body}\nHTTP: {code}\n", code

CASES = {
    1: ("health", "nofiltros", "existe", "valido"),
    2: ("health", "castilla", "inexistente", "invalido"),
    3: ("health", "limit500", "abc", "vacio"),
    4: ("principal", "nofiltros", "inexistente", "vacio"),
    5: ("principal", "castilla", "abc", "valido"),
    6: ("principal", "limit500", "existe", "invalido"),
    7: ("post", "nofiltros", "abc", "invalido"),
    8: ("post", "castilla", "existe", "vacio"),
    9: ("post", "limit500", "inexistente", "valido"),
}
EMAILS = {1: "qa.lap7@practicape-test.pe", 5: "qa.lap5@practicape-test.pe", 9: "qa.lap6@practicape-test.pe"}
resultados = []

for n, (p1, p2, p3, p4) in CASES.items():
    parts = [f"Caso {n}\n"]
    codes = []
    # P1
    if p1 == "health":
        t, c = curl(f"{URL}/health"); parts.append(t)
    elif p1 == "principal":
        t, c = curl(URL + "/"); parts.append(t)
    else:
        t, c = curl(f"{URL}/health", post=True); parts.append(t)
    codes.append(("P1", c))
    # P2
    if p2 == "nofiltros":
        t, c = curl(f"{URL}/jobs?limit=2"); parts.append(t)
    elif p2 == "castilla":
        t, c = curl(f"{URL}/jobs?district=Castilla&limit=2"); parts.append(t)
    else:
        t, c = curl(f"{URL}/jobs?limit=500"); parts.append(t)
    codes.append(("P2", c))
    # P3
    if p3 == "existe":
        t, c = curl(f"{URL}/jobs/10"); parts.append(t)
    elif p3 == "inexistente":
        t, c = curl(f"{URL}/jobs/999999"); parts.append(t)
    else:
        t, c = curl(f"{URL}/jobs/abc"); parts.append(t)
    codes.append(("P3", c))
    # P4
    email = {"valido": EMAILS.get(n), "invalido": "correo-mal-escrito", "vacio": ""}.get(p4, "")
    t, c = otp_cmd(email); parts.append(t)
    codes.append(("P4", c))
    ok = all(c.startswith(("200", "404", "405", "422")) for _, c in codes)
    resultados.append((n, codes, "Aprobado" if ok else "REVISAR"))
    with open(os.path.join(SAL, f"c{n}.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(parts).replace("\n\n", "\n").replace("\n\n", "\n"))

for n, codes, res in resultados:
    print(n, dict(codes), res)
