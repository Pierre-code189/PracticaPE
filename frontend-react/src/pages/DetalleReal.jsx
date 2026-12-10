// Detalle de oferta REAL — datos de /jobs/:id. Sin datos de plantilla.
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import {
  C, H, B, Encabezado, Pie, tituloLimpio, haceCuando, fuenteDominio,
  salarioLimpio, descripcionParrafos, MODALIDAD,
} from '../components/ui.jsx';

export default function DetalleReal() {
  const { id } = useParams();
  const { data: job, isLoading, error } = useQuery({
    queryKey: ['job', id],
    queryFn: () => api.job(id),
    retry: false,
  });

  const fuente = job ? fuenteDominio(job.source_url) : '';
  const sueldo = job ? salarioLimpio(job.salary) : '';
  const parrafos = job ? descripcionParrafos(job.description, job.title) : [];

  return (
    <div style={{ ...B, background: C.fondo, color: C.tinta }} className="min-h-screen">
      <Encabezado />
      <main className="mx-auto max-w-[1200px] px-4 py-10 md:px-6">

        {isLoading && (
          <div className="animate-pulse">
            <div className="h-4 w-64 rounded" style={{ background: C.banda }} />
            <div className="mt-6 h-10 w-3/4 rounded" style={{ background: C.banda }} />
            <div className="mt-8 h-64 rounded-2xl" style={{ background: C.banda }} />
          </div>
        )}

        {error && (
          <div className="mx-auto max-w-[560px] rounded-2xl border border-dashed p-10 text-center"
            style={{ borderColor: C.borde }}>
            <h1 className="text-[22px] font-extrabold" style={H}>Esta oferta ya no está disponible</h1>
            <p className="mt-2 text-[15px]" style={{ color: C.tinta2 }}>
              Puede que el anuncio original se haya cerrado o que el enlace esté incompleto.
            </p>
            <a href="/ofertas"
              className="mt-6 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-[15px] font-bold text-white hover:brightness-110"
              style={{ ...H, background: C.esmeralda }}>
              Ver todas las ofertas
            </a>
          </div>
        )}

        {job && (
          <>
            <nav className="mb-6 flex flex-wrap items-center gap-2 text-[13px]" style={{ color: C.tinta2 }}>
              <a href="/" className="hover:text-[#0E7C66]">Inicio</a>
              <span style={{ color: C.borde }}>›</span>
              <a href="/ofertas" className="hover:text-[#0E7C66]">Ofertas</a>
              {job.district && (<><span style={{ color: C.borde }}>›</span><span>{job.district}</span></>)}
            </nav>

            <div className="grid gap-8 lg:grid-cols-12">
              {/* columna principal */}
              <div className="min-w-0 lg:col-span-8">
                <h1 className="text-[28px] font-extrabold leading-tight tracking-tight md:text-[36px]"
                  style={{ ...H, color: C.tinta, textWrap: 'balance' }}>
                  {tituloLimpio(job.title, 200)}
                </h1>
                <div className="mt-4 flex flex-wrap items-center gap-2" style={B}>
                  {job.district && (
                    <span className="rounded-full px-3 py-1 text-[13px] font-semibold"
                      style={{ background: C.contenedor, color: C.esmeraldaHover }}>
                      {job.district}
                    </span>
                  )}
                  {job.modality && (
                    <span className="rounded-full px-3 py-1 text-[13px] font-medium"
                      style={{ background: C.banda, color: C.tinta2 }}>
                      {MODALIDAD[job.modality] || job.modality}
                    </span>
                  )}
                  {sueldo && (
                    <span className="rounded-full px-3 py-1 text-[13px] font-bold tabular-nums"
                      style={{ background: C.ambarCont, color: '#8a5a10' }}>
                      {sueldo}
                    </span>
                  )}
                  <span className="text-[13px]" style={{ color: C.tinta2 }}>
                    {haceCuando(job.created_at)}
                  </span>
                </div>

                <div className="mt-8 rounded-2xl bg-white p-6 md:p-8"
                  style={{ border: `1px solid ${C.borde}`, boxShadow: '0 1px 2px rgba(20,32,27,.04)' }}>
                  <h2 className="text-[13px] font-bold uppercase tracking-wider" style={{ ...H, color: C.tinta2 }}>
                    El anuncio
                  </h2>
                  <div className="mt-4 space-y-4 text-[15px] leading-relaxed" style={{ color: '#33413A' }}>
                    {parrafos.length > 0 ? parrafos.map((p, i) => <p key={i}>{p}</p>) : (
                      <p style={{ color: C.tinta2 }}>
                        El anuncio original no incluye descripción. Revisa los detalles en la fuente.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* aside de acción */}
              <aside className="lg:col-span-4">
                <div className="rounded-2xl p-6 lg:sticky lg:top-24"
                  style={{ background: C.tinta, boxShadow: '0 14px 40px rgba(20,32,27,.18)' }}>
                  <h3 className="text-[18px] font-extrabold leading-snug" style={{ ...H, color: '#FAF9F4' }}>
                    ¿Te interesa esta oferta?
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed" style={{ color: '#C7D4CE' }}>
                    Esta vacante la publicamos como anuncio externo. Postula directo en la
                    fuente original — sin cuentas intermedias ni formularios de por medio.
                  </p>
                  {job.source_url && (
                    <a href={job.source_url} target="_blank" rel="noopener noreferrer nofollow"
                      className="mt-5 flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-[15px] font-bold transition-all hover:brightness-110 active:scale-[.98]"
                      style={{ ...H, background: C.esmeralda, color: '#fff' }}>
                      Postular en {fuente || 'la fuente'}
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                        <path d="M7 17L17 7M9 7h8v8" />
                      </svg>
                    </a>
                  )}
                  <dl className="mt-6 space-y-3 border-t pt-5 text-[13px]" style={{ borderColor: 'rgba(255,255,255,.12)' }}>
                    {job.city && (
                      <div className="flex justify-between gap-3">
                        <dt style={{ color: '#9DB3AA' }}>Ciudad</dt>
                        <dd className="font-semibold text-right" style={{ color: '#EAF4EF' }}>{job.city}</dd>
                      </div>
                    )}
                    {job.positions > 0 && (
                      <div className="flex justify-between gap-3">
                        <dt style={{ color: '#9DB3AA' }}>Vacantes</dt>
                        <dd className="font-semibold" style={{ color: '#EAF4EF' }}>{job.positions}</dd>
                      </div>
                    )}
                    {fuente && (
                      <div className="flex justify-between gap-3">
                        <dt style={{ color: '#9DB3AA' }}>Fuente</dt>
                        <dd className="font-semibold" style={{ color: '#EAF4EF' }}>{fuente}</dd>
                      </div>
                    )}
                  </dl>
                </div>

                <p className="mt-4 px-2 text-[12px] leading-relaxed" style={{ color: C.tinta2 }}>
                  PrácticaPE recopila anuncios públicos. Si es la empresa dueña de esta
                  vacante y quieres modificarlo o retirarlo,{' '}
                  <a href="/contacto" className="font-semibold hover:underline" style={{ color: C.esmeralda }}>
                    escríbenos
                  </a>.
                </p>
              </aside>
            </div>
          </>
        )}
      </main>
      <Pie />
    </div>
  );
}
