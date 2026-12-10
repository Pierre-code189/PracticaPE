// Ofertas REALES — búsqueda, filtros y paginación contra /jobs.
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { C, H, B, Encabezado, Pie, TarjetaOferta, MODALIDAD } from '../components/ui.jsx';

const POR_PAGINA = 12;

export default function OfertasReal() {
  const [q, setQ] = useState('');
  const [qEnvio, setQEnvio] = useState('');
  const [distrito, setDistrito] = useState('');
  const [modalidad, setModalidad] = useState('');
  const [offset, setOffset] = useState(0);

  // búsqueda con 350 ms de debounce
  const onBusca = (v) => {
    setQ(v);
    window.clearTimeout(window.__ppDebounce);
    window.__ppDebounce = window.setTimeout(() => { setQEnvio(v); setOffset(0); }, 350);
  };
  const cambiaFiltro = (fn) => (e) => { fn(e.target.value); setOffset(0); };

  const { data: distritosData } = useQuery({
    queryKey: ['distritos'], queryFn: () => api.districts(), staleTime: 300_000,
  });
  const distritos = (distritosData?.districts || []).sort((a, b) => a.localeCompare(b, 'es'));

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['ofertas', qEnvio, distrito, modalidad, offset],
    queryFn: () => api.jobs({ q: qEnvio, district: distrito, modality: modalidad, limit: POR_PAGINA, offset }),
    placeholderData: (prev) => prev,
  });

  const total = data?.total ?? 0;
  const items = data?.items ?? [];
  const desde = total === 0 ? 0 : offset + 1;
  const hasta = Math.min(offset + POR_PAGINA, total);
  const hayFiltros = qEnvio || distrito || modalidad;

  return (
    <div style={{ ...B, background: C.fondo, color: C.tinta }} className="min-h-screen">
      <Encabezado activo="/ofertas" />

      <main className="mx-auto max-w-[1200px] px-4 pb-16 pt-10 md:px-6">
        <h1 className="text-[30px] font-extrabold tracking-tight md:text-[36px]" style={{ ...H, color: C.tinta }}>
          Ofertas en Piura
        </h1>
        <p className="mt-2 max-w-[600px] text-[15px]" style={{ color: C.tinta2 }}>
          {total > 0
            ? `${total} vacantes activas recogidas de bolsas de empleo y páginas de empresas. Cada tarjeta enlaza al anuncio original.`
            : 'Vacantes recogidas de bolsas de empleo y páginas de empresas, enlazadas a su anuncio original.'}
        </p>

        {/* barra de búsqueda y filtros */}
        <div className="mt-8 rounded-2xl bg-white p-4 md:p-5"
          style={{ border: `1px solid ${C.borde}`, boxShadow: '0 1px 2px rgba(20,32,27,.04)' }}>
          <div className="relative">
            <svg className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.tinta2} strokeWidth="2.2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              type="search"
              value={q}
              onChange={(e) => onBusca(e.target.value)}
              placeholder="Buscar por puesto, palabra clave o empresa…"
              className="w-full rounded-xl border-[1.5px] bg-white py-3 pl-11 pr-4 text-[15px] outline-none transition-all focus:border-[#0E7C66]"
              style={{ ...B, borderColor: C.borde, color: C.tinta }}
              aria-label="Buscar ofertas"
            />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <select value={distrito} onChange={cambiaFiltro(setDistrito)} aria-label="Filtrar por distrito"
              className="w-full rounded-xl border-[1.5px] bg-white px-4 py-2.5 text-[14px] font-medium outline-none focus:border-[#0E7C66]"
              style={{ ...B, borderColor: C.borde, color: distrito ? C.tinta : C.tinta2 }}>
              <option value="">Todos los distritos</option>
              {distritos.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select value={modalidad} onChange={cambiaFiltro(setModalidad)} aria-label="Filtrar por modalidad"
              className="w-full rounded-xl border-[1.5px] bg-white px-4 py-2.5 text-[14px] font-medium outline-none focus:border-[#0E7C66]"
              style={{ ...B, borderColor: C.borde, color: modalidad ? C.tinta : C.tinta2 }}>
              <option value="">Toda modalidad</option>
              <option value="presencial">Presencial</option>
              <option value="hibrido">Híbrido</option>
              <option value="remoto">Remoto</option>
            </select>
          </div>
          {hayFiltros && (
            <button type="button" onClick={() => { setQ(''); setQEnvio(''); setDistrito(''); setModalidad(''); setOffset(0); }}
              className="mt-3 text-[13px] font-bold hover:underline" style={{ color: C.esmeralda }}>
              Limpiar filtros ✕
            </button>
          )}
        </div>

        {/* contador */}
        <div className="mt-8 mb-4 flex items-center justify-between" style={B}>
          <p className="text-[14px]" style={{ color: C.tinta2 }}>
            {isLoading ? 'Buscando…' : total > 0
              ? <>Mostrando <strong className="tabular-nums" style={{ color: C.tinta }}>{desde}–{hasta}</strong> de <strong className="tabular-nums" style={{ color: C.tinta }}>{total}</strong> ofertas</>
              : 'Sin resultados'}
          </p>
          {isFetching && !isLoading && <span className="text-[12px]" style={{ color: C.tinta2 }}>actualizando…</span>}
        </div>

        {/* retícula */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(isLoading ? Array.from({ length: 6 }) : items).map((j, i) =>
            j ? <TarjetaOferta key={j.id} job={j} /> : (
              <div key={i} className="h-44 animate-pulse rounded-2xl" style={{ background: C.banda }} />
            )
          )}
        </div>

        {!isLoading && items.length === 0 && (
          <div className="rounded-2xl border border-dashed p-10 text-center" style={{ borderColor: C.borde }}>
            <p className="text-[15px] font-semibold" style={{ color: C.tinta }}>Nada coincide con esos filtros</p>
            <p className="mt-1 text-[14px]" style={{ color: C.tinta2 }}>
              Prueba con otra palabra o quita los filtros: el recolector añade vacantes a diario.
            </p>
          </div>
        )}

        {/* paginación */}
        {total > POR_PAGINA && (
          <nav aria-label="Paginación" className="mt-10 flex items-center justify-between" style={B}>
            <button type="button" disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - POR_PAGINA))}
              className="rounded-xl border-[1.5px] px-5 py-2.5 text-[14px] font-bold transition-colors disabled:opacity-35"
              style={{ borderColor: C.borde, color: offset === 0 ? C.tinta2 : C.tinta }}>
              ← Anterior
            </button>
            <span className="text-[13px] tabular-nums" style={{ color: C.tinta2 }}>
              Página {Math.floor(offset / POR_PAGINA) + 1} de {Math.ceil(total / POR_PAGINA)}
            </span>
            <button type="button" disabled={hasta >= total}
              onClick={() => setOffset(offset + POR_PAGINA)}
              className="rounded-xl border-[1.5px] px-5 py-2.5 text-[14px] font-bold transition-colors disabled:opacity-35"
              style={{ borderColor: C.borde, color: hasta >= total ? C.tinta2 : C.tinta }}>
              Siguiente →
            </button>
          </nav>
        )}
      </main>
      <Pie />
    </div>
  );
}
