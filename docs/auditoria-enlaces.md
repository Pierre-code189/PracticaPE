# Auditoría de enlaces — PrácticaPE

Fecha: 10 de diciembre de 2026
Sitio auditado: https://practicape.apioai.online (frontend React servido por FastAPI)
Entorno de prueba: servidor de desarrollo en http://localhost:5175, con la misma API de producción
Herramienta: Playwright, Chromium headless

## Método

1. Visita de las 12 rutas internas (`/`, `/ofertas`, `/oferta/:id`, `/mapa`, `/empresas`, `/guias`, `/contacto`, `/terminos`, `/privacidad`, `/reclamaciones`, `/scraping`, `/basedatos`), con recorrido de scroll para cargar contenido diferido.
2. Extracción de todos los elementos `a[href]` de cada página.
3. Enlaces internos: cada URL única se abre y se comprueba que responda 200 y no muestre los textos de error del sitio ("Esta página no existe." o "Esta oferta ya no está disponible"). Los enlaces a la misma página con ancla se verificaron contra el `id` destino.
4. Enlaces externos: `HEAD` con timeout de 10 s. Cuando el servidor responde 403 por protección anti-bot, se repite la comprobación con navegación real en Chromium.
5. Elementos no-enlace: barrido de `span`/`div` con `cursor-pointer`, `data-path`, `hover:text-primary`, `hover:underline` o `target="_blank"` y sin `href`.
6. Paginación de `/ofertas`: se recorrieron las 7 páginas para llegar a las 83 ofertas y se verificó cada detalle por separado.
7. Mapa: se comprobó el enlace "Ver oferta" que se genera al pulsar un pin y se comparó el conjunto de ids del mapa con los detalles ya verificados.

## Resultado

- 253 anchors en las 12 rutas (después de las reparaciones).
- 94 URLs internas únicas: 11 rutas estáticas y 83 detalles de oferta.
- 83 de 83 detalles de oferta responden 200 y no muestran error. La ruta `/oferta/49` no existe entre las ofertas publicadas, pero tampoco aparece como enlace en ninguna página.
- 24 enlaces externos únicos: 24 de 24 abren correctamente en navegador real (200).
- 81 pines del mapa; los 81 ids coinciden con los detalles verificados.
- 0 enlaces internos en 404 o en la página de 404.

## Rotos encontrados y reparados

| # | Página | Texto | href original | Problema | Acción tomada |
|---|--------|-------|---------------|----------|---------------|
| 1 | /contacto | Agendar reunión de convenio | sin href (span con `data-path="alianzas-institucionales"`) | Parecía un botón pero no llevaba a ningún lado | Convertido en `<a href="#contact-form">`; se verificó que el clic lleva al formulario de contacto |
| 2 | /contacto | Abrir chat de WhatsApp | sin href (span con `target="_blank"`) | El número de WhatsApp es un placeholder (`[número de WhatsApp]`), no hay destino real | Eliminado el span; la tarjeta conserva el nombre, el placeholder y el horario |
| 3 | /contacto | [correo institucional] | sin href (span con `text-primary hover:underline`) | Parecía un enlace de correo, pero no hay dirección | Se retiró el estilo de enlace; queda como texto sin formato de enlace |
| 4 | /contacto | Cómo llegar | sin href (span con `target="_blank"` e icono `open_in_new`) | No había URL de mapa y el icono indicaba enlace externo | Convertido en `<a href="https://www.google.com/maps/dir/?api=1&destination=Av.%20Ramon%20Mujica,%20San%20Eduardo,%20Piura,%20Peru">`, usando la dirección ya presente en `data-location` de la tarjeta; verificado con HEAD (200) |
| 5 | /privacidad | Ver aviso de cookies → | sin href (span con `hover:underline`) | La sección de cookies existe en la misma página | Convertido en `<a href="#seccion-8">`; se verificó el desplazamiento a la sección "Uso de cookies" |
| 6 | /guias | Inicio (migas de pan) | `/`, correcto, pero con `data-path="ofertas"` | Metadato inconsistente: el enlace va al inicio, no a ofertas | Corregido `data-path` a `inicio`; el enlace no cambió y seguía siendo válido |

Los puntos 1 a 5 eran enlaces muertos o aparentes. El punto 6 no era un enlace roto: era una inconsistencia de metadato.

## Enlaces revisados y correctos

- Navegación y pie de página: `/`, `/ofertas`, `/mapa`, `/empresas`, `/guias`, `/contacto`, `/terminos`, `/privacidad`, `/reclamaciones`, `/scraping`, `/basedatos`.
- 83 detalles de oferta: `/oferta/6` a `/oferta/89`, sin `/oferta/49`. Todos responden 200.
- Enlaces generados dinámicamente: el mapa tiene 81 pines y todos sus ids están entre los detalles verificados; al pulsar un pin el enlace "Ver oferta" apunta a `/oferta/6` en la prueba, que abre correctamente.
- 24 enlaces a Computrabajo (pe.computrabajo.com): 24 de 24 abren en navegador real.
- 1 enlace externo nuevo añadido en /contacto (Google Maps, indicación de cómo llegar): `HEAD` 200.

## Lo que no reparé y por qué

- Datos de contacto en marcador: `[correo institucional]` y `[número de WhatsApp]` siguen como texto. No existe una dirección real ni un número en el código; rellenarlos sería inventar datos. Cuando se tengan, el correo debe enlazar con `mailto:` y el WhatsApp con `https://wa.me/<número>`.
- Canal WhatsApp: al no haber número se eliminó el enlace en lugar de dejar un botón que no hace nada.
- Enlaces externos a Computrabajo: el `HEAD` devuelve 403 por protección anti-bot, no porque el recurso no exista. No se modificaron porque el navegador abre los 24 correctamente.
- `/scraping` y `/basedatos`: solo llevan un enlace ("← Volver" y "← Inicio") por ser páginas de herramienta sin navegación global. No son rotos.
- No se crearon páginas nuevas, no se tocó el backend y no se hizo build ni deploy, según la indicación.

## Notas de método

- Los 403 del `HEAD` en Computrabajo son un falso positivo del método; se resolvieron con navegación real en Chromium.
- Los enlaces internos se verificaron contra el servidor de desarrollo, que usa la misma API de producción. El despliegue real no se ejecutó.