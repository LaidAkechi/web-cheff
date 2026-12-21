# Ronda 2 — Fullstack web

## Acuerdos (con los tres)
- Generador Node 22 sin dependencias, HTML completo pre-renderizado por idioma, mejora progresiva, `node:test`, funciones puras sin I/O ni `Date.now()`.
- **Arquitecto**: separar motor e instancia (`sites/lumbre/`), `site.json` con hechos y `content/<l>.json` con todo el texto, catálogo `menus[]`/`extras[]` unificado, media plano por clave, `showStreet`, nada de JSON-LD de rating con datos de demo.
- **Marketing**: concepto "La comanda", paleta "Carbón y ceniza" (`accent #E8622C`), el orden de 12 secciones, mínimo de 240 €, máximo de 16 comensales en el estimador (a partir de ahí "evento a medida"), `zones[]` con suplemento, niños al 50 %, IVA incluido, código `Ref` en el mensaje de WhatsApp, flags `verified`, mapa SVG de zonas sin iframe.
- **Devops**: `"type":"module"` y todo en `.js` (no `.mjs`), `npm run verify` como único punto de entrada, cabeceras de seguridad en un solo origen (`deploy/headers.json`), script de tema externo y bloqueante en `<head>`, Playwright opcional (se marca `skip` si no está).

## Desacuerdos (con la razón)
- **Devops, ES modules con imports reescritos con hash: no.** Desde `file://` Chrome bloquea `type="module"` porque el origen es `null` (falla por CORS). Raul está en Windows y abrirá `dist/index.html` con doble clic. Me retracto de mi propuesta de la ronda 1 y me quedo con la del **arquitecto**: un único script clásico.
- **Devops, presupuesto de JS de 25 KB gz: es demasiado.** Mi cálculo es de unos 11–12 KB (ver punto 2), así que el límite queda en **15 KB gz**. El CSS total sí puede ser de 30 KB gz, porque la comanda y la velada tienen bastante estilo.
- **Devops, un `<script>` inline solo si es `ld+json`:** hay que permitir también `<script type="application/json" id="site-data">`. Son bloques de datos que no se ejecutan, así que la CSP no los bloquea. El test tiene que aceptar los dos tipos.
- **Arquitecto, rutas relativas y `basePath` del devops:** las URLs internas son siempre relativas (`ctx.url`) y las absolutas solo se usan en canonical, hreflang, OG y sitemap (`ctx.abs`, a partir de `site.url`). Con esto `basePath` sobra. Queda un problema con `file://`: `href="ca/"` abre el listado de la carpeta. Lo resuelve `boot.js`: si `location.protocol==='file:'`, añade `index.html` a los enlaces internos que terminan en `/` (unas 8 líneas).

## Concesiones mías
- Quito el CSS crítico inline y el `<style>` de tokens: los tokens del tema se concatenan dentro de `@layer tokens` en el CSS único. Así la CSP queda en `style-src 'self'` sin hashes.
- Quito el iframe de mapa con consentimiento (lo sustituye el SVG de zonas con el enlace `mapsUrl`) y el formulario GET a `wa.me`, porque con `form-action 'none'` no funcionaría. El botón de envío es un `<a>` y el JS actualiza su `href`. Sin JS se ve la tabla de precios estática, calculada en build con el mismo `estimate()`, y un enlace de WhatsApp con un mensaje genérico.
- Uso el nombre que propone devops, `estimate()`, en lugar de `calcQuote()`.

## (1) Cómo funciona el script clásico sin romper los tests en Node
- `src/lib/*.js` son ES modules "planos": solo `export function` o `export const` de primer nivel, **sin `import`**, sin DOM ni APIs de Node, y con nombres únicos entre ficheros. Node los importa en los tests. El bundler borra los `export ` con `/^export\s+(?=(async\s+)?function|const|class)/gm`.
- El bundle se arma así: `(function(){'use strict'; <lib/*.js> <client/boot.js> <client/modules/*.js> App.start();})();` → `assets/app.<hash8>.js` con `defer`. Lo acompañan dos tests: uno que prohíbe `import` y `export default/{` en `lib/` y `client/`, y `node --check` del bundle.

## (2) "La comanda" y la velada dentro de la UI
- **La comanda**: en escritorio son dos columnas. A la izquierda va el formulario (menú en radio cards, comensales con stepper, chips de fecha rápida más `input date` con `min` igual a hoy + `leadTimeDays`, zona en `select`, extras en checkbox cards, alergias). A la derecha va el ticket sticky: fuente mono, borde dentado con `mask` CSS, y cada línea nueva "se imprime" con una animación CSS de `clip-path` y `translate`. El total sube con un contador rAF de ≤300 ms. Solo el total va en una región `role="status"` (polite, con debounce de 300 ms); las líneas del ticket son una lista normal, sin `aria-live`.
- **La comanda en móvil**: la barra inferior de marketing [WhatsApp][Calcular] se convierte en "Total 702 € · Enviar comanda" mientras la comanda está en el viewport (un solo IntersectionObserver). En escritorio, el FAB se oculta en ese mismo momento.
- **La velada**: un `<ol>` con `<time>`. El reloj es sticky en la columna izquierda y lo actualiza un IntersectionObserver (módulo `velada`). La línea de progreso usa `animation-timeline: view()` dentro de `@supports`. Sin JS, cada paso muestra su hora y nunca se secuestra el scroll.
- **Presupuesto de JS (gz)**: boot 1,0 · header/nav (`<dialog>`) 0,9 · tabs 0,9 · comanda+lib 4,0 · velada 0,6 · filtro de dieta 0,5 · carrusel 0,9 · fab/barra 0,5 · brillo del hero 0,3 · theme.js 0,3 (aparte). En total ≈ **10 KB**.

## (3) Placeholders y CSP
- Los ratios son una lista cerrada de clases en `media.css`: `.r-1-1 .r-4-5 .r-3-4 .r-4-3 .r-3-2 .r-16-9 .r-9-16 .r-21-9`. Si un ratio de la config no está en la lista, el validador falla con un mensaje claro. Lo mismo pasa con el foco (`.focal-top|center|bottom`) y con los spans del bento (`.span-tall|wide|big`).
- Escribir en CSSOM con `el.style.setProperty('--mx', …)` sí está permitido con `style-src 'self'`. Lo uso solo para el brillo de brasa.
- El placeholder es una etiqueta de cinta de carrocero (idea de marketing): `<figure class="ph r-4-3" data-placeholder="photo" role="img" aria-label="Pendiente: foto — {hint}">` con FOTO/VÍDEO/RESEÑA bien visible, el `hint` traducido y la clave `menu.brasa`.

## (4) Microinteracciones
- **Entran en v1:** ticket que se imprime con contador del total, chips de fecha, filtro de dieta (el JS pone `data-dim` en los menús que no encajan), tabs APG en menús (con un hash que abre la pestaña y "Quiero este menú" que preselecciona en la comanda), reloj de la velada y línea de progreso, brillo de brasa en el hero (solo con `pointer:fine` y sin reduced-motion), header compacto con nav en `<dialog>`, carrusel de reseñas con scroll-snap sin autoplay, FAQ con `<details name>` e `interpolate-size` progresivo, y toggle de tema.
- **Se descartan para v1:** la palabra rotatoria (choca con el H1 de marketing y cuesta accesibilidad), el sello SVG giratorio, el marquee (lo sustituye la barra de prueba), los contadores de stats (las cifras no están verificadas), el lightbox (la galería son placeholders) y las view transitions.

## (5) Fuentes
- Dos ficheros woff2 autoalojados, subset latin + latin-ext (para la ç y la l·l): Fraunces variable (wght, opsz, SOFT) y Manrope variable. En total ≤ 150 KB y solo se hace `preload` de Fraunces. La **mono del ticket es una pila del sistema** (`ui-monospace, "Cascadia Mono", Consolas, "SF Mono", Menlo, monospace`), que Windows ya trae, así que no hay que descargar un tercer fichero.
- Fallbacks sin CLS: `@font-face "Fraunces Fallback" src: local("Georgia")` y `"Manrope Fallback" src: local("Segoe UI"), local("Arial")`, ambos con `size-adjust`, `ascent-override` y `descent-override`. Si faltan los woff2 el build **no falla**: avisa y se usan los fallbacks. Así se puede trabajar sin red.

## (6) Reparto y contrato
- **Devops**: `package.json`, `scripts/*` (`build.js` con CLI `--site sites/lumbre --out dist --strict`, `serve.js`, `dev.js`, `validate.js`, `check-budgets.js`, `check-placeholders.js`, `fetch-fonts.js`, `run.ps1`/`run.sh`) y, en `src/core/`, `build.js`, `bundle.js`, `csp.js`, `paths.js`, `validate.js` y `seo.js` (sitemap, robots, manifest, 404, hreflang). También `deploy/`, `Dockerfile`, `.github/`, y en `tests/` los `config|i18n|html|build|headers`.
- **Fullstack (yo)**: `src/core/html.js` (`html`, `raw`, `esc`, `attrs`), `src/core/media.js`, `src/lib/{pricing,whatsapp,i18n,format}.js`, `src/layout/*`, `src/sections/*`, `src/styles/*`, `src/client/*`, el contenido de `sites/lumbre/` (con la copy de marketing) y `tests/unit/*` más los snapshots de secciones. El borrador `src/config/site.json` pasa a `sites/lumbre/site.json`.
- **Sección**: `src/sections/<id>/index.js` exporta `render(ctx) → string` y, opcionalmente, `clientData(ctx) → object` (devops lo fusiona en `#site-data[id]`). Junto a ella puede haber un `style.css`. El registro está en `src/sections/index.js` (`export const registry = { hero, … }`). El build renderiza solo las secciones activas, en el orden de `site.sections`, y solo incluye su CSS.
- **Layout**: `src/layout/page.js` exporta `renderPage(ctx, bodyHtml) → string`. Recibe `ctx.assets = { css, js, theme }` con rutas relativas y hash.
- **`ctx`** (lo construye devops y está congelado): `{ site, content, locale, locales, defaultLocale, section /*null en layout*/, t(key, vars), url({locale?, hash?}|'path'), abs(...), asset(name), media(key, opts), money(cents), alternates:[{locale, href, rel}], assets, year, mode:'dev'|'prod', strict }`. `year` viene de `SOURCE_DATE_EPOCH` o de la fecha de build, que se pasa una sola vez.
- **Lib**: `estimate(pricing, {menu, guests, children, zone, extras}) → {ok, guests, perGuestCents, menuCents, extras:[{id,cents}], travelCents, minimumApplied, totalCents, custom, warnings:[code]}` · `waLink(number, text)` · `buildMessage(tpl, vars)` · `t(dict, path, vars)` · `plural(locale, n, forms)` · `formatMoney(cents, locale, cur)`.
- **Cliente**: `App.define(name, (el, ctx) => destroy?)` dentro de `src/client/modules/<name>.js`, que se activa con `data-module="<name>"`. El `ctx` del cliente es `{ data /*#site-data*/, locale, ui(key), reduceMotion() }`. Errores aislados con `try/catch` por módulo. `src/client/theme.js` se sirve aparte, sin empaquetar.
- **CSS**: `src/styles/NN-*.css` concatenados por prefijo (`00-layers.css` declara `@layer reset, tokens, base, layout, components, sections, utilities`). Después vienen los `style.css` de las secciones activas y, al final, los tokens generados dentro de `@layer tokens`.
- **Orden de trabajo**: devops entrega primero el pipeline con stubs de sección. Yo entrego `lib` y sus tests el primer día, para que sus tests de config y precio usen la misma forma, y después sustituyo los stubs sin tocar el pipeline.

## POSTURA FINAL
1. Un script clásico único, en IIFE y con `defer`, para que funcione en `file://`. `lib/` en ESM plano sin imports, al que el bundler le quita los `export`. Enlaces relativos, con un parche de `index.html` en `file://`.
2. "La comanda": formulario más ticket sticky con impresión en CSS. En móvil, la barra inferior se convierte en el total. La velada es un `<ol>` con reloj sticky y línea de progreso con `view()`. JS ≈ 10 KB gz, límite de 15.
3. Cero `style=`: clases de ratio, foco y span de una lista cerrada que el validador comprueba. Solo se escriben propiedades CSS por CSSOM.
4. En v1: ticket, chips de fecha, filtro de dieta, tabs, reloj de la velada, brillo del hero, header/dialog, carrusel, FAQ y tema. Fuera: rotador, sello, marquee, contadores, lightbox, view transitions y el mapa en iframe.
5. Dos woff2 autoalojados (≤ 150 KB, preload solo de Fraunces), mono del sistema y fallbacks con `size-adjust`. Si no están, el build no falla.
6. Reparto y contrato como en (6): devops lleva `scripts/`, `src/core/{build,bundle,csp,paths,validate,seo}.js`, `deploy/`, CI y los tests de integración. Yo llevo `lib/`, `layout/`, `sections/<id>/`, `styles/`, `client/`, `core/{html,media}.js` y `sites/lumbre/`.
