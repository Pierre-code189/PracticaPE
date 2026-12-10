// Sistema visual del rediseño aprobado (dic-2026) — compartido por las páginas reales.
// Paleta literal + helpers de normalización de datos scrapeados + header/footer.
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

export const C = {
  fondo: '#FAF9F4', tinta: '#14201B', tinta2: '#5A6B63', esmeralda: '#0E7C66',
  esmeraldaHover: '#0A5C4D', contenedor: '#D7F0E7', ambar: '#E8A13A',
  ambarCont: '#FBEBCB', borde: '#E3E0D5', blanco: '#FFFFFF', banda: '#F1EFE6',
};
export const H = { fontFamily: "'Plus Jakarta Sans', sans-serif" };
export const B = { fontFamily: "'Inter', sans-serif" };

export function tituloLimpio(t, maxLen = 80) {
  let s = String(t || '').replace(/\s+/g, ' ').trim();
  s = s.replace(/\s*\/\s*(Piura|Sullana|Paita|Talara|Máncora|Catacaos|Castilla)(,\s*\w+)?\s*$/i, '');
  if (s.length > maxLen) {
    s = s.slice(0, maxLen - 3);
    const corte = s.lastIndexOf(' ');
    if (corte > 40) s = s.slice(0, corte);
    s = s.replace(/[\s,;.:]+$/, '') + '…';
  }
  return s;
}

export function haceCuando(iso) {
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

export function fuenteDominio(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

export function salarioLimpio(s) {
  if (!s) return '';
  const crudo = String(s);
  let num;
  if (/,\d{2}$/.test(crudo.replace(/[^\d.,]/g, ''))) {
    num = parseFloat(crudo.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.'));
  } else {
    num = parseFloat(crudo.replace(/[^\d.]/g, '').replace(/,/g, ''));
  }
  if (!isFinite(num) || num < 200 || num > 50000) return '';
  return `S/ ${num.toLocaleString('es-PE', { maximumFractionDigits: 0 })}/mes`;
}

export const MODALIDAD = { presencial: 'Presencial', remoto: 'Remoto', hibrido: 'Híbrido' };

export function descripcionParrafos(desc, titulo) {
  const lineas = String(desc || '').split(/\n+/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const out = [];
  for (const l of lineas) {
    const limpio = tituloLimpio(l, 200);
    if (titulo && limpio.replace(/…$/, '') === tituloLimpio(titulo).replace(/…$/, '')) continue;
    if (/^fuente\s*:/i.test(l)) continue;
    if (out.length && out[out.length - 1] === limpio) continue;
    out.push(limpio);
  }
  return out.slice(0, 12);
}

export function Logo({ size = 8, text = 17 }) {
  return (
    <a href="/" className="flex items-center gap-2">
      <div className="flex items-center justify-center rounded-lg" style={{ width: size * 4, height: size * 4, background: C.esmeralda }}>
        <svg width={size * 2} height={size * 2} viewBox="0 0 16 16" fill="none">
          <path d="M8 1.5L14.5 8 8 14.5 1.5 8z" stroke="#FAF9F4" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="8" cy="8" r="1.6" fill={C.ambar} />
        </svg>
      </div>
      <span className="font-extrabold tracking-tight" style={{ ...H, fontSize: text }}>
        Práctica<span style={{ color: C.esmeralda }}>PE</span>
      </span>
    </a>
  );
}

export function Encabezado({ activo = '' }) {
  const enlaces = [['/ofertas', 'Ofertas'], ['/mapa', 'Mapa'], ['/empresas', 'Empresas'], ['/guias', 'Guías']];
  return (
    <header className="sticky top-0 z-50 border-b backdrop-blur"
      style={{ background: 'rgba(250,249,244,.92)', borderColor: C.borde }}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 md:px-6">
        <Logo />
        <nav className="hidden items-center gap-6 text-[14px] font-semibold md:flex" style={B}>
          {enlaces.map(([href, label]) => (
            <a key={href} href={href} className="transition-colors hover:text-[#0E7C66]"
              style={{ color: activo === href ? C.tinta : C.tinta2, fontWeight: activo === href ? 700 : 600 }}>
              {label}
            </a>
          ))}
        </nav>
        <a href="/ofertas"
          className="rounded-full px-4 py-2 text-[14px] font-bold text-white transition-colors hover:brightness-110"
          style={{ ...H, background: C.esmeralda }}>
          Ver ofertas
        </a>
      </div>
    </header>
  );
}

export function Pie() {
  return (
    <footer className="border-t" style={{ background: C.banda, borderColor: C.borde }}>
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-12 md:grid-cols-4 md:px-6">
        <div>
          <Logo size={7} text={16} />
          <p className="mt-3 text-[13px] leading-relaxed" style={{ ...B, color: C.tinta2 }}>
            El punto de encuentro entre el talento joven de Piura y las empresas
            que necesitan practicantes.
          </p>
        </div>
        <div>
          <h4 className="text-[13px] font-bold uppercase tracking-wider" style={{ ...H, color: C.tinta }}>Explora</h4>
          <ul className="mt-3 space-y-2 text-[14px]" style={{ ...B, color: C.tinta2 }}>
            <li><a href="/ofertas" className="hover:text-[#0E7C66]">Ofertas</a></li>
            <li><a href="/mapa" className="hover:text-[#0E7C66]">Mapa</a></li>
            <li><a href="/empresas" className="hover:text-[#0E7C66]">Empresas</a></li>
            <li><a href="/guias" className="hover:text-[#0E7C66]">Guías</a></li>
          </ul>
        </div>
        <div>
          <h4 className="text-[13px] font-bold uppercase tracking-wider" style={{ ...H, color: C.tinta }}>Legal</h4>
          <ul className="mt-3 space-y-2 text-[14px]" style={{ ...B, color: C.tinta2 }}>
            <li><a href="/terminos" className="hover:text-[#0E7C66]">Términos</a></li>
            <li><a href="/privacidad" className="hover:text-[#0E7C66]">Privacidad</a></li>
            <li><a href="/reclamaciones" className="hover:text-[#0E7C66]">Libro de reclamaciones</a></li>
          </ul>
        </div>
        <div>
          <h4 className="text-[13px] font-bold uppercase tracking-wider" style={{ ...H, color: C.tinta }}>Conócenos</h4>
          <ul className="mt-3 space-y-2 text-[14px]" style={{ ...B, color: C.tinta2 }}>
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
  );
}

export function TarjetaOferta({ job }) {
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
          <span className="inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-semibold"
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

// Contador de ofertas activas — dato real para portadas de sección.
export function useTotalOfertas() {
  const { data } = useQuery({
    queryKey: ['total-ofertas'],
    queryFn: () => api.jobs({ limit: 1 }),
    staleTime: 120_000,
  });
  return data?.total ?? 0;
}
