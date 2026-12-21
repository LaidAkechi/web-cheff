# Notas de implementación — DevOps (fase A)

Estado al cerrar: `npm run verify` en verde (validate + build + 190 tests, 0 fallos, 0 omitidos) con el código
del fullstack tal como está ahora. Fuentes descargadas en `sites/lumbre/fonts/`.

## Ampliaciones del contrato (aditivas, sin renombrar nada)
- `ctx.page = { type: 'home'|'landing'|'404', slug, zone, sections: [ids de esta página], path }`.
  `sections` existe siempre (en 404 es `[]`); el layout debe filtrar la navegación con él.
- `ctx.url({ locale, hash, page })`: `page: 'home'` enlaza a la home del idioma aunque estemos en una landing.
  Misma página + `hash` → `#hash`; misma página sin hash → `./` (`index.html` con `--target file`).
  En `404.html` todo sale con rutas absolutas desde la raíz (`/assets/…`, `/#menus`), porque el hosting la sirve a cualquier profundidad.
- `#site-data` lleva además `page: { type, slug, zone }` (para el `Ref` con origen, p. ej. `W-BRASA-8-SITGES`, y la zona preseleccionada en cliente).
- `ctx` es de solo lectura de verdad: `site`, `content`, `section.props`, `alternates` y `assets` están congelados en profundidad (`Object.freeze`). Mutarlos lanza `TypeError`.
- `renderMedia` puede devolver `Raw` o string: `ctx.media()` lo envuelve en `raw()` si hace falta.
- `site.json` admite `engine` (carpeta del motor, para el fixture) y `analytics.websiteId` (Umami). Documentado en el README.
- Contenido opcional que aprovecha `seo.js`: `meta.serviceName`, `about.jobTitle`, `landings.<slug>.landing.name`, `llms.*`. Si no existen se usan `meta.title` (sin « · Marca»), la primera parte de `hero.kicker`, etc.

## Fuentes (para `src/styles/01-fonts.css`, fullstack)
- Descargadas con `npm run fetch-fonts` desde el registro de npm (jsDelivr está bloqueado en el sandbox; en Windows irá por jsDelivr):
  `fraunces-latin.woff2` 35,8 KB, `fraunces-latin-ext.woff2` 32,8 KB, `manrope-latin.woff2` 24,3 KB, `manrope-latin-ext.woff2` 14,8 KB (107,6 KB en total, presupuesto 150).
- **Solo eje `wght`** (`@fontsource-variable/*` «wght»): Fraunces `font-weight: 100 900`, Manrope `200 800`. Los ejes `opsz`/`SOFT` de Fraunces no están (la variante «full» pesaba 226 KB y rompía el presupuesto). `font-variation-settings` con `opsz`/`SOFT`/`WONK` (hoy en `04-base.css`, `08-chrome.css`, `hero/style.css`, `about/style.css`) no tiene efecto: es inofensivo, pero el diseño no debe depender de ello. Tampoco hay cursiva descargada: `.ab-quote` (`italic`) usará cursiva sintética. Si se quiere `opsz`/`SOFT` o cursiva real, hay que subir `fontsKb` o quitar latin-ext.
- `unicode-range` latin: `U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD`.
  latin-ext: `U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF`.
  La `ç` y el `·` de la ela geminada están en latin: en ca/es/en casi nunca se descarga latin-ext.

## Tamaños actuales (gzip)
CSS 11,5 KB (presupuesto 30) · JS 6,2 KB (15) · HTML máx. 18,4 KB (50) · fuentes 107,6 KB (150) · theme-init ≤ 400 B.

## Pendiente de otros roles (no es código devops)
- **Marketing (fase B)**: faltan `sites/lumbre/content/ca.json` y `en.json`. Hoy se construyen con el contenido de `es` como respaldo (aviso en build; error en `--strict`). El test de unicidad de title/description excluye esos idiomas mientras sean respaldo y lo dice en el diagnóstico. En cuanto existan, los tests de i18n exigen la misma forma de claves que `es.json` (incluidos `faq.items` y `landings.*`) y ningún `⟦TODO⟧` ni string vacío.
- **Marketing/fullstack**: `site.legal[].href` es `"#"` (enlaces muertos en el pie). El test de anclas ignora `#` a secas, pero conviene apuntar a páginas reales antes de publicar.
- **Fullstack**: `sites/lumbre/static/favicon.svg` y el arreglo de `activeIds` en 404 ya están; nada más bloqueante detectado por mis tests.

## Decisiones de operación
- `deploy/headers.json` no repite cabeceras entre reglas que casan con la misma ruta (Cloudflare/Netlify concatenan valores); hay un test que lo vigila. Las páginas HTML usan la caché por defecto del hosting.
- `validate` agrupa los medios sin `src` en un solo aviso; en `--strict` todo aviso es error (incluido un WhatsApp con pinta de ejemplo, `346000000…`).
- `build` aborta si la validación tiene errores (no se generan `dist/` inválidos) y rechaza `--out` peligrosos (raíz, `src`, `sites`…).
- `scripts/run.ps1` no usa `param()` para que `--target`, `--strict`, etc. lleguen tal cual a npm. No he podido ejecutarlo (no hay PowerShell en el sandbox): revisar en Windows con `scripts\run.ps1 verify`.
- `.gitattributes` fuerza LF: sin él, un checkout con CRLF en Windows cambiaría los hashes respecto a Linux.
- CI: `actions/checkout` v4.2.2, `actions/setup-node` v4.4.0 y `actions/upload-artifact` v4.6.2 fijadas por SHA (comprobados con `git ls-remote`).

## Fase C (recortes y SEO/GEO) — pendiente de otros roles
- **Fullstack (`site.json`)**: añadir `zones[].areaServed` con los municipios, para que el JSON-LD emita un `City` por municipio en lugar de «Maresme, Sitges y Garraf» como un único `Place`. Propuesta:
  `bcn: ["Barcelona"]`, `metro: ["L'Hospitalet de Llobregat", "Badalona", "Sant Cugat del Vallès", "Esplugues de Llobregat", "Castelldefels", "El Prat de Llobregat"]`, `coast: ["Sitges", "Vilanova i la Geltrú", "Alella", "El Masnou", "Mataró", "Arenys de Mar"]`. Sin la clave se usan el nombre y `places` de la zona (como ahora).
- **Fullstack (`site.json`)**: quitar `seo.priceRange` (ahora se calcula de los menús: «65 €–170 €») y `seo.llmsTxt` (llms.txt se genera siempre). Nadie las lee.
- **Fullstack (README, Personalización)**: la línea de «Fotos y vídeos» cita `npm run placeholders`, que ya no existe: `npm run validate` lista los medios sin `src`.
- **Fullstack/marketing**: `footer.landingsTitle` falta en `content/*.json` (hoy sale `⟦footer.landingsTitle⟧` y falla `html.test`).
- **Marketing**: `servesCuisine` sigue en castellano en las tres páginas (P2-9); si se quiere traducir, hace falta una clave de contenido (p. ej. `meta.cuisine[]`) y la leo en `seo.js`.
- **Moderador**: DECISIONS §7 aún cita `placeholders`, `e2e` y `run.ps1`. Comandos finales: `build | dev | serve | validate | test | verify | new-site | new-locale | fetch-fonts | clean`.
- Contrato nuevo que comprueba `validate`: claves de contenido obligatorias (`meta.serviceName`, `about.jobTitle`, `notFound.*`, `client.whatsapp.{default,menu,comanda}`, nombres de menús/zonas/extras, `landings.<slug>.landing.name`, `media["<clave>"]`), `about.facts[]` solo strings, `contact.openingHours` con formato `Mo-Su 10:00-23:00` y `legal[].href:"#"` como placeholder (error en `--strict`).
- `npm run dev` usa `node --watch-path` (probado en Linux con Node 22.24; Node lo soporta en Windows y macOS). No hay navegador en el sandbox: el nombre accesible de enlaces y botones se comprueba solo en el HTML (no detecta etiquetas ocultas con CSS, como el FAB de P1-1).
