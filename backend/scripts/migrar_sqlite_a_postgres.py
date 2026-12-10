"""Migración SQLite -> Postgres (Supabase) para PracticaPE. Preserva IDs y reinicia secuencias."""
import sqlite3, sys
import psycopg

SQLITE = "/root/proyectos/practicape/data/practicape.db"
PG_URL = sys.argv[1]

ORDER = ["users", "companies", "candidate_profiles", "profile_items", "otps",
         "photos", "jobs", "applications", "saved_jobs", "notifications", "leads"]

src = sqlite3.connect(SQLITE)
src.row_factory = sqlite3.Row
pg = psycopg.connect(PG_URL)
cur = pg.cursor()

# 1) limpiar datos demo de Supabase
cur.execute("TRUNCATE TABLE leads, notifications, saved_jobs, applications, jobs, photos, "
            "profile_items, candidate_profiles, companies, otps, users RESTART IDENTITY CASCADE")
pg.commit()

# 2) comparar columnas sqlite vs postgres
for t in ORDER:
    sq_cols = [r[1] for r in src.execute(f"PRAGMA table_info({t})")]
    cur.execute("""SELECT column_name FROM information_schema.columns
                   WHERE table_schema='public' AND table_name=%s ORDER BY ordinal_position""", (t,))
    pg_cols = [r[0] for r in cur.fetchall()]
    if set(sq_cols) != set(pg_cols):
        print(f"AVISO {t}: sqlite={sq_cols}\n      pg={pg_cols}")
        sys.exit(f"columnas distintas en {t}; abortando")

# 3) copiar
for t in ORDER:
    cur.execute("""SELECT column_name, data_type FROM information_schema.columns
                   WHERE table_schema='public' AND table_name=%s""", (t,))
    types = dict(cur.fetchall())
    rows = src.execute(f"SELECT * FROM {t}").fetchall()
    if not rows:
        print(f"{t}: 0 filas"); continue
    cols = rows[0].keys()

    def conv(col, v):
        if types.get(col) == "boolean" and isinstance(v, int):
            return bool(v)
        return v

    ph = ", ".join(["%s"] * len(cols))
    names = ", ".join(f'"{c}"' for c in cols)
    cur.executemany(f"INSERT INTO {t} ({names}) VALUES ({ph})",
                    [tuple(conv(c, r[c]) for c in cols) for r in rows])
    print(f"{t}: {len(rows)} filas")

# 4) reiniciar secuencias al maximo id
for t in ORDER:
    cur.execute(f"SELECT setval(pg_get_serial_sequence('{t}','id'), COALESCE((SELECT MAX(id) FROM {t}), 1))")
pg.commit()
print("migracion completa")
