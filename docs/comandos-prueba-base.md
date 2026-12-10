# Comandos para probar la base de datos de PrácticaPE

Fecha: 10 de diciembre de 2026
Base: PostgreSQL en Supabase. Los datos de conexión están en `secrets/supabase.env` (variable `PRACTICAPE_DB`). No escribir la contraseña en ningún documento ni captura.

Hay dos formas de probar el contenido: por la API pública (no necesita claves) y por SQL directo (necesita la cadena de conexión).

---

## 1. Probar por la API (recomendado, sin credenciales)

Desde el Símbolo del sistema de la laptop. Devuelven JSON con datos reales del sitio.

```bat
:: Conteo total de ofertas activas (debe decir "total":83)
curl https://practicape.apioai.online/jobs?limit=1

:: Primeras 5 ofertas con su titulo y distrito
curl https://practicape.apioai.online/jobs?limit=5

:: Buscar por texto (ejemplo: contabilidad)
curl "https://practicape.apioai.online/jobs?q=contabilidad"

:: Filtrar por distrito (ejemplo: Sullana)
curl "https://practicape.apioai.online/jobs?district=Sullana"

:: Distritos con ofertas disponibles
curl https://practicape.apioai.online/jobs/districts

:: Estado de las fuentes de datos
curl https://practicape.apioai.online/jobs/sources

:: Pines del mapa (debe devolver 81 items)
curl https://practicape.apioai.online/jobs/map

:: Detalle de una oferta (cambiar 89 por cualquier id valido)
curl https://practicape.apioai.online/jobs/89
```

Probar el formulario de contacto (llega un correo a giancordova9@gmail.com):

```bat
curl -X POST https://practicape.apioai.online/intake -H "Content-Type: application/json" -d "{\"name\":\"Prueba de la laptop\",\"email\":\"mi-correo@ejemplo.pe\",\"phone\":\"999999999\",\"message\":\"Mensaje de prueba enviado desde la laptop.\",\"type\":\"contact\"}"
```

Debe responder `{"ok":true,"lead_id":N}`. El mensaje queda guardado en la tabla `leads` y llega por correo.

---

## 2. Probar por SQL directo (psql)

Conectarse una sola vez y ejecutar las consultas:

```bat
set PRACTICAPE_DB=postgresql://postgres:[CONTRASEÑA]@db.[PROYECTO].supabase.co:5432/postgres
psql "%PRACTICAPE_DB%"
```

Dentro de psql, las consultas de verificación (todas probadas, con su resultado esperado):

```sql
-- Cuántas ofertas hay publicadas (esperado: 83)
SELECT count(*) FROM jobs WHERE status = 'published';

-- Ofertas por distrito, de mayor a menor
SELECT district, count(*) AS ofertas
FROM jobs WHERE status = 'published'
GROUP BY district ORDER BY ofertas DESC;

-- Cuántas hay por estado (published / draft / pending)
SELECT status, count(*) FROM jobs GROUP BY status;

-- Últimas 10 ofertas publicadas
SELECT id, title, district, created_at::date
FROM jobs WHERE status = 'published'
ORDER BY created_at DESC LIMIT 10;

-- Empresas registradas y si están verificadas
SELECT id, name, sector, is_verified FROM companies ORDER BY id;

-- Usuarios por rol (candidate / business / admin)
SELECT role, count(*) FROM users GROUP BY role;

-- Mensajes del formulario de contacto
SELECT id, name, email, type, status, created_at
FROM leads ORDER BY id DESC;

-- Mensajes nuevos sin atender
SELECT count(*) FROM leads WHERE status = 'new';

-- Oferta con más visitas
SELECT id, title, views FROM jobs ORDER BY views DESC LIMIT 3;

-- Postulaciones guardadas por los candidatos
SELECT count(*) FROM applications;
```

---

## 3. Salir y limpiar

```sql
-- Borrar un mensaje de prueba (usar el lead_id que devolvió el POST)
DELETE FROM leads WHERE id = N AND name = 'Prueba de la laptop';
```

`\q` sale de psql.

---

## Resultados reales verificados el 2026-12-10

- 83 ofertas publicadas (de 168 registradas en total).
- Distritos con más ofertas: Piura 60, Paita 8, Sullana 6, Castilla 4, La Huaca 1.
- Fuente única: `web` (83 publicadas, 0 borrador, 0 pendiente).
- Empresas: Demo Market SAC y Café Centro (sin verificar).
- Usuarios: 12 candidatos, 5 empresas, 2 administradores.
- Tabla `leads`: 0 mensajes (la base está limpia; cada nuevo mensaje también llega por correo).
