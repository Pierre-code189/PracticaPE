// Mapa REAL — los pines salen de /jobs/map (lat/lng reales por distrito).
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { C, H, B, Encabezado, Pie, tituloLimpio, haceCuando, salarioLimpio } from '../components/ui.jsx';

const W = 1000, Hh = 640, PAD = 40;

function proyeccion(items) {
  const conUbicacion = items.filter((j) => Number.isFinite(+j.lat) && Number.isFinite(+j.lng));
  if (conUbicacion.length === 0) return [];
  const lats = conUbicacion.map((j) => +j.lat);
  const lngs = conUbicacion.map((j) => +j.lng);
  const [minLat, maxLat] = [Math.min(...lats), Math.max(...lats)];
  const [minLng, maxLng] = [Math.min(...lngs), Math.max(...lngs)];
  const rangoLat = maxLat - minLat || 0.001;
  const rangoLng = maxLng - minLng || 0.001;
  const escX = (W - PAD * 2) / rangoLng;
  const escY = (Hh - PAD * 2) / rangoLat;
  const esc = Math.min(escX, escY);
  const cx = W / 2, cy = Hh / 2;
  return conUbicacion.map((j) => ({
    ...j,
    x: cx + ((+j.lng - (minLng + maxLng) / 2) * esc),
    y: cy - ((+j.lat - (minLat + maxLat) / 2) * esc),
  }));
}

export default function MapaReal() {
  const [sel, setSel] = useState(null);
  const { data, isLoading } = useQuery({
    queryKey: ['mapa'], queryFn: () => api.jobMap(), staleTime: 120_000,
  });
  const items = data?.items ?? [];
  const puntos = useMemo(() => proyeccion(items), [items]);

  const porDistrito = useMemo(() => {
    const m = {};
    for (const j of items) {
      const d = j.district || 'Sin distrito';
      m[d] = (m[d] || 0) + 1;
    }
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [items]);

  return (
    <div style={{ ...B, background: C.fondo, color: C.tinta }} className="min-h-screen">
      <Encabezado activo="/mapa" />
      <main className="mx-auto max-w-[1200px] px-4 py-10 pb-16 md:px-6">
        <h1 className="text-[30px] font-extrabold tracking-tight md:text-[36px]" style={{ ...H, color: C.tinta }}>
          ¿Dónde están las ofertas?
        </h1>
        <p className="mt-2 max-w-[620px] text-[15px]" style={{ color: C.tinta2 }}>
          {puntos.length > 0
            ? `${puntos.length} vacantes con ubicación de distrito. Toca un punto para ver la oferta.`
            : 'Ubicación por distrito de las vacantes activas. Toca un punto para ver la oferta.'}
        </p>

        {/* tablero */}
        <div className="mt-8 overflow-hidden rounded-2xl bg-white"
          style={{ border: `1px solid ${C.borde}`, boxShadow: '0 1px 2px rgba(20,32,27,.04)' }}>
          {isLoading ? (
            <div className="h-[420px] animate-pulse" style={{ background: C.banda }} />
          ) : puntos.length === 0 ? (
            <div className="p-10 text-center text-[15px]" style={{ color: C.tinta2 }}>
              No hay vacantes con ubicación por ahora.
            </div>
          ) : (
            <div className="relative" style={{ background: '#F7F5EE' }}>
              <svg viewBox={`0 0 ${W} ${Hh}`} className="w-full" role="img" aria-label="Mapa de ofertas por distrito">
                {/* retícula suave */}
                {[0.25, 0.5, 0.75].map((f) => (
                  <g key={f} opacity="0.35">
                    <line x1={W * f} y1={0} x2={W * f} y2={Hh} stroke={C.borde} strokeWidth="1" strokeDasharray="6 8" />
                    <line x1={0} y1={Hh * f} x2={W} y2={Hh * f} stroke={C.borde} strokeWidth="1" strokeDasharray="6 8" />
                  </g>
                ))}
                {puntos.map((j) => (
                  <g key={j.id} transform={`translate(${j.x},${j.y})`} style={{ cursor: 'pointer' }}
                    onClick={() => setSel(j)}>
                    <circle r={sel?.id === j.id ? 15 : 9}
                      fill={sel?.id === j.id ? C.ambar : C.esmeralda}
                      stroke={sel?.id === j.id ? '#231605' : '#FAF9F4'} strokeWidth="2.5"
                      style={{ transition: 'r .15s' }} />
                    {sel?.id === j.id && <circle r="26" fill="none" stroke={C.ambar} strokeWidth="1.5" opacity="0.6" />}
                  </g>
                ))}
                <text x={PAD} y={Hh - 12} fontSize="13" fill={C.tinta2} fontFamily="Inter, sans-serif">
                  Piura y provincias · posiciones por distrito (esquemático, no cartográfico)
                </text>
              </svg>

              {/* ficha del punto seleccionado */}
              {sel && (
                <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-white p-4 md:max-w-[380px]"
                  style={{ border: `1px solid ${C.borde}`, boxShadow: '0 12px 32px rgba(20,32,27,.16)' }}>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-[15px] font-bold leading-snug" style={{ ...H, color: C.tinta }}>
                      {tituloLimpio(sel.title)}
                    </h2>
                    <button type="button" onClick={() => setSel(null)} aria-label="Cerrar"
                      className="shrink-0 rounded-full p-1 hover:bg-[#F1EFE6]" style={{ color: C.tinta2 }}>✕</button>
                  </div>
                  <p className="mt-1 text-[13px]" style={{ color: C.tinta2 }}>
                    {sel.district || 'Sin distrito'} · {haceCuando(sel.created_at)}
                    {salarioLimpio(sel.salary) ? ` · ${salarioLimpio(sel.salary)}` : ''}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <a href={`/oferta/${sel.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-bold text-white hover:brightness-110"
                      style={{ ...H, background: C.esmeralda }}>
                      Ver oferta →
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* distritos con conteo real */}
        {porDistrito.length > 0 && (
          <section className="mt-10">
            <h2 className="text-[18px] font-extrabold" style={{ ...H, color: C.tinta }}>Ofertas por distrito</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {porDistrito.map(([d, n]) => (
                <span key={d} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold"
                  style={{ ...B, border: `1px solid ${C.borde}`, color: C.tinta }}>
                  {d}
                  <span className="rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums"
                    style={{ background: C.contenedor, color: C.esmeraldaHover }}>{n}</span>
                </span>
              ))}
            </div>
          </section>
        )}
      </main>
      <Pie />
    </div>
  );
}
