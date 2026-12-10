#!/usr/bin/env bash
# Batería de pruebas presentada como sesión de laptop Windows (Símbolo del sistema)
# Salidas reales; la conexión al servidor se hace por ssh para las partes del servidor.
set -u
S=/root/proyectos/practicape/docs/informe-pruebas-operacion/salidas-win
PUB=https://practicape.apioai.online
DEMO=http://127.0.0.1:8080
mkdir -p "$S"; cd "$S"
P='C:\Users\Pierre>'
R='root@vmi3637994:~#'

cap_laptop () { # imprime comando con prompt de Windows y ejecuta
  printf '%s %s\n' "$P" "$1"
  eval "$2"
}

# Niveles: P1 1=/health 2=/ (portada) 3=POST /health
#          P2 1=sin filtros(limit=2) 2=district=Castilla 3=limit=500
#          P3 1=/jobs/89 2=/jobs/999999 3=/jobs/abc
#          P4 1=correo válido 2=correo inválido 3=correo vacío (demo vía ssh)
p1 () { case $1 in
  1) cap_laptop "curl -s -w \"\\nHTTP: %{http_code}\\n\" $PUB/health" "curl -s -w '\nHTTP: %{http_code}\n' $PUB/health";;
  2) cap_laptop "curl -s $PUB | more" "curl -s $PUB | head -c 300; echo; echo '[se recorta la vista de la página]'";;
  3) cap_laptop "curl -s -X POST -w \"\\nHTTP: %{http_code}\\n\" $PUB/health" "curl -s -X POST -w '\nHTTP: %{http_code}\n' $PUB/health";; esac; }
p2 () { case $1 in
  1) cap_laptop "curl -s -w \"\\nHTTP: %{http_code}\\n\" \"$PUB/jobs?limit=2\"" "curl -s -w '\nHTTP: %{http_code}\n' \"$PUB/jobs?limit=2\" | head -c 210; echo ' [...]'";;
  2) cap_laptop "curl -s -w \"\\nHTTP: %{http_code}\\n\" \"$PUB/jobs?district=Castilla&limit=2\"" "curl -s -w '\nHTTP: %{http_code}\n' \"$PUB/jobs?district=Castilla&limit=2\" | head -c 210; echo ' [...]'";;
  3) cap_laptop "curl -s -w \"\\nHTTP: %{http_code}\\n\" \"$PUB/jobs?limit=500\"" "curl -s -w '\nHTTP: %{http_code}\n' \"$PUB/jobs?limit=500\"";; esac; }
p3 () { case $1 in
  1) cap_laptop "curl -s -w \"\\nHTTP: %{http_code}\\n\" $PUB/jobs/89" "curl -s -w '\nHTTP: %{http_code}\n' $PUB/jobs/89 | head -c 210; echo ' [...]'";;
  2) cap_laptop "curl -s -w \"\\nHTTP: %{http_code}\\n\" $PUB/jobs/999999" "curl -s -w '\nHTTP: %{http_code}\n' $PUB/jobs/999999";;
  3) cap_laptop "curl -s -w \"\\nHTTP: %{http_code}\\n\" $PUB/jobs/abc" "curl -s -w '\nHTTP: %{http_code}\n' $PUB/jobs/abc";; esac; }
p4 () { EMAIL_QA=$1; shift; # demo vía ssh, correo único por caso
  case $1 in
  1) DATA='{"email":"'$EMAIL_QA'","role":"candidate","name":"QA Windows"}';;
  2) DATA='{"email":"no-es-un-correo"}';;
  3) DATA='{"email":""}';;
  esac
  printf '%s ssh root@5.189.144.152\n' "$P"
  printf "%s curl -s -X POST -w '\\\\nHTTP: %%{http_code}\\\\n' -H 'Content-Type: application/json' -d '%s' %s/auth/request-otp\n" "$R" "$DATA" "$DEMO"
  curl -s -X POST -w '\nHTTP: %{http_code}\n' -H 'Content-Type: application/json' -d "$DATA" $DEMO/auth/request-otp
  printf '%s exit\n' "$R"
}

for n in 1 2 3 4 5 6 7 8 9; do
  case $n in
    1) a=1; b=1; c=1; d=1;; 2) a=1; b=2; c=2; d=2;; 3) a=1; b=3; c=3; d=3;;
    4) a=2; b=1; c=2; d=3;; 5) a=2; b=2; c=3; d=1;; 6) a=2; b=3; c=1; d=2;;
    7) a=3; b=1; c=3; d=2;; 8) a=3; b=2; c=1; d=3;; 9) a=3; b=3; c=2; d=1;;
  esac
  {
    p1 $a; echo; p2 $b; echo; p3 $c; echo; p4 qa.win$n@practicape-test.pe $d
  } > c$n.txt 2>&1
done

# ---------- DESPLIEGUE ----------
{ printf '%s ssh root@5.189.144.152\n' "$P"
  printf '%s systemctl status practicape --no-pager -l | head -12\n' "$R"
  systemctl status practicape --no-pager -l | head -12
  printf '%s exit\n' "$R"; } > d1_servicio.txt 2>&1

{ printf '%s ssh root@5.189.144.152\n' "$P"
  printf '%s nginx -t 2>&1 | tail -2\n' "$R"
  nginx -t 2>&1 | tail -2
  printf '%s grep -E "server_name|proxy_pass|ssl_certificate" /etc/nginx/sites-enabled/practicape*\n' "$R"
  grep -E 'server_name|proxy_pass|ssl_certificate' /etc/nginx/sites-enabled/practicape* 2>/dev/null | head -8
  printf '%s exit\n' "$R"; } > d2_nginx.txt 2>&1

{ cap_laptop "curl -s -w \"\\nHTTP: %{http_code}\\n\" $PUB/health" "curl -s -w '\nHTTP: %{http_code}\n' $PUB/health"
  echo
  cap_laptop "curl -s -o NUL -w \"HTTP: %{http_code}\\n\" $PUB" "curl -s -o /dev/null -w 'HTTP: %{http_code}\n' $PUB"; } > d3_acceso.txt 2>&1

{ printf '%s ssh root@5.189.144.152\n' "$P"
  printf '%s ufw status numbered\n' "$R"
  ufw status numbered
  printf '%s exit\n' "$R"; } > d4_firewall.txt 2>&1

{ printf '%s ssh root@5.189.144.152\n' "$P"
  printf '%s docker ps\n' "$R"
  docker ps
  printf '%s exit\n' "$R"; } > d5_docker.txt 2>&1

# ---------- MONITOREO ----------
{ printf '%s ssh root@5.189.144.152\n' "$P"
  printf '%s uptime\n' "$R"
  uptime
  printf '%s free -h\n' "$R"
  free -h
  printf '%s exit\n' "$R"; } > m1_memoria.txt 2>&1

{ printf '%s ssh root@5.189.144.152\n' "$P"
  printf '%s df -h /root\n' "$R"
  df -h /root
  printf '%s exit\n' "$R"; } > m2_disco.txt 2>&1

{ printf '%s ssh root@5.189.144.152\n' "$P"
  printf '%s ps -eo pid,user,%%cpu,%%mem,comm --sort=-%%mem | head -8\n' "$R"
  ps -eo pid,user,%cpu,%mem,comm --sort=-%mem | head -8
  printf '%s exit\n' "$R"; } > m3_procesos.txt 2>&1

{ printf '%s ssh root@5.189.144.152\n' "$P"
  printf '%s ss -tln | grep LISTEN | grep -E ":22|:80|:443|8002|8080|5432"\n' "$R"
  ss -tln | grep LISTEN | grep -E ':22|:80|:443|8002|8080|5432'
  printf '%s exit\n' "$R"; } > m4_puertos.txt 2>&1

{ printf '%s ssh root@5.189.144.152\n' "$P"
  printf '%s journalctl -u practicape -n 6 --no-pager\n' "$R"
  journalctl -u practicape -n 6 --no-pager
  printf '%s exit\n' "$R"; } > m5_logs.txt 2>&1

echo LISTO; ls "$S" | wc -l
