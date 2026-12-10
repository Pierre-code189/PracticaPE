# PrácticaPE

Plataforma peruana de prácticas preprofesionales y primer empleo en Piura. Reúne en un solo
lugar las ofertas reales de la región, con buscador, mapa, páginas para empresas y formulario
de contacto con aviso por correo.

**Sitio en producción:** https://practicape.apioai.online

> **Código dividido en dos repos desde el 2026-11-24.** Este repo queda como *referencia*
> (despliegue en el VPS y vista de conjunto); los cambios nuevos van en:
> - **[PracticaPE-Backend](https://github.com/Pierre-code189/PracticaPE-Backend)** — API FastAPI,
>   recolección y base de datos.
> - **[PracticaPE-Frontend](https://github.com/Pierre-code189/PracticaPE-Frontend)** — React + JSX +
>   Tailwind (`frontend-react/`).

---

## Estado actual (diciembre 2026)

- **Frontend rediseñado y desplegado:** home e interiores (Ofertas, Detalle, Mapa, Empresas)
  reconstruidos con datos reales de la API; navegación y pie unificados en las 10 páginas.
- **Auditoría de enlaces completa:** 253 enlaces en 12 rutas, 0 internos rotos; los 83 detalles
  de oferta verificados uno por uno; 24 enlaces externos a Computrabajo abren en navegador
  (el 403 de `HEAD` es anti-bot, no enlace roto). Reporte: `docs/auditoria-enlaces.md`.
- **Formulario de contacto funcional:** guarda el mensaje en la tabla `leads` y envía un aviso
  por Gmail a `LEAD_NOTIFY_EMAIL` (probado de punta a punta el 2026-12-10).
- **Datos reales en producción:** 83 ofertas publicadas (de 168 registradas), Piura 60,
  Paita 8, Sullana 6, Castilla 4; 12 candidatos, 5 cuentas de empresa, 2 administradores.
- QA móvil a 390 px sin desbordes en 6 páginas; `index.html` servido con `Cache-Control:
  no-cache` para que cada build llegue a los visitantes.

Últimos commits: `7605f01` (index sin caché), `5511885` (correo del formulario + privacidad),
`aad8d7f` (enlaces muertos), `3e641e0` (interiores con datos reales), `205f0b4` (rediseño del
home). Para volver atrás: `git revert <hash>` + `npm run build`.

---

## Stack

| Capa | Tecnología |
|------|------------|
| Frontend | React + Vite 8 + Tailwind (`frontend-react/`) |
| Backend | FastAPI + SQLAlchemy 2 (Python 3.12+) |
| Base de datos | PostgreSQL en Supabase (producción) · SQLite (demo/desarrollo) |
| Correo | API de Gmail con OAuth (sin coste) o SMTP |
| Servidor | VPS Ubuntu 24.04 · systemd + Nginx · dominio `practicape.apioai.online` |
| Diseño | Google Stitch: `.stitch/DESIGN.md` y `designs/*.html` como fuente |

Proyecto Stitch `16989794354844657044`, design system `assets/145e3a73db4a45a1906045fca09873b9`
(la sección 6 de `.stitch/DESIGN.md` es el bloque que va en cada prompt de Stitch).

---

## Estructura del repo

```
practicape/
├── backend/               # API FastAPI (app/) + scripts + tests
│   ├── app/
│   │   ├── core/          # config.py (variables de entorno), database, limiter
│   │   ├── routers/       # jobs, auth, companies, public, business, admin, scraping...
│   │   ├── services/      # mailer.py (OTP y aviso de leads), recolector
│   │   └── models.py
│   ├── scripts/           # create_admin.py, migraciones
│   └── requirements.txt
├── frontend-react/        # proyecto React (código fuente)
│   ├── src/pages/         # HomeRedesign, OfertasReal, DetalleReal, MapaReal,
│   │                      # EmpresasReal, ContactoStitch, GuiasStitch, legales
│   ├── src/components/    # ui.jsx: Encabezado, Pie, TarjetaOferta, helpers compartidos
│   └── vite.config.js     # proxy /jobs y /intake para desarrollo
├── frontend-dist/         # build generado (npm run build) — lo que sirve la API
├── scripts/               # run_collector.py, e2e_api.py, servir.sh, usar_bd_demo.sh
├── docs/                  # auditoría de enlaces, comandos de prueba, informes
├── secrets/               # supabase.env (NUNCA se sube al repo)
├── data/                  # base SQLite local si no se configura PRACTICAPE_DB
└── practicape-demo.db     # copia demo sin datos personales (225 KB)
```

---

## Guía de levantamiento

### 1. Requisitos

- Python 3.12+ y `pip`
- Node.js 20+ y `npm`
- Opcional: Docker (`docker compose up -d --build`) o PostgreSQL/Supabase para la base en la nube

### 2. Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  ·  Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt

# Modo mínimo: base SQLite local, sin correo
uvicorn app.main:app --port 8000
```

Con eso la API responde en `http://127.0.0.1:8000` (health en `/health`, ofertas en `/jobs`).

### 3. Frontend

```bash
cd frontend-react
npm install
npm run dev        # http://localhost:5173, con proxy /jobs y /intake al backend
```

El proxy de `vite.config.js` apunta por defecto a producción para trabajar con datos reales;
cambiar a `http://127.0.0.1:8000` para probar contra un backend local.

### 4. Base de datos

- **Demo incluida:** `practicape-demo.db` (225 KB) trae 99 ofertas (83 publicadas, 15
  pendientes, 1 rechazada), 2 empresas y los 19 usuarios con roles. Antes de publicarla se
  retiraron credenciales, leads, postulaciones y datos personales: **no permite iniciar sesión**.
  - **Docker:** `docker compose up -d --build` la carga sola en el volumen la primera vez
    (`DEMO_DB=1`); si el volumen ya existe, no la sobrescribe.
  - **Local/VPS:** `bash scripts/usar_bd_demo.sh` respalda la base actual y copia la demo.
- **Producción (Supabase):** definir la cadena en `PRACTICAPE_DB`
  (el valor real vive en `secrets/supabase.env`, nunca en el repo).
- **Administrador:** `backend/scripts/create_admin.py`.

### 5. Variables de entorno del backend

| Variable | Uso | Por defecto |
|----------|-----|-------------|
| `PRACTICAPE_DB` | Cadena de conexión (SQLite o PostgreSQL) | SQLite en `data/` |
| `PRACTICAPE_FRONTEND_DIR` | Carpeta del build del frontend | `../frontend-dist` |
| `PRACTICAPE_DATA_DIR` | Datos locales del recolector | `data/` |
| `MAIL_BACKEND` | `none` · `smtp` · `gmail` | `none` |
| `GMAIL_TOKEN_PATH` | Token OAuth de Gmail (para OTP y avisos) | — |
| `LEAD_NOTIFY_EMAIL` | Correo que recibe los mensajes del formulario | — |
| `OTP_DEV_CODE` | `1` muestra el código OTP en la respuesta (solo desarrollo) | `0` |
| `SCRAPER_TOKEN` | Token del recolector | — |
| `PUBLIC_BASE_URL` | URL pública para enlaces del correo | — |

### 6. Recolección de ofertas

```bash
python scripts/run_collector.py
```

---

## API principal

| Método y ruta | Descripción |
|---------------|-------------|
| `GET /jobs` | Ofertas publicadas. Parámetros: `q`, `district`, `modality`, `limit`, `offset` |
| `GET /jobs/:id` | Detalle de una oferta |
| `GET /jobs/districts` | Distritos con ofertas |
| `GET /jobs/map` | Pines con coordenadas (81) |
| `GET /jobs/sources` | Estado de las fuentes |
| `POST /intake` | Formulario de contacto → tabla `leads` + correo de aviso |
| `GET /health` | Estado del servicio |

## Cómo probar el contenido

- **Por API (sin claves):** los comandos `curl` están en `docs/comandos-prueba-base.md`.
- **Por SQL:** las consultas de verificación (conteos, distritos, leads, usuarios) también
  están en ese documento.
- **De punta a punta:** `POST /intake` con un mensaje de prueba → llega correo a
  `LEAD_NOTIFY_EMAIL` → limpiar con `DELETE FROM leads WHERE id = N;`.

## Verificación por capas

1. **Contrato** de pantallas (RF/RNF) contra los endpoints — `docs/CONTRATO.md`.
2. **API:** pytest + suite de seguridad + E2E de requisitos (`scripts/e2e_api.py`).
3. **Navegador:** clics reales por página, 0 errores de consola, responsive 360/780/1024.
4. **Consistencia:** todo dato visible sale de la API; nada de contadores ni tarjetas inventadas.
5. **Tests del frontend:** `cd frontend-react && npm test -- --run`.

## Despliegue (VPS)

1. `git pull` en `/root/proyectos/practicape`.
2. Frontend: `cd frontend-react && npm run build` (genera `frontend-dist/`).
3. Backend: `sudo systemctl restart practicape` (solo si cambió código Python).
4. Verificar: `curl https://practicape.apioai.online/health`.

El servicio `practicape` corre con uvicorn en `127.0.0.1:8002` y Nginx publica el dominio.
Rollback: `git revert <hash>` + rebuild.

## Documentación relacionada

- `docs/comandos-prueba-base.md` — comandos para probar base y API.
- `docs/auditoria-enlaces.md` — auditoría completa de enlaces (2026-12-10).
- `docs/GUIA-DEMOSTRACION.md` — recorrido de demostración.
- `docs/ESTADO_2026-11-24.md` — estado en la separación de repos.
- `docs/informe-pruebas-operacion/` — informe de pruebas de operación.
- `.stitch/DESIGN.md` — design system (paleta crema/esmeralda, tipografía).

## Notas de seguridad

- `secrets/` y cualquier credencial no se suben al repositorio.
- Los usuarios de la base demo no permiten iniciar sesión (credenciales retiradas al publicarla).
- El formulario aplica límite de frecuencia (anti-spam) y el correo de aviso nunca rompe la
  respuesta al usuario.
