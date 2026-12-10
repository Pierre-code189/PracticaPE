import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import PublicHeader from './components/PublicHeader';
import StitchInteractions from './components/StitchInteractions';

// Pantallas migradas desde .stitch/designs/ — diseño oficial de Stitch en React.
import HomeRedesign from './pages/HomeRedesign';
import OfertasReal from './pages/OfertasReal';
import DetalleReal from './pages/DetalleReal';
import MapaReal from './pages/MapaReal';
import EmpresasReal from './pages/EmpresasReal';
import GuiasStitch from './pages/GuiasStitch';
import ScrapingStitch from './pages/ScrapingStitch';
import DataBaseStitch from './pages/DataBaseStitch';
import ContactoStitch from './pages/ContactoStitch';
import LibroStitch from './pages/LibroStitch';
import TerminosStitch from './pages/TerminosStitch';
import PrivacidadStitch from './pages/PrivacidadStitch';

import NotFound from './pages/NotFound';

import './index.css';

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } });

// Páginas con header propio (Stitch y páginas rediseñadas). El header público
// solo se usa en el 404.
const RUTAS_STITCH = ['/guias', '/contacto', '/reclamaciones', '/terminos', '/privacidad'];
const RUTAS_CON_HEADER_PROPIO = [...RUTAS_STITCH, '/', '/ofertas', '/mapa', '/empresas',
  '/scraping', '/basedatos'];

function Contenido() {
  const { pathname } = useLocation();
  const esStitch = RUTAS_STITCH.includes(pathname);
  const tieneHeaderPropio = RUTAS_CON_HEADER_PROPIO.includes(pathname) || pathname.startsWith('/oferta/');
  return (
    <>
      {!tieneHeaderPropio && <PublicHeader />}
      <Routes>
        <Route path="/"             element={<HomeRedesign />} />
        <Route path="/ofertas"      element={<OfertasReal />} />
        <Route path="/oferta/:id"   element={<DetalleReal />} />
        <Route path="/mapa"         element={<MapaReal />} />
        <Route path="/empresas"     element={<EmpresasReal />} />
        <Route path="/guias"        element={<GuiasStitch />} />
        <Route path="/scraping"     element={<ScrapingStitch />} />
        <Route path="/basedatos"    element={<DataBaseStitch />} />
        <Route path="/contacto"     element={<ContactoStitch />} />

        <Route path="/reclamaciones" element={<LibroStitch />} />
        <Route path="/terminos"     element={<TerminosStitch />} />
        <Route path="/privacidad"   element={<PrivacidadStitch />} />
        <Route path="*"             element={<NotFound />} />
      </Routes>
      {esStitch && pathname !== '/' && <StitchInteractions key={pathname} />}
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Contenido />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
