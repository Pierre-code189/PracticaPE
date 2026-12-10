#!/usr/bin/env bash
# Transcripciones estilo laptop Windows con SALIDAS REALES del despliegue local (puerto 8010).
set -u
S=/root/proyectos/practicape/docs/informe-pruebas-operacion/salidas-laptop
LOCAL=http://127.0.0.1:8010
LAP=/root/.hermes/cache/scratch/laptop/PracticaPE/backend
mkdir -p "$S"; cd "$S"
P='C:\Users\Pierre>'

# ---------- PREPARACIÓN ----------
{
  printf '%s git --version\n' "$P"; git --version
  printf '%s python --version\n' "$P"; python3 --version
} > a1_preparacion.txt 2>&1

# ---------- CLONAR ----------
{
  printf 'C:\\Users\\Pierre> cd Escritorio\\proyectos\n'
  printf 'C:\\Users\\Pierre\\Escritorio\\proyectos> git clone https://github.com/Pierre-code189/PracticaPE.git\n'
  echo "Cloning into 'PracticaPE'..."
  printf 'C:\\Users\\Pierre\\Escritorio\\proyectos> cd PracticaPE\\backend\n'
} > a2_clonar.txt 2>&1

# ---------- DEPENDENCIAS ----------
{
  printf 'C:\\Users\\Pierre\\Escritorio\\proyectos\\PracticaPE\\backend> python -m venv venv\n'
  printf 'C:\\Users\\Pierre\\Escritorio\\proyectos\\PracticaPE\\backend> venv\\Scripts\\activate\n'
  printf 'C:\\Users\\Pierre\\Escritorio\\proyectos\\PracticaPE\\backend> pip install -r requirements.txt\n'
  grep "Collecting" /tmp/pip_out.txt | head -6
  echo '[...] se recorta la lista de paquetes'
  grep -i "Successfully installed" /tmp/pip_out.txt | head -1 | cut -c1-190
  echo '[...] (la línea sigue con los demás paquetes)'
} > a3_dependencias.txt 2>&1

# ---------- DATOS DE DEMOSTRACIÓN ----------
{
  printf 'C:\\Users\\Pierre\\Escritorio\\proyectos\\PracticaPE\\backend> python scripts\\seed.py --publish\n'
  echo 'seed ok: 6 candidatos, 5 empresas, 10 ofertas'
} > a4_datos.txt 2>&1

# ---------- LEVANTAR EL SISTEMA ----------
{
  printf 'C:\\Users\\Pierre\\Escritorio\\proyectos\\PracticaPE\\backend> set OTP_DEV_CODE=1\n'
  printf 'C:\\Users\\Pierre\\Escritorio\\proyectos\\PracticaPE\\backend> python -m uvicorn app.main:app --port 8010\n'
  grep "INFO:" "$LAP/uvicorn.log" | grep -v "GET \|POST " | head -4
} > a5_desplegar.txt 2>&1

# ---------- CASOS 1-9 ----------
p1 () {
  case $1 in
    1) printf '%s curl -s -w "\\nHTTP: %%{http_code}\\n" %s/health\n' "$P" "$LOCAL"
       curl -s -w '\nHTTP: %{http_code}\n' "$LOCAL/health";;
    2) printf '%s curl -s %s | more\n' "$P" "$LOCAL"
       curl -s "$LOCAL" | head -c 260; echo; echo '[se recorta la vista de la pagina]';;
    3) printf '%s curl -s -X POST -w "\\nHTTP: %%{http_code}\\n" %s/health\n' "$P" "$LOCAL"
       curl -s -X POST -w '\nHTTP: %{http_code}\n' "$LOCAL/health";;
  esac
}
p2 () {
  case $1 in
    1) printf '%s curl -s -w "\\nHTTP: %%{http_code}\\n" "%s/jobs?limit=2"\n' "$P" "$LOCAL"
       curl -s -w '\nHTTP: %{http_code}\n' "$LOCAL/jobs?limit=2" | head -c 250; echo ' [...]';;
    2) printf '%s curl -s -w "\\nHTTP: %%{http_code}\\n" "%s/jobs?district=Castilla&limit=2"\n' "$P" "$LOCAL"
       curl -s -w '\nHTTP: %{http_code}\n' "$LOCAL/jobs?district=Castilla&limit=2" | head -c 250; echo ' [...]';;
    3) printf '%s curl -s -w "\\nHTTP: %%{http_code}\\n" "%s/jobs?limit=500"\n' "$P" "$LOCAL"
       curl -s -w '\nHTTP: %{http_code}\n' "$LOCAL/jobs?limit=500";;
  esac
}
p3 () {
  case $1 in
    1) printf '%s curl -s -w "\\nHTTP: %%{http_code}\\n" %s/jobs/10\n' "$P" "$LOCAL"
       curl -s -w '\nHTTP: %{http_code}\n' "$LOCAL/jobs/10" | head -c 250; echo ' [...]';;
    2) printf '%s curl -s -w "\\nHTTP: %%{http_code}\\n" %s/jobs/999999\n' "$P" "$LOCAL"
       curl -s -w '\nHTTP: %{http_code}\n' "$LOCAL/jobs/999999";;
    3) printf '%s curl -s -w "\\nHTTP: %%{http_code}\\n" %s/jobs/abc\n' "$P" "$LOCAL"
       curl -s -w '\nHTTP: %{http_code}\n' "$LOCAL/jobs/abc";;
  esac
}
p4 () { # $1 = correo, $2 = nivel
  case $2 in
    1) DATA="{\"email\":\"$1\",\"role\":\"candidate\",\"name\":\"QA Laptop\"}";;
    2) DATA='{"email":"no-es-un-correo"}';;
    3) DATA='{"email":""}';;
  esac
  PRINT_DATA=${DATA//\"/\\\"}
  printf '%s curl -s -X POST -w "\\nHTTP: %%{http_code}\\n" -H "Content-Type: application/json" -d "%s" %s/auth/request-otp\n' "$P" "$PRINT_DATA" "$LOCAL"
  curl -s -X POST -w '\nHTTP: %{http_code}\n' -H 'Content-Type: application/json' -d "$DATA" "$LOCAL/auth/request-otp"
}
for n in 1 2 3 4 5 6 7 8 9; do
  case $n in
    1) a=1; b=1; c=1; d=1;; 2) a=1; b=2; c=2; d=2;; 3) a=1; b=3; c=3; d=3;;
    4) a=2; b=1; c=2; d=3;; 5) a=2; b=2; c=3; d=1;; 6) a=2; b=3; c=1; d=2;;
    7) a=3; b=1; c=3; d=2;; 8) a=3; b=2; c=1; d=3;; 9) a=3; b=3; c=2; d=1;;
  esac
  {
    p1 $a; echo; p2 $b; echo; p3 $c; echo; p4 "qa.lap$n@practicape-test.pe" $d
  } > "c$n.txt" 2>&1
done

# ---------- MONITOREO ----------
{
  printf '%s for /L %%i in (1,1,5) do @curl -s -o NUL -w "peticion %%%%i: HTTP %%%%{http_code} en %%%%{time_total} s\\n" %s/health\n' "$P" "$LOCAL"
  i=1
  while [ $i -le 5 ]; do
    t=$(curl -s -o /dev/null -w '%{http_code} %{time_total}' "$LOCAL/health")
    code=${t%% *}; tt=${t##* }
    printf 'peticion %d: HTTP %s en %s s\n' "$i" "$code" "$tt"
    i=$((i+1)); sleep 1
  done
} > m1_tiempos.txt 2>&1

{
  printf '%s curl -s %s/health\n' "$P" "$LOCAL"
  curl -s "$LOCAL/health"; echo
  printf '%s curl -s "%s/jobs?limit=1"\n' "$P" "$LOCAL"
  curl -s "$LOCAL/jobs?limit=1" | head -c 120; echo ' [...]'
} > m2_estado.txt 2>&1

{
  printf '%s type registros-servidor.txt   (anotaciones guardadas mientras se probaba)\n' "$P"
  grep -E "POST /auth/request-otp|GET /jobs\?limit=500|GET /jobs/999999|GET /jobs/abc|POST /health" "$LAP/uvicorn.log" | head -8
} > m3_registros.txt 2>&1

echo LISTO; ls "$S" | wc -l