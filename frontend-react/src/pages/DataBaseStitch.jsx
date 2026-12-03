import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

const TABLAS = [
  { id: 'diagrama', label: 'Diagrama', icon: 'account_tree' },
  { id: 'flujos', label: 'Flujos', icon: 'account_tree' },
  { id: 'tablas', label: 'Tablas', icon: 'table_view' },
  { id: 'consultas', label: 'Consultas', icon: 'terminal' },
];

const EJEMPLOS = [
  { titulo: 'Publicadas por distrito', sql: "SELECT district, COUNT(*) AS n FROM jobs WHERE status = 'published' GROUP BY district ORDER BY n DESC" },
  { titulo: 'Últimos 7 días', sql: "SELECT id, title, created_at FROM jobs WHERE created_at >= datetime('now', 'localtime', '-7 days') ORDER BY created_at DESC LIMIT 50" },
  { titulo: 'Ofertas por estado', sql: "SELECT status, COUNT(*) AS n FROM jobs GROUP BY status ORDER BY n DESC" },
  { titulo: 'Ofertas con descripción', sql: "SELECT id, title, district, status FROM jobs WHERE description IS NOT NULL AND description <> '' ORDER BY created_at DESC LIMIT 30" },
  { titulo: 'Ofertas por fuente', sql: "SELECT source, COUNT(*) AS n FROM jobs GROUP BY source ORDER BY n DESC" },
  { titulo: 'Ofertas pendientes', sql: "SELECT id, title, district, source FROM jobs WHERE status = 'pending' ORDER BY created_at DESC LIMIT 50" },
];

const TABLAS_FUERA = /(users|otps|companies|candidate_profiles|profile_items|photos|applications|saved_jobs|notifications|leads)/i;

const POSICIONES = {
  users: { x: 180, y: 60 },
  otps: { x: 30, y: 430 },
  companies: { x: 180, y: 440 },
  candidate_profiles: { x: 520, y: 60 },
  profile_items: { x: 830, y: 250 },
  photos: { x: 830, y: 590 },
  jobs: { x: 520, y: 400 },
  applications: { x: 880, y: 60 },
  saved_jobs: { x: 880, y: 340 },
  notifications: { x: 180, y: 950 },
  leads: { x: 520, y: 950 },
};

const ANCHO = 215;

const ENLACES = [
  ['otps.user_id', 'users.id', [225, 540, 360, 340]],
  ['companies.user_id', 'users.id', [180, 640, 180, 360]],
  ['candidate_profiles.user_id', 'users.id', [520, 210, 412, 260]],
  ['profile_items.profile_id', 'candidate_profiles.id', [830, 390, 748, 340]],
  ['photos.profile_id', 'candidate_profiles.id', [830, 680, 748, 340]],
  ['jobs.company_id', 'companies.id', [520, 640, 412, 640]],
  ['applications.job_id', 'jobs.id', [880, 180, 756, 760]],
  ['applications.candidate_id', 'users.id', [880, 140, 416, 300]],
  ['saved_jobs.job_id', 'jobs.id', [880, 450, 756, 800]],
  ['saved_jobs.candidate_id', 'users.id', [880, 410, 416, 310]],
  ['notifications.user_id', 'users.id', [180, 1210, 180, 380]],
];

const ALTO_COLUMNAS = 19;
const ALTO_CABECERA = 44;

function altoTabla(columnas) {
  return ALTO_CABECERA + columnas.length * ALTO_COLUMNAS + 10;
}

function Badge({ texto, tipo }) {
  const cls =
    tipo === 'pk'
      ? 'bg-primary-container text-on-primary-container'
      : tipo === 'fk'
        ? 'bg-accent-container-light text-on-accent-container'
        : 'bg-surface-container text-ink-secondary-light';
  return (
    <span className={`px-1.5 py-0.5 rounded font-body-s text-[10px] font-bold ${cls}`}>{texto}</span>
  );
}

function TablaDiagrama({ nombre, columnas, relaciones, onAbrir }) {
  const pos = POSICIONES[nombre] || { x: 0, y: 0 };
  const alto = altoTabla(columnas);
  const origen = relaciones.filter((r) => r.from.startsWith(`${nombre}.`));
  const destinos = relaciones.filter((r) => r.to.startsWith(`${nombre}.`));
  const fks = new Set(origen.map((r) => r.from.split('.')[1]));
  const pks = new Set(columnas.filter((c) => c.pk).map((c) => c.name));

  return (
    <g transform={`translate(${pos.x},${pos.y})`}>
      <rect
        width={ANCHO}
        height={alto}
        rx="10"
        className="fill-surface stroke-black/10"
        style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.06))' }}
      />
      <rect width={ANCHO} height={ALTO_CABECERA} rx="10" className="fill-primary-container" />
      <rect y={ALTO_CABECERA - 8} width={ANCHO} height="8" className="fill-primary-container" />
      <text x="12" y="28" className="fill-on-primary-container font-bold" style={{ fontSize: 14 }}>
        {nombre}
      </text>
      <text x={ANCHO - 12} y="28" textAnchor="end" className="fill-on-primary-container/70" style={{ fontSize: 11 }}>
        {columnas.length} cols
      </text>
      {columnas.map((c, i) => {
        const y = ALTO_CABECERA + 16 + i * ALTO_COLUMNAS;
        const esPk = pks.has(c.name);
        const esFk = fks.has(c.name);
        return (
          <g key={c.name}>
            <text x="12" y={y} style={{ fontSize: 11.5 }} className="fill-ink">
              {c.name}
            </text>
            <text x={ANCHO - 12} y={y} textAnchor="end" style={{ fontSize: 9.5 }} className="fill-ink-secondary-light">
              {c.type}
            </text>
            {esPk && (
              <rect x={ANCHO - 96} y={y - 11} width="26" height="14" rx="4" className="fill-primary" />
            )}
            {esFk && (
              <rect x={ANCHO - 64} y={y - 11} width="26" height="14" rx="4" className="fill-accent" />
            )}
          </g>
        );
      })}
      <g>
        <rect
          x={0}
          y={alto - 20}
          width={ANCHO}
          height="20"
          rx="0"
          className="fill-surface"
        />
        <text x="12" y={alto - 6} style={{ fontSize: 10 }} className="fill-ink-secondary-light">
          {destinos.length + origen.length} relaciones
        </text>
      </g>
      <g onClick={() => onAbrir(nombre)} style={{ cursor: 'pointer' }}>
        <rect width={ANCHO} height={alto} fill="transparent" />
      </g>
    </g>
  );
}

function Diagrama({ schema, onAbrir }) {
  const visibles = new Set(schema.tables.map((t) => t.name));
  const relaciones = schema.relationships.filter(
    (r) => visibles.has(r.from.split('.')[0]) && visibles.has(r.to.split('.')[0])
  );
  const enlaces = ENLACES.filter(
    ([de, a]) => visibles.has(de.split('.')[0]) && visibles.has(a.split('.')[0])
  );
  return (
    <div className="overflow-auto rounded-3xl bg-surface border border-black/10 p-3 sm:p-5">
      <svg viewBox="0 0 1120 1240" className="w-full min-w-[760px] h-auto">
        <defs>
          <marker id="flecha" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className="fill-primary/60" />
          </marker>
        </defs>
        {enlaces.map(([de, a, [x1, y1, x2, y2]]) => (
          <line
            key={`${de}-${a}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#0f766e"
            strokeOpacity="0.45"
            strokeWidth="1.6"
            strokeDasharray="5 4"
            markerEnd="url(#flecha)"
          />
        ))}
        {schema.tables.map((t) => (
          <TablaDiagrama
            key={t.name}
            nombre={t.name}
            columnas={t.columns}
            relaciones={relaciones}
            onAbrir={onAbrir}
          />
        ))}
      </svg>
      <p className="px-2 pb-1 font-body-s text-body-s text-ink-secondary-light">
        Toca una tabla para explorar sus datos. Las flechas discontinuas son las relaciones entre tablas;
        el badge <b>PK</b> es la clave principal y <b>FK</b> la clave foránea.
      </p>
    </div>
  );
}

function Flujo({ titulo, icono, pasos, notas }) {
  return (
    <section className="rounded-3xl bg-surface border border-black/10 p-5 sm:p-6">
      <div className="flex items-center gap-2 mb-4">
        <span className="material-symbols-outlined text-primary">{icono}</span>
        <h3 className="font-headline-m text-title-m font-bold text-ink">{titulo}</h3>
      </div>
      <ol className="relative flex flex-col gap-3 pl-6 border-l-2 border-primary/20">
        {pasos.map((p, i) => (
          <li key={i} className="relative">
            <span className="absolute -left-[31px] top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-on-primary font-bold text-xs">
              {i + 1}
            </span>
            <div className="rounded-2xl bg-surface border border-black/10 p-3">
              <p className="font-body-m text-body-m font-semibold text-ink">{p.titulo}</p>
              <p className="font-body-s text-body-s text-ink-secondary-light mt-0.5">{p.texto}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {p.tablas.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded-full bg-surface-container font-body-s text-[11px] font-semibold text-ink-secondary-light">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ol>
      {notas && <p className="mt-3 font-body-s text-body-s text-ink-secondary-light">{notas}</p>}
    </section>
  );
}

function TablasTab({ schema, tabla, setTabla, datos, setDatos, limit, setLimit, offset, setOffset, error, setError }) {
  const seleccionada = schema.tables.find((t) => t.name === tabla) || schema.tables[0];

  const cargarTabla = useCallback(
    async (nombre, lim = limit, off = offset) => {
      setTabla(nombre);
      setError('');
      try {
        const r = await fetch(`/db/tables/${encodeURIComponent(nombre)}/data?limit=${lim}&offset=${off}`);
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || 'Error al leer la tabla');
        setDatos(await r.json());
      } catch (e) {
        setError(e.message);
        setDatos(null);
      }
    },
    [limit, offset, setTabla, setDatos, setError]
  );

  useEffect(() => {
    if (seleccionada) cargarTabla(seleccionada.name, limit, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seleccionada?.name]);

  useEffect(() => {
    if (seleccionada) cargarTabla(seleccionada.name, limit, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limit]);

  const cambiar = (n) => cargarTabla(n, limit, 0);
  const siguiente = () => cargarTabla(seleccionada?.name, limit, offset + limit);
  const anterior = () => cargarTabla(seleccionada?.name, limit, Math.max(0, offset - limit));

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
        {schema.tables.map((t) => (
          <button
            key={t.name}
            onClick={() => cambiar(t.name)}
            className={`text-left rounded-2xl border p-3 transition ${
              tabla === t.name
                ? 'border-primary bg-primary-container/40'
                : 'border-black/10 bg-surface hover:border-primary/40'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-body-m text-ink truncate">{t.name}</span>
              <span className="shrink-0 rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-bold text-ink-secondary-light">
                {t.rows}
              </span>
            </div>
            <p className="mt-1 truncate font-body-s text-[11px] text-ink-secondary-light">
              {t.columns.map((c) => c.name).join(', ').slice(0, 90)}
            </p>
          </button>
        ))}
      </div>

      <div className="rounded-3xl bg-surface border border-black/10 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-headline-s text-title-s font-bold text-ink">{seleccionada?.name}</h3>
            <p className="font-body-s text-body-s text-ink-secondary-light">
              {seleccionada?.rows} filas · {seleccionada?.columns.length} columnas
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="font-body-s text-body-s text-ink-secondary-light">Filas</label>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="rounded-xl border border-black/10 bg-surface px-2 py-1.5 text-sm text-ink"
            >
              {[25, 50, 100].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <button onClick={anterior} disabled={offset === 0} className="rounded-xl border border-black/10 px-3 py-1.5 text-sm font-semibold text-ink disabled:opacity-40">
              ←
            </button>
            <button onClick={siguiente} className="rounded-xl border border-black/10 px-3 py-1.5 text-sm font-semibold text-ink">
              →
            </button>
          </div>
        </div>

        {error && <p className="mt-3 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {datos && (
          <div className="mt-3 overflow-auto max-h-[560px] rounded-2xl border border-black/10">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 bg-surface">
                <tr>
                  {datos.columns.map((c) => (
                    <th key={c} className="sticky top-0 bg-surface px-3 py-2 font-body-s text-[11px] font-bold uppercase tracking-wide text-ink-secondary-light">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {datos.rows.length === 0 && (
                  <tr>
                    <td className="px-3 py-6 text-center text-sm text-ink-secondary-light" colSpan={datos.columns.length}>
                      La tabla está vacía.
                    </td>
                  </tr>
                )}
                {datos.rows.map((f, i) => (
                  <tr key={i} className="border-t border-black/5 hover:bg-surface/60">
                    {datos.columns.map((c) => {
                      const v = f[c];
                      const txt = v === null || v === undefined ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v);
                      return (
                        <td key={c} className="max-w-[280px] truncate px-3 py-1.5 font-body-s text-body-s text-ink" title={txt}>
                          {txt}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 font-body-s text-[11px] text-ink-secondary-light">
          Solo la tabla jobs: ofertas de trabajo. Las tablas de cuentas quedan fuera de esta vista.
        </p>
      </div>
    </div>
  );
}

function ConsultasTab({ ejecutar, resultado, error, setSql, sql, corriendo }) {
  const columnas = resultado?.columns || [];
  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <div className="space-y-3">
        <div className="rounded-3xl bg-surface border border-black/10 p-4">
          <h3 className="font-headline-s text-title-s font-bold text-ink">Ejemplos</h3>
          <p className="mt-1 font-body-s text-body-s text-ink-secondary-light">
            Selecciona una y ábrela en el editor. Solo lectura, máximo 200 filas.
          </p>
          <ul className="mt-3 space-y-2">
            {EJEMPLOS.map((e, i) => (
              <li key={i}>
                <button
                  onClick={() => setSql(e.sql)}
                  className="w-full rounded-xl border border-black/10 px-3 py-2 text-left font-body-s text-[12px] text-ink-secondary-light transition hover:border-primary/40 hover:text-ink"
                >
                  {e.titulo}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl bg-surface border border-black/10 p-4">
          <h3 className="font-headline-s text-title-s font-bold text-ink">Límites</h3>
          <ul className="mt-2 space-y-1.5 font-body-s text-body-s text-ink-secondary-light">
            <li>· Solo SELECT/WITH</li>
            <li>· Sin escritura ni borrado</li>
            <li>· Máximo 200 filas</li>
            <li>· Timeout de 4 segundos</li>
            <li>· Solo la tabla jobs</li>
          </ul>
        </div>
      </div>

      <div className="rounded-3xl bg-surface border border-black/10 p-4 sm:p-5">
        <label className="font-body-s text-body-s font-bold text-ink">Consulta SQL</label>
        <textarea
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          spellCheck={false}
          rows={6}
          placeholder="SELECT title, district, status FROM jobs ORDER BY created_at DESC LIMIT 10;"
          className="mt-2 w-full rounded-2xl border border-black/10 bg-surface p-3 font-mono text-[12.5px] leading-relaxed text-ink outline-none focus:border-primary"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            onClick={ejecutar}
            disabled={corriendo || !sql.trim()}
            className="rounded-2xl bg-primary px-4 py-2 text-sm font-bold text-on-primary disabled:opacity-40"
          >
            {corriendo ? 'Ejecutando…' : 'Ejecutar'}
          </button>
          <span className="font-body-s text-[11px] text-ink-secondary-light">
            Terminal: sqlite3 · PrácticaPE · solo lectura
          </span>
        </div>

        {error && <p className="mt-3 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {resultado && (
          <div className="mt-3">
            <p className="font-body-s text-body-s text-ink-secondary-light">
              {resultado.rows_returned} fila(s) devueltos
              {resultado.truncated ? ' (truncado en 200)' : ''}
            </p>
            <div className="mt-2 overflow-auto max-h-[420px] rounded-2xl border border-black/10">
              <table className="w-full border-collapse text-left">
                <thead className="sticky top-0 bg-surface">
                  <tr>
                    {columnas.map((c) => (
                      <th key={c} className="sticky top-0 bg-surface px-3 py-2 font-body-s text-[11px] font-bold uppercase tracking-wide text-ink-secondary-light">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {resultado.rows.map((f, i) => (
                    <tr key={i} className="border-t border-black/5 hover:bg-surface/60">
                      {columnas.map((c) => {
                        const v = f[c];
                        const txt = v === null || v === undefined ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v);
                        return (
                          <td key={c} className="max-w-[280px] truncate px-3 py-1.5 font-body-s text-body-s text-ink" title={txt}>
                            {txt}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function DataBaseStitch() {
  const [tab, setTab] = useState('diagrama');
  const [schema, setSchema] = useState(null);
  const [errorSchema, setErrorSchema] = useState('');
  const [tabla, setTabla] = useState('jobs');
  const [datos, setDatos] = useState(null);
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState('');
  const [sql, setSql] = useState(EJEMPLOS[0].sql);
  const [resultado, setResultado] = useState(null);
  const [errorQ, setErrorQ] = useState('');
  const [corriendo, setCorriendo] = useState(false);

  const cargarSchema = useCallback(async () => {
    try {
      const r = await fetch('/db/schema');
      if (!r.ok) throw new Error('No se pudo leer el esquema');
      const datos = await r.json();
      datos.tables = datos.tables.filter((t) => t.name === 'jobs' && (t.rows ?? 0) > 0);
      setSchema(datos);
      setErrorSchema('');
    } catch (e) {
      setErrorSchema(e.message);
    }
  }, []);

  useEffect(() => {
    cargarSchema();
  }, [cargarSchema]);

  const ejecutar = useCallback(async () => {
    setCorriendo(true);
    setErrorQ('');
    if (TABLAS_FUERA.test(sql)) {
      setErrorQ('Solo puedes consultar la tabla jobs: ofertas de trabajo.');
      setResultado(null);
      setCorriendo(false);
      return;
    }
    try {
      const r = await fetch('/db/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql }),
      });
      const datosQ = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(datosQ.detail || 'Error en la consulta');
      setResultado(datosQ);
    } catch (e) {
      setErrorQ(e.message);
      setResultado(null);
    } finally {
      setCorriendo(false);
    }
  }, [sql]);

  const abrirTabla = (nombre) => {
    setTab('tablas');
    setTabla(nombre);
    setOffset(0);
  };

  const tabs = useMemo(() => TABLAS, []);

  const totalTablas = schema ? schema.tables.length : 0;

  return (
    <div className="stitch-root" style={{ background: '#FAF9F4', minHeight: '100vh' }}>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-body-s text-body-s font-semibold uppercase tracking-widest text-primary">PrácticaPE · datos</p>
            <h1 className="font-headline-l text-title-l font-bold text-ink">Base de datos</h1>
            <p className="mt-1 max-w-2xl font-body-m text-body-m text-ink-secondary-light">
              La tabla de ofertas, sus columnas y las consultas que se pueden hacer sobre la base real de
              la plataforma. En solo lectura.
            </p>
          </div>
          <Link to="/" className="rounded-2xl border border-black/10 px-4 py-2 text-sm font-semibold text-ink hover:border-primary/40">
            ← Inicio
          </Link>
        </header>

        <div className="mt-5 grid gap-2 sm:grid-cols-3">
          {[
            { icon: 'lock', t: 'Solo lectura', d: 'No se puede insertar, borrar ni modificar nada.' },
            { icon: 'schema', t: `${totalTablas} ${totalTablas === 1 ? 'tabla' : 'tablas'} con datos`, d: 'Ofertas de trabajo: columnas, filas y consultas.' },
            { icon: 'query_stats', t: 'Consultas propias', d: 'Escribe SQL SELECT y lo ejecuta en la base real.' },
          ].map((c) => (
            <div key={c.t} className="flex items-start gap-2.5 rounded-2xl bg-surface border border-black/10 px-4 py-3">
              <span className="material-symbols-outlined text-primary text-lg mt-0.5">{c.icon}</span>
              <div>
                <p className="font-bold text-body-s text-ink">{c.t}</p>
                <p className="text-body-s text-body-s text-ink-secondary-light leading-snug">{c.d}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-bold transition ${
                tab === t.id
                  ? 'bg-primary text-on-primary'
                  : 'border border-black/10 bg-surface text-ink hover:border-primary/40'
              }`}
            >
              <span className="material-symbols-outlined text-base">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          {errorSchema && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{errorSchema}</p>}
          {!schema && !errorSchema && <p className="py-10 text-center text-body-m text-ink-secondary-light">Cargando el esquema…</p>}

          {schema && tab === 'diagrama' && (
            <div className="space-y-3">
              <Diagrama schema={schema} onAbrir={abrirTabla} />
            </div>
          )}

          {schema && tab === 'flujos' && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Flujo
                titulo="Explorar ofertas"
                icono="search"
                pasos={[
                  { titulo: 'Busca y filtra', texto: 'Usa el catálogo, el mapa o la base de datos para encontrar ofertas por cargo, empresa o distrito.', tablas: ['jobs'] },
                  { titulo: 'Revisa el detalle', texto: 'Cada publicación muestra descripción, modalidad y ubicación.', tablas: ['jobs'] },
                  { titulo: 'Explora el mapa', texto: 'Ubica las vacantes por distrito y decide con dónde empezar.', tablas: ['jobs'] },
                ]}
              />
              <Flujo
                titulo="Publicar un empleo"
                icono="publish"
                pasos={[
                  { titulo: 'El empleo entra en cola', texto: 'Puede crearse a mano o por scraping: queda pendiente para moderar.', tablas: ['jobs'] },
                  { titulo: 'Moderación', texto: 'El administrador revisa y aprueba o rechaza el aviso.', tablas: ['jobs'] },
                  { titulo: 'Vitalicio en el catálogo', texto: 'Publicado aparece en /ofertas y el mapa.', tablas: ['jobs'] },
                ]}
                notas="La columna source distingue manual de web; source_url evita duplicados."
              />
              <Flujo
                titulo="Filtros y mapa"
                icono="filter_alt"
                pasos={[
                  { titulo: 'Filtra la lista', texto: 'Combina estado, modalidad, distrito o rango de salario para reducir las opciones.', tablas: ['jobs'] },
                  { titulo: 'Ubica las vacantes', texto: 'El mapa muestra las ofertas publicadas por su dirección o distrito.', tablas: ['jobs'] },
                  { titulo: 'Abre la publicación', texto: 'Toca un pin para ver los detalles y volver al catálogo.', tablas: ['jobs'] },
                ]}
              />
              <Flujo
                titulo="Ingesta por scraping"
                icono="downloading"
                pasos={[
                  { titulo: 'El recolector busca', texto: 'Visita las fuentes, normaliza URLs canónicas y deduplica.', tablas: ['jobs'] },
                  { titulo: 'Inserción en base', texto: 'Cada oferta nueva se inserta con status pendiente y su URL de origen.', tablas: ['jobs'] },
                  { titulo: 'Moderación y publicación', texto: 'Al aprobarse, cambia a published y pasa a la portada.', tablas: ['jobs'] },
                ]}
                notas="Toda la corrida queda en /scraping con logs y resultados."
              />
            </div>
          )}

          {schema && tab === 'tablas' && (
            <TablasTab
              schema={schema}
              tabla={tabla}
              setTabla={setTabla}
              datos={datos}
              setDatos={setDatos}
              limit={limit}
              setLimit={setLimit}
              offset={offset}
              setOffset={setOffset}
              error={error}
              setError={setError}
            />
          )}

          {schema && tab === 'consultas' && (
            <ConsultasTab
              ejecutar={ejecutar}
              resultado={resultado}
              error={errorQ}
              setSql={setSql}
              sql={sql}
              corriendo={corriendo}
            />
          )}
        </div>
      </div>
    </div>
  );
}