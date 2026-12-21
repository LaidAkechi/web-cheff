# 0005. CSP estricta sin `unsafe-inline`

- Estado: Aceptado
- Fecha: 2026-12-21 · Responsable: DEVOPS (cabeceras) / FULLSTACK (marcado)
- Nota: si se aprueba P-A de review-simplicity (analítica a v2), desaparece la fusión de orígenes de analítica

## Contexto
Es una web estática sin formularios de servidor, pero con enlaces de WhatsApp y JSON-LD, y puede tener contenido editado por personas que no programan. La CSP tiene que valer igual en Cloudflare o Netlify (`_headers`), en hostings sin cabeceras (`<meta>`) y en local (`serve` y `dev`).

## Decisión
- **Una sola fuente**: `deploy/headers.json`. De ahí salen:
  - el `<meta http-equiv="Content-Security-Policy">` de cada página, sin las directivas que `<meta>` ignora (`metaExclude`: `frame-ancestors`);
  - `dist/_headers`;
  - las cabeceras de `npm run serve` y `npm run dev`.
- La política es `default-src 'none'`, con `script-src 'self'` y `style-src 'self'`, y `object-src`, `base-uri`, `frame-src`, `form-action` y `frame-ancestors` a `'none'`. Sin `unsafe-inline`, `unsafe-eval`, `unsafe-hashes` ni comodines.
- Marcado prohibido: el atributo `style=`, los atributos `on*=`, `<style>`, `<script>` inline ejecutable y `javascript:`. Los únicos `<script>` inline son bloques de datos (`application/ld+json` y `application/json`) serializados con `jsonScript()`, que escapa `<`, U+2028 y U+2029.
- **Escape por defecto**: todo el HTML se genera con `html```, que escapa cada interpolación. `raw()` solo se usa con marcado que genera el propio motor (iconos, medios, `head`), nunca con textos de contenido. Los `*énfasis*` de los titulares se convierten con `emph()` después de escapar.
- Los estilos dinámicos usan clases de una lista cerrada (ADR-0007) o `element.style.setProperty` desde JS (CSSOM, que la CSP permite). Nunca se escribe `style=` en el HTML.
- Las reglas de `headers.json` no repiten cabeceras que casen con la misma ruta, porque Cloudflare y Netlify concatenan los valores. `assets/*` lleva `immutable`.
- Los tests (`html.test`, `headers.test`) comprueban todo lo anterior en `dist/`, y también que el `<meta>` coincide con `_headers` y con `serve`.

## Consecuencias
+ Una inyección en el contenido no ejecuta nada. La misma política vale en producción, en local y en `file://`.
+ Cambiar la seguridad es editar un solo JSON.
− No se pueden usar widgets de terceros (mapas embebidos, iframes, chat) sin un ADR que abra la política. El mapa es un SVG con enlace a `mapsUrl`.
− Las animaciones que dependen de valores calculados tienen que pasar por propiedades CSS custom puestas desde JS.

## Alternativas descartadas
- **Nonces o hashes por página**: los nonces exigen servidor, y los hashes obligan a recalcular en cada build y no aportan nada si no hay JS inline.
- **`unsafe-inline` en estilos**: abre la vía de exfiltración por CSS y no hace falta.
- **CSP solo en `<meta>`**: se pierden `frame-ancestors` y las cabeceras de caché.
