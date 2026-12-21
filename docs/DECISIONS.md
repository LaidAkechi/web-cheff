# DECISIONS — contrato vinculante v1

Consolidado por el moderador a partir de `design-dialogue/round1-*.md` y `round2-*.md`.
Si una decisión de aquí choca con una propuesta de una ronda, **gana este documento**.
Si durante la implementación hace falta cambiar el contrato, se anota en `docs/design-dialogue/impl-notes-<rol>.md` y **no** se tocan los ficheros del otro rol.

## 1. Cómo se resolvieron los conflictos

| Tema | Postura de cada rol | Decisión |
|---|---|---|
| JS en el navegador | Fullstack (ronda 1) quería ESM nativo. Arquitecto, devops y marketing preferían un script clásico | El código fuente se escribe en ESM y el build genera **un único IIFE clásico** `assets/app.<hash>.js` cargado con `defer`. Así funciona también en `file://` |
| Motor e instancia | Arquitecto: `sites/<slug>`. Los demás lo adoptaron | `src/` es el motor y `sites/mazicheff/` la instancia. `--site` permite construir otra |
| Menús: tarjetas o pestañas | Fullstack: pestañas. Arquitecto y marketing: tarjetas | **Tarjetas** (`variant:"cards"`). Las pestañas pasan a v2 |
| Palabra rotatoria en el H1 | Marketing y arquitecto en contra | **Fuera**. El H1 es estático |
| Sello SVG giratorio | Marketing a favor (decorativo). Fullstack en contra | **Entra**: solo CSS, con `aria-hidden` y respetando `prefers-reduced-motion`, sin JS |
| Filtro de dieta | Fullstack lo hacía con JS. Marketing lo quería en v1 solo si no hacía falta JS | **Solo CSS** con chips de radio y `:has()`. Si el navegador no soporta `:has()`, se ven todos los menús |
| Marquee, contadores, lightbox, iframe del mapa, chips de fecha, barra inferior en móvil, analítica | — | **v2** |
| CSP | Todos de acuerdo | Sin `unsafe-inline`, sin `style=`, sin `on*=`. Los bloques JSON (`ld+json` y `application/json`) se escapan |
| Fuentes | Todos de acuerdo | Se alojan en el propio sitio: Spectral (sustituye a Fraunces a petición del cliente: su «f» con gota no gustaba) y Manrope en woff2. La tipografía mono es la del sistema. `fetch-fonts` se ejecuta una sola vez; si faltan las fuentes, el build avisa pero no falla |
| Precio | Marketing y arquitecto | Mínimo de 240 €, de 2 a 16 comensales (a partir de 17, «evento a medida»), suplemento por zona (si `fee:null`, «a consultar»), IVA incluido y aviso de camarero desde 10 comensales. Los niños, la señal y la cancelación aparecen **solo como texto en la FAQ** |
| Dirección | Todos de acuerdo | `showStreet:false`: la calle no aparece en ninguna parte de `dist/` (lo comprueba un test) |
| Datos de demo | Marketing | Con `demo:true` la página lleva `noindex` y `robots.txt` contiene `Disallow: /`. Las reseñas y cifras se marcan como «EJEMPLO» mientras `verified:false`. No se emite `AggregateRating`. `--strict` falla si quedan placeholders o datos de demo |
| Docker, nginx, `.gz`, live-reload, `run.sh` | Devops los recortó | v2. En v1: `_headers`, `headers.json` y CI con `verify` en Ubuntu y Windows |

## 2. Árbol y responsables

```
package.json                         DEVOPS  ("type":"module", sin dependencias)
scripts/{build,dev,serve,validate,new-site,new-locale,fetch-fonts,clean}.js  DEVOPS
deploy/headers.json                  DEVOPS
.github/workflows/ci.yml             DEVOPS
src/core/html.js                     DEVOPS (ya escrito, API congelada)
src/core/{build,load,i18n,paths,assets,bundle,css,csp,seo,llms,validate}.js  DEVOPS
src/core/media.js                    FULLSTACK  → export function renderMedia(ctx, key, opts)
src/lib/{pricing,whatsapp,format,i18n}.js   FULLSTACK (puros, sin imports, compartidos con el cliente)
src/layout/{page,header,footer,fab}.js      FULLSTACK
src/sections/index.js + src/sections/<id>/{index.js,style.css}  FULLSTACK
src/styles/NN-*.css                  FULLSTACK
src/client/boot.js, src/client/theme-init.js, src/client/modules/<name>.js  FULLSTACK
sites/mazicheff/{site.json*,content/{es,ca,en}.json,media/,fonts/,static/}     FULLSTACK (contenido, con la copy de marketing)
tests/unit/*.test.js (pricing, whatsapp, format, i18n, media, contrast)   FULLSTACK
tests/{config,i18n,html,build,headers,bundle}.test.js + tests/fixtures/mini-site/  DEVOPS
README.md                            DEVOPS (sección de operación) + FULLSTACK (sección de personalización)
```
`*` `site.json` lo escribió el moderador. Las dos partes pueden **añadir** claves, pero no renombrar las que ya existen. Cada clave nueva se documenta en el README.

## 3. Contratos de código

**Secciones**: `src/sections/<id>/index.js` (lo importa Node, sin pasar por el bundler).
```js
export const id = 'hero';
export const modules = ['spotlight'];            // módulos de cliente que necesita (puede estar vacío)
export function render(ctx) { return html`<section id="hero" ...>...</section>`; }   // devuelve Raw o string
export function clientData(ctx) { return {...}; }   // opcional → aparece como data.sections[id]
export function validate(site, contents) { return []; } // opcional → lista de mensajes de error
```
`src/sections/index.js`: `export const registry = { hero, proof, ... }` (cada valor es un `import * as`).
El `style.css` de cada sección es opcional y solo se incluye si la sección está activa.

**Layout**: `src/layout/page.js` → `export const modules = ['header','theme','fab']` y `export function renderPage(ctx, bodyHtml)`.
Debe emitir, en este orden: `<!doctype html><html lang="{locale}" class="no-js" data-theme="{defaultMode}">`. Dentro de `<head>`: `meta charset`, `viewport`, `${raw(ctx.head)}`, `<link rel="stylesheet" href="{ctx.assets.css}">`, el `preload` de la fuente display, el favicon y `<script src="{ctx.assets.theme}"></script>` (síncrono). Dentro de `<body>`: skip link, header, `<main id="main">bodyHtml</main>`, footer, FAB y `${raw(ctx.bodyEnd)}`.
- `ctx.head` (lo genera devops/seo.js): `<title>`, la description, `canonical`, los `alternate` con hreflang y `x-default`, OG y Twitter, `robots`, `theme-color`, la CSP en `<meta http-equiv>` y el JSON-LD.
- `ctx.bodyEnd` (lo genera devops): `<script type="application/json" id="site-data">…</script><script defer src="{ctx.assets.js}"></script>`.

**ctx en el build** (lo construye devops, es solo lectura y no hace I/O):
```
{ site, content, locale, locales, defaultLocale, section /* {id,variant,props} | null */,
  t(key, vars),        // busca por ruta con puntos en content y, si falta, en el idioma por defecto; en strict lanza error, si no devuelve ⟦key⟧. Interpola {var}
  url({locale, hash}), // href relativo a la página de ese idioma (por defecto el actual) más el #hash; con target file añade index.html
  abs(path),           // URL absoluta a partir de site.url (para canonical, OG y sitemap)
  asset(path),         // ruta relativa a un fichero de dist ('media/x.jpg', 'favicon.svg') desde la página actual
  media(key, opts),    // = renderMedia(ctx, key, opts)
  money(cents),        // = formatMoney(cents, locale, site.pricing.currency)
  alternates /*[{locale, href}]*/, assets /*{css, js, theme}*/, head, bodyEnd, year, mode /*'dev'|'prod'*/, strict, target /*'web'|'file'*/ }
```

**Librerías puras** (`src/lib`, sin `import`, solo `export function/const` con nombres únicos de nivel superior):
- `estimate(site, { menu, guests, zone, extras: [] })` → `{ status:'ok'|'custom'|'quote', guests, billedGuests, perGuestCents, menuCents, extras:[{id,cents}], zoneCents, subtotalCents, minimumApplied, totalCents, warnings:['minGuests'|'waiter'|...] }`. Recibe euros desde `site` y trabaja internamente en céntimos.
- `formatMoney(cents, locale, currency)`, `buildMessage(tpl, vars)`, `waLink(number, text)`, `refCode(state)` → `W-BRASA-8`, `tr(dict, path, vars)`.

**Cliente**:
- `src/client/boot.js` exporta `define(name, fn)` y `start()`. `start()` lee `#site-data`, cambia `html.no-js` por `js` y llama a cada `fn(el, ctx)` sobre los elementos `[data-module~="name"]`, con un `try/catch` por módulo.
- El `ctx` del cliente es `{ data, locale, t(key,vars) /* sobre data.t */, reduceMotion() }`.
- Los módulos se escriben así: `import { define } from '../boot.js'; define('configurator', (el, ctx) => {...});`.
- El bundler admite solo `import { a, b } from './rel.js'` estáticos y relativos. Los ordena topológicamente, quita `import`/`export`, lo envuelve en un IIFE `'use strict'` y añade `start();` al final.
- Entran en el bundle: los `lib` importados, `boot.js` y los módulos que piden el layout y las secciones activas.
- `theme-init.js` es un script clásico aparte, de menos de 400 B, que solo lee `localStorage` y aplica `data-theme`.
- En `file://`, `boot.js` añade `index.html` a los enlaces internos que terminan en `/`.

**`#site-data`** = `{ locale, defaultLocale, currency, whatsapp, t: content.client, site: { pricing, menus, extras, zones, leadTimeDays }, sections: { [id]: clientData } }`. **Nunca** incluye la calle si `showStreet:false`.

**Media** (`renderMedia`):
- Si `src` está vacío, genera `<figure class="ph r-16-9 f-center" data-placeholder="photo|video" role="img" aria-label="…">` con la etiqueta FOTO o VÍDEO bien visible, la pista traducida (`content.media["<key>"]`) y la clave. Las reseñas de ejemplo llevan `data-placeholder="review"`.
- Si hay `src`, genera `<img loading="lazy" decoding="async" width height alt>` o `<video muted playsinline preload="none" poster>`. Con `opts.priority`, la imagen va con `loading="eager"` y `fetchpriority="high"`.
- Clases cerradas para el ratio (`r-1-1 r-4-5 r-3-4 r-4-3 r-3-2 r-16-9 r-9-16 r-21-9`), el encuadre (`f-top f-center f-bottom`) y el tamaño (`span-tall span-wide span-big`). `validate` rechaza cualquier otro valor.

**Contenido** (`sites/<slug>/content/<locale>.json`). La forma la define fullstack; devops solo depende de estas claves:
`meta.title` (≤60), `meta.description` (≤155), `faq.items[{q,a}]`, `menus.items.<menuId>.name`, `client` (subárbol de textos para el cliente, con `client.whatsapp.{default,menu,comanda}`), `media.<key>` (pista o alt de cada medio).
La paridad entre idiomas se compara por la forma de las claves (test genérico de devops).

**CSS**: se concatena en este orden: `src/styles/*.css` ordenados por nombre (`00-layers.css` declara `@layer reset, tokens, base, layout, components, sections, utilities;`), después los `style.css` de las secciones activas y al final los tokens generados desde `site.theme.tokens` (`:root,[data-theme=dark]{…}` y `[data-theme=light]{…}` dentro de `@layer tokens`). Todo sale en `assets/app.<hash>.css`. Las fuentes van en `assets/fonts/` y se referencian desde el CSS como `url("fonts/<file>.woff2")`.

**dist/**:
- Páginas: `index.html` (es), `ca/index.html`, `en/index.html` y `404.html`.
- `assets/app.<h8>.{css,js}`, `assets/theme-init.<h8>.js` y `assets/fonts/*`.
- `media/*`, que se copia de `sites/<slug>/media`, y `static/*` en la raíz (favicon.svg).
- `sitemap.xml` (con hreflang), `robots.txt` y `_headers`.
- El build es determinista: dos builds seguidos producen los mismos hashes.

## 4. Diseño (lo que marketing pidió y fullstack implementa)
- Concepto: «Mazicheff — alta cocina que se enciende en tu casa». Paleta «Carbón y ceniza» con los tokens de `site.json`. En modo oscuro los botones llevan texto `#12100E` sobre `#E8622C`. Tipografías Spectral (display) y Manrope (texto), más la mono del sistema en el ticket.
- Orden de las secciones: hero → proof (barra de confianza) → occasions → menus → journey («La velada») → configurator («La comanda», ticket) → about («La chef») → reviews (con vídeo 9:16) → gallery (bento) → area (zonas en SVG y enlace a `mapsUrl`) → faq (`<details name>`) → contact. El footer y el FAB de WhatsApp van en el layout.
- CTAs:
  - principal: «Reservar fecha por WhatsApp»
  - secundario: «Calcular mi velada»
  - en el configurador: «Enviar comanda por WhatsApp»
  - en el header: «Reservar»
  - microcopy junto a los CTAs: «Sin compromiso · Señal solo al confirmar».
- El FAB se oculta mientras la comanda está a la vista.
- Microinteracciones de v1:
  - el ticket «se imprime» (transición CSS en cada línea)
  - brillo de brasa en el hero (`@keyframes`)
  - sello giratorio en CSS
  - reloj sticky y línea de progreso en «La velada» (`animation-timeline: view()` dentro de `@supports`)
  - filtro de dieta con `:has()`
  - header compacto al hacer scroll, con menú móvil en `<dialog>`
  - carrusel de reseñas con scroll-snap y botones prev/next
  - cambio de tema
- Mensaje de WhatsApp: plantilla traducida con menú, personas, fecha, zona, extras, total y €/persona, alergias y `Ref`.
- Sin JS la página sigue siendo usable: tabla de precios estática calculada con `estimate()` y enlace de WhatsApp genérico.
- Accesibilidad: WCAG 2.2 AA, un solo `h1`, foco visible, teclado completo y `prefers-reduced-motion`.

## 5. SEO, GEO y crecimiento (requisito añadido por el cliente)

**SEO técnico**, responsabilidad de devops (`seo.js`):
- `title` y `description` distintos en cada idioma y en cada landing.
- `canonical` y hreflang recíprocos con `x-default`. El sitemap incluye las landings y sus `xhtml:link` alternates.
- Etiquetas OG y Twitter. HTML semántico, un solo `h1`, CWV dentro del presupuesto.
- JSON-LD en `@graph`, con estos nodos:
  - `WebSite`
  - `LocalBusiness`/`FoodEstablishment`: `areaServed` sale de las zonas, `geo`, `priceRange` y `sameAs` (redes y `googleBusinessUrl`)
  - `Person` (la chef, `worksFor`)
  - `Service`, con un `Offer` por menú (precio por persona y `priceCurrency`)
  - `FAQPage`
  - `BreadcrumbList` en las landings
  - Nunca `AggregateRating` mientras `demo` o `!verified`.

**GEO** (para que buscadores y asistentes de IA citen la web):
- `seo.llmsTxt` → el build genera **`/llms.txt`**: ficha factual en Markdown, en el idioma por defecto con enlaces a los otros, con quién es la chef, dónde trabaja, menús con precio, qué incluye, zonas, cómo reservar y FAQ. También genera `/llms-full.txt` con todos los idiomas.
- El texto sale de `content` mediante una función de devops. **No se escribe a mano.**
- `seo.aiCrawlers` = `allow`|`block` controla qué pone `robots.txt` para GPTBot, ClaudeBot, PerplexityBot, Google-Extended, CCBot y Applebot-Extended.
- Mientras `demo` esté activo, `robots.txt` bloquea todo de todas formas.
- Contenido pensado para que se pueda citar:
  - la barra de confianza y una «ficha rápida» (`about.facts[]`: zona, precio desde, qué incluye, alérgenos, idiomas), visible y en texto plano
  - FAQ con preguntas en lenguaje natural («¿Cuánto cuesta un chef privado en Barcelona?»)
  - los mismos datos de nombre, dirección y teléfono en todas partes.

**Crecimiento**:
- **Landings por zona o segmento** (`site.landings[]`).
  - Devops genera `/{locale-prefix}{slug}/index.html` con las secciones de esa landing.
  - El contenido es `content.landings.<slug>`, que se **fusiona en profundidad** sobre el contenido base (por ejemplo, `meta`, `hero.title`, `hero.lead`). Así las secciones no cambian.
  - `ctx.page = { type:'home'|'landing', slug, zone }`. Las secciones pueden usar `ctx.page.zone`; el configurador lo usa para preseleccionar la zona.
- **Medición sin cookies**: el `Ref` de WhatsApp lleva el origen de la página (`W-BRASA-8-SITGES`).
  - `analytics.provider` = `none`|`plausible`|`umami`.
  - Devops añade el script y su dominio a la CSP **solo** si la analítica está activada.
- **Prueba social**: `reviews.writeUrl` añade el CTA «Deja tu reseña» y `googleBusinessUrl` va en `sameAs`.
- **Regalar una velada**: una ocasión `gift` y un CTA en el contacto, que abre WhatsApp con su plantilla (`client.whatsapp.gift`).
- **Escalable**:
  - `new-site` crea otra instancia.
  - `new-locale` añade un idioma con los textos marcados como `⟦TODO⟧` (el test de i18n falla mientras queden).
  - Las landings nuevas son solo datos.
  - Blog o recetas quedan para v2 (`pages[]`).

## 6. Fases de implementación
- **A (en paralelo)**: fullstack escribe código, `es.json` y copy base; devops escribe pipeline, SEO/GEO, scripts, tests y CI.
- **B**: marketing escribe `ca.json`, `en.json` y la copy de las landings, y hace una auditoría SEO/GEO de `dist/`.
- **C**: el moderador integra, ejecuta `verify` y saca capturas en varios viewports.

## 6b. Fase D: peticiones del cliente tras ver la v1 (prevalecen sobre lo anterior)

1. **Menos scroll y más calidad.** La home pasa a tener 8 secciones: hero → menus → journey → configurator → about → reviews → faq → contact.
   - `proof`, `occasions`, `gallery` y `area` siguen en el motor pero llevan `enabled:false`. Las landings pueden usarlas.
   - Textos más cortos: FAQ de ≤6 preguntas, 3 reseñas, journey de ≤5 pasos y menos padding vertical.
2. **Menús.** Hay 3 menús cerrados con precio (mercado 65 €, brasa 85 €, autor 120 €) y 1 **«Menú a medida»** con `pricePerGuest:null`.
   - La tarjeta del menú a medida muestra «A consultar» y un CTA de WhatsApp.
   - En el configurador, `estimate` devuelve `status:'quote'` sin total.
   - En el JSON-LD, su `Offer` va sin `price`.
   - Los menús `verde` y `mesa` se eliminan.
3. **Legal y privacidad (LSSI-CE, RGPD/LOPDGDD, cookies).**
   - `site.pages[]` con `type:"legal"` genera `/{prefijo-idioma}{slug}/`: `aviso-legal`, `privacidad`, `cookies`. Usan `ctx.page = {type:'legal', slug, key}` y la sección `legal`.
   - El contenido de esas páginas está en `content.legalPages.<key>` = `{ meta:{title,description}, title, intro, blocks:[{h, p:[...]}] }`.
   - Variables disponibles: `{owner} {taxId} {address} {email} {brand} {site} {updated}`, que salen de `site.legalEntity` y `site.site`.
   - Las páginas legales llevan `noindex`, no entran en `llms.txt` y sí en el sitemap. El footer las enlaza.
   - Esta web **no usa cookies**. El tema se guarda en `localStorage`, que es técnico y lo pide el usuario. No hay analítica y las fuentes son propias. Por eso **no hace falta banner de cookies**, y la política de cookies lo explica.
   - Si en el futuro se activa una analítica con cookies, el validador obliga a añadir banner; eso queda para v2.
   - Junto al botón «Enviar comanda» se añade un aviso: `configurator.privacyNote` + `configurator.privacyLink`. Avisa de que WhatsApp (Meta) es un tercero.
   - `legalEntity.address` es la dirección fiscal y sí se publica en el aviso legal, porque la LSSI la exige. `contact.address.street` sigue oculta.
4. **Claves de contenido nuevas:**
   - `configurator.privacyNote`, `configurator.privacyLink`, `footer.noCookies`, `footer.legalTitle`, `menus.onRequest`, `client.comanda.quoteMenu`, `menus.items.medida.*`
   - las de `impl-notes-fullstack-c.md`: `footer.landingsTitle`, `client.comanda.warn.leadTime`, `ui.video.pause`.

## 6c. Fase E: mejoras tras comparar con la referencia (2026-12-21)

Base: `design-dialogue/review-vs-referencia-{marketing,ux}.md`. Prevalece sobre §1 (condiciones fuera de la FAQ) y §4 (orden, microcopy, animaciones del hero).
1. **Prueba social arriba**: `hero.rating` bajo los CTA (de `site.reviews`, EJEMPLO mientras `verified:false`). Orden de la home: hero → menus → **reviews** → journey → configurator → about → faq → contact.
2. **Campaña de temporada**: `site.campaign {enabled, until, template}` + `content.campaign.{text,cta}`, línea fina en el hero con WhatsApp (`client.whatsapp.campaign`). Se quita en el build si la fecha > `until` y en el cliente (`data-until`, 2 líneas en `boot.js`, `notExpired()` en `lib/format.js`). Sin urgencia falsa.
3. **Carta desplegable** (`<details>` nativo) con 3 platos a la vista; `courses` = platos listados (Menú Autor: 9 pases y 9 platos en los 3 idiomas).
4. **Maridaje** por tarjeta (`menus.withWine`, cifra de `extras.wine`).
5. **Condiciones en 4 cifras** (`.cf-terms` en «La comanda», todo desde `site.pricing`/`site.site`) y `ui.cta.micro` con `{deposit}` `{days}`.
6. **Hero sobrio**: sin `emberText` ni `drop-shadow` en el H1, sin `flicker` en el sello; sello oculto < 40em.
7. **Copy premium**: casas, villas y empresas en `hero.lead`; menú a medida para villas, empresas y celebraciones; `about.credential` (EJEMPLO). Ilustración demo `menu-medida.svg` (`media["menu.medida"]`).
8. **Menú móvil**: teléfono y email clicables bajo el CTA.

**Descartado**: marquee, collage/tira de fotos, 10 menús con carta completa en la home, formulario-cuestionario largo y depósito del 50 % (nos quedamos con 30 % y cancelación gratis 7 días antes). Pendiente sin código: fotos, vídeo y reseñas reales.

## 7. Comandos (lo que ve el usuario)
`npm run build | dev | serve | validate | test | verify | new-site -- <slug> | new-locale -- <code> | fetch-fonts | clean`
Son iguales en PowerShell, CMD y bash (no hay envoltorio por sistema). Los medios sin `src` los lista `validate`.
`verify` = validate + build + test (es lo mismo que ejecuta CI).

## 6d. Fase F: paleta «saludable y gamberra» (petición del cliente)
- Se sustituye la paleta «Carbón y ceniza» (naranja brasa sobre negro) por **azul**: tema claro por defecto (`theme.defaultMode: "light"`), fondo blanco azulado `#F3F9FD`, texto casi negro `#0B1722`, acento azul `#0B6BC0` con texto blanco y un toque **gamberro** rosa frambuesa `#C2185B` (cursivas de titulares). En el tema oscuro: azul noche `#0A1724`, texto blanco, acento azul claro `#7CC8F5` con texto oscuro y rosa `#FF8FB3`.
- Todo vive en `site.theme.tokens` (incluidos `--c-glow`, `--c-paper*` y `--c-tape*`); el test de contraste valida AA en los dos temas.
- Las ilustraciones de demo pasan a luminosas (mantel de cuadros azul, bowls, cítricos); la brasa del Menú Brasa se mantiene. Favicon y `og.jpg` en azul.
