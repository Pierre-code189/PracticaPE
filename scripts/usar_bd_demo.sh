#!/usr/bin/env bash
# Carga la base de datos de demostración (83 ofertas publicadas, sin credenciales).
# Uso: bash scripts/usar_bd_demo.sh
# Hace copia de seguridad de la BD actual antes de reemplazarla.
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ORIGEN="$RAIZ/demo/practicape-demo.db"
DESTINO="${PRACTICAPE_DB_FILE:-$RAIZ/data/practicape.db}"

if [ ! -f "$ORIGEN" ]; then
  echo "No existe $ORIGEN" >&2
  exit 1
fi

mkdir -p "$(dirname "$DESTINO")"

if [ -f "$DESTINO" ]; then
  RESPALDO="$DESTINO.respaldo-$(date +%Y%m%d-%H%M%S)"
  cp "$DESTINO" "$RESPALDO"
  echo "Respaldo de la BD anterior: $RESPALDO"
fi

# Se eliminan los WAL/SHM viejos para que no se mezclen con la copia.
rm -f "$DESTINO-wal" "$DESTINO-shm"
cp "$ORIGEN" "$DESTINO"

echo "BD de demostración instalada en $DESTINO"
python3 - "$DESTINO" <<'PY'
import sqlite3, sys
c = sqlite3.connect(sys.argv[1])
filas = c.execute("select status, count(*) from jobs group by status").fetchall()
print("ofertas:", ", ".join(f"{n} {s}" for s, n in filas) or "vacía")
c.close()
PY
