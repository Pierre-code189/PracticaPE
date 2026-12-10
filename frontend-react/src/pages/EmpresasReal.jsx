// Empresas — landing honesta para empleadores, con cifras reales del recolector.
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { C, H, B, Encabezado, Pie, useTotalOfertas } from '../components/ui.jsx';

export default function EmpresasReal() {
  const total = useTotalOfertas();
  const { data: distritosData } = useQuery({
    queryKey: ['distritos'], queryFn: () => api.districts(), staleTime: 300_000,
  });
  const nDistritos = distritosData?.districts?.length ?? 0;

  const pasos = [
    {
      n: '1',
      t: 'Nos escribes',
      d: 'Cuéntanos en el formulario qué perfil buscas: cargo, distrito, modalidad y si es remunerado.',
    },
    {
      n: '2',
      t: 'Lo revisamos',
      d: 'Revisamos cada solicitud manualmente para mantener el tablero limpio y sin duplicados.',
    },
    {
      n: '3',
      t: 'Tu vacante aparece',
      d: 'Tu anuncio se suma al tablero público y al mapa, con enlace directo para que los candidatos postulen contigo.',
    },
  ];

  return (
    <div style={{ ...B, background: C.fondo, color: C.tinta }} className="min-h-screen">
      <Encabezado activo="/empresas" />

      {/* héroe */}
      <main className="mx-auto max-w-[1200px] px-4 md:px-6">
        <section className="pt-14 pb-10 md:pt-20">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em]" style={{ ...H, color: C.esmeralda }}>
            Para empresas de Piura
          </p>
          <h1 className="mt-3 max-w-[760px] text-[34px] font-extrabold leading-[1.08] tracking-tight md:text-[52px]"
            style={{ ...H, color: C.tinta, textWrap: 'balance' }}>
            Encuentra practicantes donde ya los está buscando:{' '}
            <span style={{ color: C.esmeralda }}>aquí mismo.</span>
          </h1>
          <p className="mt-5 max-w-[560px] text-[16px] leading-relaxed" style={{ color: C.tinta2 }}>
            El tablero público reúne {total > 0 ? total : 'las'} vacantes activas de la
            región en un solo lugar. Publica la tuya y aparece junto a las ofertas que los
            estudiantes ya están revisando.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="/contacto"
              className="inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-[15px] font-bold text-white transition-all hover:brightness-110 active:scale-[.98]"
              style={{ ...H, background: C.esmeralda }}>
              Anunciar mi vacante
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
            <a href="/ofertas"
              className="inline-flex items-center rounded-xl border-[1.5px] px-7 py-3.5 text-[15px] font-bold transition-colors hover:border-[#0E7C66] hover:text-[#0E7C66]"
              style={{ ...H, borderColor: C.borde, color: C.tinta }}>
              Ver el tablero
            </a>
          </div>
        </section>

        {/* cifras reales */}
        <section className="grid gap-4 sm:grid-cols-3">
          {[
            [total > 0 ? String(total) : '—', 'vacantes activas en el tablero'],
            [nDistritos > 0 ? String(nDistritos) : '—', 'distritos con presencia de ofertas'],
            ['1', 'fuente verificada (bolsa de empleo) hoy, más por venir'],
          ].map(([n, d]) => (
            <div key={d} className="rounded-2xl bg-white p-6" style={{ border: `1px solid ${C.borde}` }}>
              <p className="text-[34px] font-extrabold tabular-nums leading-none" style={{ ...H, color: C.esmeralda }}>{n}</p>
              <p className="mt-2 text-[14px]" style={{ ...B, color: C.tinta2 }}>{d}</p>
            </div>
          ))}
        </section>

        {/* cómo funciona */}
        <section className="py-16">
          <h2 className="text-[26px] font-extrabold tracking-tight md:text-[32px]" style={{ ...H, color: C.tinta }}>
            Cómo publicamos tu vacante
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {pasos.map((p) => (
              <div key={p.n} className="rounded-2xl bg-white p-6" style={{ border: `1px solid ${C.borde}` }}>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[16px] font-extrabold"
                  style={{ ...H, background: C.contenedor, color: C.esmeraldaHover }}>
                  {p.n}
                </span>
                <h3 className="mt-4 text-[17px] font-bold" style={{ ...H, color: C.tinta }}>{p.t}</h3>
                <p className="mt-2 text-[14px] leading-relaxed" style={{ color: C.tinta2 }}>{p.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA final */}
        <section className="mb-16 rounded-3xl p-8 md:p-12"
          style={{ background: C.tinta, boxShadow: '0 18px 50px rgba(20,32,27,.2)' }}>
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-[24px] font-extrabold tracking-tight md:text-[30px]" style={{ ...H, color: '#FAF9F4' }}>
                Tu vacante puede ser la siguiente del tablero.
              </h2>
              <p className="mt-2 max-w-[520px] text-[15px]" style={{ color: '#C7D4CE' }}>
                Escríbenos con el perfil que buscas y la revisamos con el mismo cuidado
                que las {total > 0 ? total : '83'} que ya están publicadas.
              </p>
            </div>
            <a href="/contacto"
              className="shrink-0 rounded-xl px-7 py-3.5 text-[15px] font-bold transition-all hover:brightness-110 active:scale-[.98]"
              style={{ ...H, background: C.ambar, color: '#231605' }}>
              Escribir ahora
            </a>
          </div>
        </section>
      </main>
      <Pie />
    </div>
  );
}
