const ENLACES = [
  { href: '/ofertas', label: 'Ofertas' },
  { href: '/mapa', label: 'Mapa' },
  { href: '/empresas', label: 'Empresas' },
  { href: '/guias', label: 'Guías' },
  { href: '/scraping', label: 'Scraping' },
  { href: '/basedatos', label: 'Base de datos' },
  { href: '/contacto', label: 'Contacto' },
];

export default function PublicHeader() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface-light/95 backdrop-blur-md shadow-[0_1px_8px_rgba(20,32,27,0.06)]">
      <div className="max-w-[1200px] mx-auto px-margin h-16 flex items-center justify-between gap-space-md">
        <a href="/ofertas" className="flex items-center gap-2 group" aria-label="PrácticaPE — Ofertas">
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shadow-[0_2px_8px_rgba(0,97,79,0.24)]">
            <span className="w-4 h-4 rounded-sm border-2 border-on-primary rotate-45 flex items-center justify-center">
              <span className="w-1.5 h-1.5 bg-accent-light rounded-full"></span>
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-headline-s text-headline-s tracking-tight text-ink-light flex items-center">
              Práctica<span className="text-primary">PE</span>
            </span>
            <span className="font-label text-label uppercase tracking-wider text-ink-secondary-light -mt-1">
              Piura
            </span>
          </div>
        </a>

        <nav className="hidden md:flex items-center gap-space-sm" aria-label="Navegación principal">
          {ENLACES.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="font-body-s text-body-s font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low px-space-md py-1.5 rounded-full transition-colors"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <details className="relative md:hidden group">
          <summary className="list-none cursor-pointer flex items-center gap-1 font-label text-label font-bold text-ink-light rounded-full px-space-md py-2 hover:bg-surface-container-low transition-colors [&::-webkit-details-marker]:hidden">
            Menú
            <span className="material-symbols-outlined text-[20px]">menu</span>
          </summary>
          <nav className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-surface border border-black/10 p-2 shadow-xl" aria-label="Menú móvil">
            {ENLACES.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="block rounded-xl px-3 py-2 font-body-s text-body-s font-medium text-on-surface-variant hover:bg-surface-container-low hover:text-ink"
              >
                {l.label}
              </a>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}
