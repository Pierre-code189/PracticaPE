// Home v2 — rediseño editorial con datos reales de la API.
// Principios: nada inventado (cifras, empresas, logos salen de endpoints),
// una sola jerarquía de CTA, español directo, composición asimétrica.
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

// ---- normalización de datos scrapeados -------------------------------------

function tituloLimpio(t) {
  let s = String(t || '').replace(/\s+/g, ' ').trim();
  // los scrapeados suelen traer "/ Piura" o "/ Piura, Piura" al final
  s = s.replace(/\s*\/\s*(Piura|Sullana|Paita|Talara|Máncora|Catacaos|Castilla)(,\s*\w+)?\s*$/i, '');
  if (s.length > 70) {
    s = s.slice(0, 67);
    const corte = s.lastIndexOf(' ');
    if (corte > 40) s = s.slice(0, corte);
    s = s.replace(/[\s,;.:]+$/, '') + '…';
  }
  return s;
}

function haceCuando(iso) {
  if (!iso) return '';
  const ms = Date.now() - new Date(iso).getTime();
  if (!isFinite(ms) || ms < 0) return 'hoy';
  const min = Math.floor(ms / 60000);
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'ayer';
  if (d < 30) return `hace ${d} días`;
  const m = Math.floor(d / 30);
  return `hace ${m} ${m === 1 ? 'mes' : 'meses'}`;
}

function fuenteDominio(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

function salarioLimpio(s) {
  if (!s) return '';
  const crudo = String(s);
  // formato peruano: miles con coma, decimales con punto ("S/ 1,000.00")
  let num;
  if (/,\d{2}$/.test(crudo.replace(/[^\d.,]/g, ''))) {
    num = parseFloat(crudo.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.'));
  } else {
    num = parseFloat(crudo.replace(/[^\d.]/g, '').replace(/,/g, ''));
  }
  if (!isFinite(num) || num < 200 || num > 50000) return ''; // fuera de rango creíble = no mostrar
  return `S/ ${num.toLocaleString('es-PE', { maximumFractionDigits: 0 })}/mes`;
}

const MODALIDAD = { presencial: 'Presencial', remoto: 'Remoto', hibrido: 'Híbrido' };

// ---- paleta literal (evita tokens que a veces no resuelven) -----------------
const C = {
  fondo: '#FAF9F4', tinta: '#14201B', tinta2: '#5A6B63', esmeralda: '#0E7C66',
  esmeraldaHover: '#0A5C4D', contenedor: '#D7F0E7', ambar: '#E8A13A',
  ambarCont: '#FBEBCB', borde: '#E3E0D5', blanco: '#FFFFFF',
};
const H = { fontFamily: "'Plus Jakarta Sans', sans-serif" };
const B = { fontFamily: "'Inter', sans-serif" };

// ---- componentes internos ---------------------------------------------------

function TarjetaOferta({ job }) {
  const fuente = fuenteDominio(job.source_url);
  const sueldo = salarioLimpio(job.salary);
  return (
    <article className="flex flex-col rounded-2xl bg-white p-5 transition-all duration-200 hover:-translate-y-0.5"
      style={{ border: `1px solid ${C.borde}`, boxShadow: '0 1px 2px rgba(20,32,27,.04), 0 6px 18px rgba(20,32,27,.05)' }}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[16px] font-bold leading-snug" style={{ ...H, color: C.tinta }}>
          <a href={`/oferta/${job.id}`} className="transition-colors hover:text-[#0E7C66]">
            {tituloLimpio(job.title)}
          </a>
        </h3>
        {sueldo && (
          <span className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-bold tabular-nums"
            style={{ ...B, background: C.ambarCont, color: '#8a5a10' }}>
            {sueldo}
          </span>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5" style={B}>
        {job.district && (
          <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold"
            style={{ background: C.contenedor, color: C.esmeraldaHover }}>
            {job.district}
          </span>
        )}
        {job.modality && (
          <span className="inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-medium"
            style={{ background: '#F1EFE6', color: C.tinta2 }}>
            {MODALIDAD[job.modality] || job.modality}
          </span>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between border-t pt-3 text-[12px]"
        style={{ ...B, borderColor: '#EEECE2', color: '#4E5C54' }}>
        <span>{haceCuando(job.created_at)}</span>
        {fuente && (
          <a href={job.source_url} target="_blank" rel="noopener noreferrer nofollow"
            className="inline-flex items-center gap-1 font-semibold transition-colors hover:underline"
            style={{ color: C.esmeralda }}>
            {fuente}
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M7 17L17 7M9 7h8v8" />
            </svg>
          </a>
        )}
      </div>
    </article>
  );
}

function Paso({ n, titulo, texto }) {
  return (
    <div className="flex gap-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold"
        style={{ ...H, background: C.tinta, color: '#FAF9F4' }}>
        {n}
      </div>
      <div>
        <h3 className="text-[17px] font-bold" style={{ ...H, color: C.tinta }}>{titulo}</h3>
        <p className="mt-1 text-[14px] leading-relaxed" style={{ ...B, color: C.tinta2 }}>{texto}</p>
      </div>
    </div>
  );
}

// ---- página -----------------------------------------------------------------

export default function HomeRedesign() {
  const hoy = new Date().toLocaleDateString('es-PE', { day: 'numeric', month: 'long' });

  const { data: ofertasData, isLoading } = useQuery({
    queryKey: ['home-ofertas'],
    queryFn: () => api.jobs({ limit: 6 }),
    staleTime: 60_000,
  });

  const total = ofertasData?.total ?? 0;
  const ofertas = ofertasData?.items ?? [];

  return (
    <div style={{ ...B, background: C.fondo, color: C.tinta }} className="min-h-screen">
      {/* ===== header ===== */}
      <header className="sticky top-0 z-50 border-b backdrop-blur"
        style={{ background: 'rgba(250,249,244,.92)', borderColor: C.borde }}>
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 md:px-6">
          <a href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{ background: C.esmeralda }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 1.5L14.5 8 8 14.5 1.5 8z" stroke="#FAF9F4" strokeWidth="1.8" strokeLinejoin="round" />
                <circle cx="8" cy="8" r="1.6" fill={C.ambar} />
              </svg>
            </div>
            <span className="text-[17px] font-extrabold tracking-tight" style={H}>
              Práctica<span style={{ color: C.esmeralda }}>PE</span>
            </span>
          </a>
          <nav className="hidden items-center gap-6 text-[14px] font-semibold md:flex" style={B}>
            <a href="/ofertas" className="transition-colors hover:text-[#0E7C66]" style={{ color: C.tinta }}>Ofertas</a>
            <a href="/mapa" className="transition-colors hover:text-[#0E7C66]" style={{ color: C.tinta2 }}>Mapa</a>
            <a href="/empresas" className="transition-colors hover:text-[#0E7C66]" style={{ color: C.tinta2 }}>Empresas</a>
            <a href="/guias" className="transition-colors hover:text-[#0E7C66]" style={{ color: C.tinta2 }}>Guías</a>
          </nav>
          <a href="/ofertas"
            className="rounded-full px-4 py-2 text-[14px] font-bold text-white transition-colors hover:brightness-110"
            style={{ ...H, background: C.esmeralda }}>
            Ver ofertas
          </a>
        </div>
      </header>

      {/* ===== hero ===== */}
      <section className="mx-auto max-w-[1200px] px-4 pb-14 pt-12 md:px-6 md:pb-20 md:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* columna texto */}
          <div className="min-w-0 lg:col-span-7">
            <p className="mb-4 inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.08em]"
              style={{ ...B, color: C.tinta2 }}>
              <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: C.ambar }} />
              Piura · Perú
            </p>
            <h1 className="text-[38px] font-extrabold leading-[1.05] tracking-tight md:text-[52px]"
              style={{ ...H, color: C.tinta, textWrap: 'balance' }}>
              Las <span style={{ color: C.esmeralda }}>prácticas y chambas</span> de Piura, reunidas en un solo lugar.
            </h1>
            <p className="mt-5 max-w-[520px] text-[17px] leading-relaxed" style={{ color: C.tinta2 }}>
              Recogemos cada día las vacantes que empresas e instituciones ya publican
              en internet y las ordenamos por distrito y modalidad. Tú solo eliges
              dónde postular.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="/ofertas"
                className="inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-[15px] font-bold text-white shadow-lg transition-all hover:brightness-110 active:scale-[.98]"
                style={{ ...H, background: C.esmeralda, boxShadow: '0 6px 18px rgba(14,124,102,.28)' }}>
                Explorar {total > 0 ? `${total} ofertas` : 'las ofertas'}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </a>
              <a href="/contacto"
                className="inline-flex items-center gap-2 rounded-xl border-[1.5px] px-6 py-3.5 text-[15px] font-bold transition-colors hover:bg-white"
                style={{ ...H, borderColor: C.tinta, color: C.tinta }}>
                Soy empresa
              </a>
            </div>
          </div>

          {/* columna pizarra de ofertas reales */}
          <div className="min-w-0 lg:col-span-5">
            <div className="rounded-2xl p-1.5" style={{ background: C.tinta, boxShadow: '0 14px 40px rgba(20,32,27,.18)' }}>
              <div className="rounded-xl p-5" style={{ background: '#1E2B25' }}>
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ ...B, color: '#9DB3AA' }}>
                    Últimas publicadas
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ ...B, color: '#4FC3A7' }}>
                    <span className="inline-block h-2 w-2 rounded-full" style={{ background: '#4FC3A7' }} />
                    {total > 0 ? `${total} activas` : ''}
                  </span>
                </div>
                <div className="space-y-3">
                  {(isLoading ? Array.from({ length: 4 }) : ofertas.slice(0, 4)).map((j, i) => (
                    <div key={j?.id || i} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5"
                      style={{ background: 'rgba(255,255,255,.05)' }}>
                      {j ? (
                        <>
                          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold" style={{ ...B, color: '#EAF4EF' }}>
                            {tituloLimpio(j.title)}
                          </span>
                          <span className="shrink-0 text-[11px]" style={{ ...B, color: '#9DB3AA' }}>
                            {j.district}
                          </span>
                        </>
                      ) : (
                        <span className="h-3 w-3/4 animate-pulse rounded" style={{ background: 'rgba(255,255,255,.12)' }} />
                      )}
                    </div>
                  ))}
                </div>
                <a href="/ofertas" className="mt-4 block text-center text-[13px] font-bold transition-colors hover:brightness-125"
                  style={{ ...B, color: '#4FC3A7' }}>
                  Ver el tablero completo →
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== cómo funciona (honesto, del agregador) ===== */}
      <section className="border-y" style={{ background: '#F1EFE6', borderColor: C.borde }}>
        <div className="mx-auto max-w-[1200px] px-4 py-14 md:px-6">
          <h2 className="text-[26px] font-extrabold tracking-tight md:text-[30px]" style={{ ...H, color: C.tinta }}>
            Cómo funciona
          </h2>
          <p className="mt-2 max-w-[560px] text-[15px]" style={{ color: C.tinta2 }}>
            PrácticaPE no es un tablón donde cada empresa repite su aviso: es un
            recolector que mantiene las ofertas de Piura en un solo lugar.
          </p>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            <Paso n="1" titulo="Recolectamos"
              texto="Un buscador recorre bolsas de empleo y páginas de empresas todos los días y guarda cada vacante nueva con su fuente original." />
            <Paso n="2" titulo="Ordenamos"
              texto="Cada oferta queda clasificada por distrito, modalidad y sueldo, lista para revisarse de un vistazo y en el mapa." />
            <Paso n="3" titulo="Postulas en la fuente"
              texto="Te llevamos al anuncio original para que postules directamente, sin intermediarios ni cuentas intermedias." />
          </div>
        </div>
      </section>

      {/* ===== últimas ofertas reales ===== */}
      <section className="mx-auto max-w-[1200px] px-4 py-14 md:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-[26px] font-extrabold tracking-tight md:text-[30px]" style={{ ...H, color: C.tinta }}>
              Últimas ofertas
            </h2>
            <p className="mt-1 text-[15px]" style={{ color: C.tinta2 }}>
              {total > 0 ? `${total} vacantes activas, revisadas y enlazadas a su anuncio original.` : 'Cargando ofertas reales…'}
            </p>
          </div>
          <a href="/ofertas" className="hidden whitespace-nowrap text-[14px] font-bold hover:underline sm:block"
            style={{ ...H, color: C.esmeralda }}>
            Ver todas →
          </a>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(isLoading ? Array.from({ length: 6 }) : ofertas).map((j, i) =>
            j ? <TarjetaOferta key={j.id} job={j} /> : (
              <div key={i} className="h-44 animate-pulse rounded-2xl" style={{ background: '#F1EFE6' }} />
            )
          )}
        </div>
        {ofertas.length === 0 && !isLoading && (
          <div className="rounded-2xl border border-dashed p-10 text-center" style={{ borderColor: C.borde }}>
            <p className="text-[15px]" style={{ color: C.tinta2 }}>
              Ahora mismo no hay ofertas que mostrar. Vuelve en unas horas: el recolector pasa a diario.
            </p>
          </div>
        )}
      </section>

      {/* ===== CTA empresas ===== */}
      <section className="mx-auto max-w-[1200px] px-4 pb-20 md:px-6">
        <div className="relative overflow-hidden rounded-3xl px-6 py-12 md:px-12"
          style={{ background: C.tinta, boxShadow: '0 16px 48px rgba(20,32,27,.22)' }}>
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-30"
            style={{ background: `radial-gradient(circle, ${C.esmeralda} 0%, transparent 70%)` }} />
          <div className="pointer-events-none absolute -bottom-28 -left-16 h-64 w-64 rounded-full opacity-20"
            style={{ background: `radial-gradient(circle, ${C.ambar} 0%, transparent 70%)` }} />
          <div className="relative max-w-[640px]">
            <h2 className="text-[26px] font-extrabold leading-tight tracking-tight text-[#FAF9F4] md:text-[32px]" style={H}>
              ¿Tu empresa busca practicantes en Piura?
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-[#C7D4CE]">
              Tu vacante aparece junto a las demás ofertas de la región, visible para
              estudiantes y egresados de la UNP, UDEP, UTP, Zegel y SENATI.
              Escríbenos y la publicamos contigo.
            </p>
            <a href="/contacto"
              className="mt-7 inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-[15px] font-bold transition-all hover:brightness-110 active:scale-[.98]"
              style={{ ...H, background: C.ambar, color: '#14201B' }}>
              Anunciar mi vacante
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </a>
          </div>
        </div>
      </section>

      {/* ===== footer ===== */}
      <footer className="border-t" style={{ background: '#F1EFE6', borderColor: C.borde }}>
        <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-12 md:grid-cols-4 md:px-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: C.esmeralda }}>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <path d="M8 1.5L14.5 8 8 14.5 1.5 8z" stroke="#FAF9F4" strokeWidth="1.8" strokeLinejoin="round" />
                  <circle cx="8" cy="8" r="1.6" fill={C.ambar} />
                </svg>
              </div>
              <span className="text-[16px] font-extrabold tracking-tight" style={H}>
                Práctica<span style={{ color: C.esmeralda }}>PE</span>
              </span>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed" style={{ color: C.tinta2 }}>
              El punto de encuentro entre el talento joven de Piura y las empresas
              que necesitan practicantes.
            </p>
          </div>
          <div>
            <h4 className="text-[13px] font-bold uppercase tracking-wider" style={{ ...H, color: C.tinta }}>Explora</h4>
            <ul className="mt-3 space-y-2 text-[14px]" style={{ color: C.tinta2 }}>
              <li><a href="/ofertas" className="hover:text-[#0E7C66]">Ofertas</a></li>
              <li><a href="/mapa" className="hover:text-[#0E7C66]">Mapa</a></li>
              <li><a href="/empresas" className="hover:text-[#0E7C66]">Empresas</a></li>
              <li><a href="/guias" className="hover:text-[#0E7C66]">Guías</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-[13px] font-bold uppercase tracking-wider" style={{ ...H, color: C.tinta }}>Legal</h4>
            <ul className="mt-3 space-y-2 text-[14px]" style={{ color: C.tinta2 }}>
              <li><a href="/terminos" className="hover:text-[#0E7C66]">Términos</a></li>
              <li><a href="/privacidad" className="hover:text-[#0E7C66]">Privacidad</a></li>
              <li><a href="/reclamaciones" className="hover:text-[#0E7C66]">Libro de reclamaciones</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-[13px] font-bold uppercase tracking-wider" style={{ ...H, color: C.tinta }}>Conócenos</h4>
            <ul className="mt-3 space-y-2 text-[14px]" style={{ color: C.tinta2 }}>
              <li><a href="/contacto" className="hover:text-[#0E7C66]">Contacto</a></li>
              <li><a href="/basedatos" className="hover:text-[#0E7C66]">Base de datos</a></li>
              <li><a href="/scraping" className="hover:text-[#0E7C66]">Recolector</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t px-4 py-5 text-center text-[12px] md:px-6" style={{ ...B, borderColor: C.borde, color: C.tinta2 }}>
          PrácticaPE · Piura, Perú · {new Date().getFullYear()}
        </div>
      </footer>
    </div>
  );
}
