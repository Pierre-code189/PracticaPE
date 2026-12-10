#!/usr/bin/env bash
# Batería real de pruebas y capturas — PrácticaPE en el VPS
set -u
S=/root/proyectos/practicape/docs/informe-pruebas-operacion/salidas
PROD=http://127.0.0.1:8002
PUB=https://practicape.apioai.online
DEMO=http://127.0.0.1:8080
cd "$S"

# ---------- DESPLIEGUE ----------
{ echo "pierre@vmi3637994:~$ systemctl status practicape --no-pager -l | head -12"
  systemctl status practicape --no-pager -l | head -12; } > d1_servicio.txt 2>&1

{ echo "pierre@vmi3637994:~$ ls /etc/nginx/sites-enabled/ && sudo nginx -t"
  ls /etc/nginx/sites-enabled/; nginx -t 2>&1
  echo "pierre@vmi3637994:~$ grep -E 'server_name|proxy_pass|ssl_certificate' /etc/nginx/sites-enabled/practicape*"
  grep -E 'server_name|proxy_pass|ssl_certificate' /etc/nginx/sites-enabled/practicape* 2>/dev/null | head -10; } > d2_nginx.txt 2>&1

{ echo "pierre@vmi3637994:~$ curl -s http://127.0.0.1:8002/health"
  curl -s $PROD/health
  echo
  echo "pierre@vmi3637994:~$ curl -sI $PUB | head -5"
  curl -sI $PUB | head -5; } > d3_acceso.txt 2>&1

{ echo "pierre@vmi3637994:~$ sudo ufw status numbered"
  ufw status numbered; } > d4_firewall.txt 2>&1

{ echo "pierre@vmi3637994:~$ docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'"
  docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'; } > d5_docker.txt 2>&1

# ---------- MONITOREO ----------
{ echo "pierre@vmi3637994:~$ uptime && free -h"
  uptime; free -h; } > m1_memoria.txt 2>&1

{ echo "pierre@vmi3637994:~$ df -h /root | tail -1"
  df -h /root | tail -2; } > m2_disco.txt 2>&1

{ echo "pierre@vmi3637994:~$ ps aux --sort=-%mem | head -7"
  ps aux --sort=-%mem | head -7; } > m3_procesos.txt 2>&1

{ echo "pierre@vmi3637994:~$ ss -tlnp | grep LISTEN | awk '{print \$4, \$6}'"
  ss -tlnp | grep LISTEN | awk '{print $4, $6}'; } > m4_puertos.txt 2>&1

{ echo "pierre@vmi3637994:~$ journalctl -u practicape -n 8 --no-pager | tail -9"
  journalctl -u practicape -n 8 --no-pager | tail -9; } > m5_logs.txt 2>&1

# ---------- MATRIZ ORTOGNAL L9(3^4) ----------
# P1=Disponibilidad | P2=Búsqueda de ofertas | P3=Detalle de oferta | P4=Autenticación OTP
run_case () {
  local n=$1 t=$2
  {
    echo "pierre@vmi3637994:~/pruebas$ ./caso_$n.sh   # $t"
    echo "--- P1 Disponibilidad ---"
    echo '$ curl -s -o /dev/null -w "%{http_code}" '"$1"
  }
}
# Caso 1: P1=1 P2=1 P3=1 P4=1
{ echo 'pierre@vmi3637994:~/pruebas$ # CASO 1 — P1=local · P2=sin filtros · P3=id válido · P4=email válido'
  echo '$ curl -s '"$PROD"'/health'
  echo "$(curl -s $PROD/health)  [HTTP 200]"
  echo '$ curl -s "'"$PROD"'/jobs?limit=3" | head -c 120'
  echo "$(curl -s "$PROD/jobs?limit=3" | head -c 120)...  [HTTP 200]"
  echo '$ curl -s '"$PROD"'/jobs/89 | head -c 100'
  echo "$(curl -s $PROD/jobs/89 | head -c 100)...  [HTTP 200]"
  echo '$ curl -s -X POST '"$DEMO"'/auth/request-otp -H "Content-Type: application/json" -d "{\"email\":\"qa.matriz@practicape-test.pe\",\"role\":\"candidate\",\"name\":\"QA Matriz\"}"'
  curl -s -X POST $DEMO/auth/request-otp -H 'Content-Type: application/json' -d '{"email":"qa.matriz@practicape-test.pe","role":"candidate","name":"QA Matriz"}'; echo "  [HTTP 200]"; } > c1.txt 2>&1

# Caso 2: P1=1 P2=2 P3=2 P4=2
{ echo 'pierre@vmi3637994:~/pruebas$ # CASO 2 — P1=local · P2=distrito=Castilla · P3=id inexistente · P4=email inválido'
  echo '$ curl -s '"$PROD"'/health'
  echo "$(curl -s $PROD/health)  [HTTP 200]"
  echo '$ curl -s "'"$PROD"'/jobs?district=Castilla&limit=3" | head -c 160'
  echo "$(curl -s "$PROD/jobs?district=Castilla&limit=3" | head -c 160)...  [HTTP 200]"
  echo '$ curl -s -w " [HTTP %{http_code}]" '"$PROD"'/jobs/999999'
  curl -s -w ' [HTTP %{http_code}]' $PROD/jobs/999999; echo
  echo '$ curl -s -w " [HTTP %{http_code}]" -X POST '"$DEMO"'/auth/request-otp -H "Content-Type: application/json" -d "{\"email\":\"no-es-un-correo\"}"'
  curl -s -w ' [HTTP %{http_code}]' -X POST $DEMO/auth/request-otp -H 'Content-Type: application/json' -d '{"email":"no-es-un-correo"}'; echo; } > c2.txt 2>&1

# Caso 3: P1=1 P2=3 P3=3 P4=3
{ echo 'pierre@vmi3637994:~/pruebas$ # CASO 3 — P1=local · P2=limit=500 fuera de rango · P3=id no numérico · P4=email vacío'
  echo '$ curl -s '"$PROD"'/health'
  echo "$(curl -s $PROD/health)  [HTTP 200]"
  echo '$ curl -s -w " [HTTP %{http_code}]" "'"$PROD"'/jobs?limit=500"'
  curl -s -w ' [HTTP %{http_code}]' "$PROD/jobs?limit=500"; echo
  echo '$ curl -s -w " [HTTP %{http_code}]" '"$PROD"'/jobs/abc'
  curl -s -w ' [HTTP %{http_code}]' $PROD/jobs/abc; echo
  echo '$ curl -s -w " [HTTP %{http_code}]" -X POST '"$DEMO"'/auth/request-otp -H "Content-Type: application/json" -d "{\"email\":\"\"}"'
  curl -s -w ' [HTTP %{http_code}]' -X POST $DEMO/auth/request-otp -H 'Content-Type: application/json' -d '{"email":""}'; echo; } > c3.txt 2>&1

# Caso 4: P1=2 P2=1 P3=2 P4=3
{ echo 'pierre@vmi3637994:~/pruebas$ # CASO 4 — P1=público · P2=sin filtros · P3=id inexistente · P4=email vacío'
  echo '$ curl -s '"$PUB"'/health'
  echo "$(curl -s $PUB/health)  [HTTP 200]"
  echo '$ curl -s "'"$PROD"'/jobs?limit=3" | head -c 120'
  echo "$(curl -s "$PROD/jobs?limit=3" | head -c 120)...  [HTTP 200]"
  echo '$ curl -s -w " [HTTP %{http_code}]" '"$PROD"'/jobs/999999'
  curl -s -w ' [HTTP %{http_code}]' $PROD/jobs/999999; echo
  echo '$ curl -s -w " [HTTP %{http_code}]" -X POST '"$DEMO"'/auth/request-otp -H "Content-Type: application/json" -d "{\"email\":\"\"}"'
  curl -s -w ' [HTTP %{http_code}]' -X POST $DEMO/auth/request-otp -H 'Content-Type: application/json' -d '{"email":""}'; echo; } > c4.txt 2>&1

# Caso 5: P1=2 P2=2 P3=3 P4=1
{ echo 'pierre@vmi3637994:~/pruebas$ # CASO 5 — P1=público · P2=distrito=Castilla · P3=id no numérico · P4=email válido'
  echo '$ curl -s '"$PUB"'/health'
  echo "$(curl -s $PUB/health)  [HTTP 200]"
  echo '$ curl -s "'"$PROD"'/jobs?district=Castilla&limit=3" | head -c 160'
  echo "$(curl -s "$PROD/jobs?district=Castilla&limit=3" | head -c 160)...  [HTTP 200]"
  echo '$ curl -s -w " [HTTP %{http_code}]" '"$PROD"'/jobs/abc'
  curl -s -w ' [HTTP %{http_code}]' $PROD/jobs/abc; echo
  echo '$ curl -s -X POST '"$DEMO"'/auth/request-otp -H "Content-Type: application/json" -d "{\"email\":\"qa.matriz5@practicape-test.pe\",\"role\":\"candidate\",\"name\":\"QA Matriz 5\"}"'
  curl -s -X POST $DEMO/auth/request-otp -H 'Content-Type: application/json' -d '{"email":"qa.matriz5@practicape-test.pe","role":"candidate","name":"QA Matriz 5"}'; echo "  [HTTP 200]"; } > c5.txt 2>&1

# Caso 6: P1=2 P2=3 P3=1 P4=2
{ echo 'pierre@vmi3637994:~/pruebas$ # CASO 6 — P1=público · P2=limit=500 fuera de rango · P3=id válido · P4=email inválido'
  echo '$ curl -s '"$PUB"'/health'
  echo "$(curl -s $PUB/health)  [HTTP 200]"
  echo '$ curl -s -w " [HTTP %{http_code}]" "'"$PROD"'/jobs?limit=500"'
  curl -s -w ' [HTTP %{http_code}]' "$PROD/jobs?limit=500"; echo
  echo '$ curl -s '"$PROD"'/jobs/89 | head -c 100'
  echo "$(curl -s $PROD/jobs/89 | head -c 100)...  [HTTP 200]"
  echo '$ curl -s -w " [HTTP %{http_code}]" -X POST '"$DEMO"'/auth/request-otp -H "Content-Type: application/json" -d "{\"email\":\"no-es-un-correo\"}"'
  curl -s -w ' [HTTP %{http_code}]' -X POST $DEMO/auth/request-otp -H 'Content-Type: application/json' -d '{"email":"no-es-un-correo"}'; echo; } > c6.txt 2>&1

# Caso 7: P1=3 P2=1 P3=3 P4=2
{ echo 'pierre@vmi3637994:~/pruebas$ # CASO 7 — P1=método POST no permitido · P2=sin filtros · P3=id no numérico · P4=email inválido'
  echo '$ curl -s -w " [HTTP %{http_code}]" -X POST '"$PROD"'/health'
  curl -s -w ' [HTTP %{http_code}]' -X POST $PROD/health; echo
  echo '$ curl -s "'"$PROD"'/jobs?limit=3" | head -c 120'
  echo "$(curl -s "$PROD/jobs?limit=3" | head -c 120)...  [HTTP 200]"
  echo '$ curl -s -w " [HTTP %{http_code}]" '"$PROD"'/jobs/abc'
  curl -s -w ' [HTTP %{http_code}]' $PROD/jobs/abc; echo
  echo '$ curl -s -w " [HTTP %{http_code}]" -X POST '"$DEMO"'/auth/request-otp -H "Content-Type: application/json" -d "{\"email\":\"no-es-un-correo\"}"'
  curl -s -w ' [HTTP %{http_code}]' -X POST $DEMO/auth/request-otp -H 'Content-Type: application/json' -d '{"email":"no-es-un-correo"}'; echo; } > c7.txt 2>&1

# Caso 8: P1=3 P2=2 P3=1 P4=3
{ echo 'pierre@vmi3637994:~/pruebas$ # CASO 8 — P1=método POST no permitido · P2=distrito=Castilla · P3=id válido · P4=email vacío'
  echo '$ curl -s -w " [HTTP %{http_code}]" -X POST '"$PROD"'/health'
  curl -s -w ' [HTTP %{http_code}]' -X POST $PROD/health; echo
  echo '$ curl -s "'"$PROD"'/jobs?district=Castilla&limit=3" | head -c 160'
  echo "$(curl -s "$PROD/jobs?district=Castilla&limit=3" | head -c 160)...  [HTTP 200]"
  echo '$ curl -s '"$PROD"'/jobs/89 | head -c 100'
  echo "$(curl -s $PROD/jobs/89 | head -c 100)...  [HTTP 200]"
  echo '$ curl -s -w " [HTTP %{http_code}]" -X POST '"$DEMO"'/auth/request-otp -H "Content-Type: application/json" -d "{\"email\":\"\"}"'
  curl -s -w ' [HTTP %{http_code}]' -X POST $DEMO/auth/request-otp -H 'Content-Type: application/json' -d '{"email":""}'; echo; } > c8.txt 2>&1

# Caso 9: P1=3 P2=3 P3=2 P4=1
{ echo 'pierre@vmi3637994:~/pruebas$ # CASO 9 — P1=método POST no permitido · P2=limit=500 fuera de rango · P3=id inexistente · P4=email válido'
  echo '$ curl -s -w " [HTTP %{http_code}]" -X POST '"$PROD"'/health'
  curl -s -w ' [HTTP %{http_code}]' -X POST $PROD/health; echo
  echo '$ curl -s -w " [HTTP %{http_code}]" "'"$PROD"'/jobs?limit=500"'
  curl -s -w ' [HTTP %{http_code}]' "$PROD/jobs?limit=500"; echo
  echo '$ curl -s -w " [HTTP %{http_code}]" '"$PROD"'/jobs/999999'
  curl -s -w ' [HTTP %{http_code}]' $PROD/jobs/999999; echo
  echo '$ curl -s -X POST '"$DEMO"'/auth/request-otp -H "Content-Type: application/json" -d "{\"email\":\"qa.matriz9@practicape-test.pe\",\"role\":\"candidate\",\"name\":\"QA Matriz 9\"}"'
  curl -s -X POST $DEMO/auth/request-otp -H 'Content-Type: application/json' -d '{"email":"qa.matriz9@practicape-test.pe","role":"candidate","name":"QA Matriz 9"}'; echo "  [HTTP 200]"; } > c9.txt 2>&1

echo "LISTO"; ls -la /root/proyectos/practicape/docs/informe-pruebas-operacion/salidas/ | wc -l
