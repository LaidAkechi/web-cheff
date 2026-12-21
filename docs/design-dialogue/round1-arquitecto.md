# Ronda 1 — Arquitecto (frontend / web platform)

## 1. Postura
Generador estático en Node 22 **sin dependencias** (ni runtime ni dev), que separa **motor** (reutilizable) de **instancia** (un chef = una carpeta). HTML completo pre-renderizado por idioma; JS solo como mejora. Todo el contenido debe leerse, enlazarse e indexarse con JS desactivado y abriendo `dist/index.html` por `file://`.

## 2. Estructura de carpetas
```
D:\web
  src/                      # MOTOR (no contiene datos del chef)
    core/  build.mjs  html.mjs (h``, raw, attrs)  i18n.mjs  media.mjs  seo.mjs  csp.mjs  paths.mjs  validate.mjs
    sections/<id>/  <id>.mjs (render)  <id>.css  <id>.client.js (opcional)  <id>.schema.json (opcional)
    sections/index.mjs      # registro
    layout/  page.mjs  header.mjs  footer.mjs  whatsapp-fab.mjs
    styles/  tokens.css  base.css  utilities.css
    client/  boot.js  (cargador data-module, theme, nav)
    shared/  pricing.js  whatsapp.js   # isomórficos: build (Node) + cliente
  sites/lumbre/             # INSTANCIA (lo único que cambia otro chef)
    site.json  content/es.json ca.json en.json  media/  (fotos, vídeos, fuentes)
  scripts/  build.mjs  serve.mjs  validate.mjs  check-budgets.mjs  check-placeholders.mjs  new-site.mjs
  tests/    unit/*.test.mjs  e2e-static/*.test.mjs  (node --test)
  dist/     (salida, nunca editada a mano)
```
Propongo mover el borrador `src/config/site.json` → `sites/lumbre/site.json`. CLI: `node scripts/build.mjs --site sites/lumbre --out dist [--strict]`. `new-site.mjs <slug>` clona una instancia esqueleto. `package.json` solo con `scripts` (build, dev, test, validate, check = validate+test+budgets).

## 3. Modelo de datos: config vs contenido
Regla: **`site.json` = hechos independientes del idioma** (precios, IDs, contacto, media src, orden de secciones, tema). **`content/<locale>.json` = todo texto visible** (incluido alt, hints de placeholder, mensajes de WhatsApp, meta SEO). Ningún texto humano en `site.json` salvo nombres propios.

Cambios al borrador:
- `pricing.menus` + `media.menus` repiten la lista de IDs → unificar en un catálogo: `"menus": [{ "id":"brasa", "pricePerGuest":85, "minGuests":4, "media":"menu.brasa", "diet":["gluten-free-option"] }]`. Igual para `extras[]` (`{ "id":"waiter", "flat":140 }` | `{ "id":"wine", "pricePerGuest":32 }`).
- `media` plano con claves con punto (`"hero"`, `"menu.brasa"`, `"gallery.g1"`): un solo registro validable; las secciones referencian claves.
- `sections[]` admite `variant` y `props`: `{ "id":"menus", "enabled":true, "nav":true, "variant":"cards", "props":{ "showPrices":true } }`. El orden del array = orden de render.
- `stats.years` derivado de `foundedYear` (evita incoherencias). `reviews` reales van en `site.json` con `lang` (una reseña no se traduce: se muestra en su idioma original con `lang=""`); solo rating/count agregado.
- `theme.googleFonts` → sustituir por `theme.fonts: [{ "family":"Fraunces", "src":"media/fonts/fraunces-var.woff2", "weight":"300 800" }]` (self-host: rendimiento, CSP, RGPD — sentencia LG München 2022). Google Fonts queda como opción explícita, no por defecto.
- `legal[].href:"#"` → páginas reales: `pages: [{ "id":"privacy", "slug":{"es":"privacidad","ca":"privacitat","en":"privacy"} }]` con texto en `content/<l>.json → pages.privacy` (LSSI obliga a aviso legal).

Forma de `content/es.json`:
```json
{ "meta": { "title": "…", "description": "…", "ogAlt": "…" },
  "ui":   { "nav.open": "Abrir menú", "wa.cta": "Reservar por WhatsApp", "price.from": "desde {price}/pers." },
  "wa":   { "default": "Hola {chef}, quería información…", "quote": "Menú {menu}, {guests} personas, {date}. Estimado {total}." },
  "sections": { "hero": { "eyebrow":"…", "title":"…", "cta":"…" },
                "menus": { "title":"…", "items": { "brasa": { "name":"…", "courses":["…"] } } } },
  "media": { "hero": { "alt":"…", "hint":"Vídeo 8–12 s: manos emplatando a contraluz, sin audio" } },
  "pages": { "privacy": { "title":"…", "body":["…"] } } }
```

## 4. Sistema de secciones
`src/sections/index.mjs`: `export const registry = { hero, marquee, about, … }`, cada entrada:
`{ id, render(ctx) => string, css?: url, client?: url, needs?: ['pricing'], validate?(sectionCfg, content) => string[] }`.
`ctx = { site, section, locale, t, tx(path), media(key, opts), money(n), url(path), h, raw }`. `render` es **pura** (sin I/O, sin `Date.now`) → snapshot-testeable. Cada sección pinta su `<section id aria-labelledby>` con un `<h2>`; solo `hero` lleva el `<h1>`. El build **solo incluye CSS/JS de secciones activas**. Añadir sección = crear carpeta + 1 línea en el registro + claves en content; el validador avisa si falta algo. Desactivar = `enabled:false` (también la quita de nav, sitemap de anclas y CSS).

## 5. i18n
- Rutas: idioma por defecto en `/`, resto en `/<locale>/` (`/ca/`, `/en/`); páginas en `/<locale>/<slug>/`. Sin redirección automática por `Accept-Language` (rompe SEO/caché); como mucho un aviso no intrusivo con JS.
- `t(key, vars)`: busca en locale → `defaultLocale` → **error en `--strict`**, aviso en dev (y marca visible `⟦key⟧`). Interpolación `{var}`; plurales con `Intl.PluralRules` (`"guests": {"one":"…","other":"…"}`); moneda/fecha con `Intl.NumberFormat(locale, {style:'currency', currency})`.
- `<html lang>`, `<link rel="alternate" hreflang>` recíprocos para todos + `x-default` → `/`; `<link rel="canonical">` propio; `og:locale` + `og:locale:alternate`; sitemap con `xhtml:link`.
- Selector de idioma = enlaces normales (`<a hreflang lang>`), con JS conserva el `#ancla`.
- Añadir idioma: añadir a `site.locales` y `localeNames`, copiar `content/es.json` → `fr.json`, `npm run validate` lista claves faltantes. Previsto `dir` para RTL (`localeDir: {"ar":"rtl"}`) y CSS con propiedades lógicas (`margin-inline`, `inset-inline`) desde el día 1.

## 6. Render, file:// y mejora progresiva
- Todo pre-renderizado. **Rutas relativas** calculadas por `paths.rel(fromPage, asset)` (no `/assets/…`), para que funcione en `file://`, subcarpeta o dominio.
- **Riesgo file://**: `<script type="module">` y `fetch()` fallan en `file://` (CORS, origen `null`). Decisión: el build concatena `client/boot.js` + `*.client.js` + `shared/*.js` en **un único script clásico** `assets/app.<hash>.js` (IIFE, `defer`). Los ficheros cliente no usan `import`; `shared/*.js` usan patrón isomórfico (`globalThis` + `export` que el bundler elimina). Test que prohíbe `import` en `client/`. Datos para el cliente (precios, plantillas WA) en `<script type="application/json" id="site-data">` (no ejecutable, compatible con CSP).
- Módulos: `<div data-module="configurator">`; `boot.js` mapea nombre → `init(el, data)`; errores aislados por módulo (`try/catch`, un módulo roto no tumba los demás). `<html class="no-js">` → `js` al arrancar.
- Sin JS: configurador = tabla de precios estática (generada con el **mismo** `shared/pricing.js`) + enlace WhatsApp con mensaje genérico; nav = ancla al `<footer>` con enlaces; tema = `prefers-color-scheme`/`defaultMode`; marquee estático. Con JS: estimador en vivo, `wa.me/<num>?text=` prellenado, toggle de tema (localStorage en try/catch).
- Formularios: no hay backend; contacto = WhatsApp, `tel:`, `mailto:`. Punto de extensión `contact.formEndpoint` (vacío = no se pinta formulario).

## 7. Contrato de media / placeholders
Entrada en `site.json`: `{ "type":"photo|video|review|map", "src":"", "poster":"", "ratio":"4/5", "focal":"50% 30%", "widths":[480,960,1600], "span":"tall" }`. Texto en `content.media.<key>`: `{ alt, hint, caption? }`.
`media(key, { sizes, priority })`:
- `src` vacío → `<figure class="ph ph--photo r-4-5" data-ph="photo">` con etiqueta grande visible **FOTO / VÍDEO / RESEÑA** + `hint` (qué debe ir) + clave (`menu.brasa`) para localizarla; `role="img" aria-label="Pendiente: foto — {hint}"`. Mismo ratio que el real → **CLS 0** al sustituir.
- foto real → `<picture>` AVIF/WebP/JPG con `srcset`, `width/height`, `loading=lazy decoding=async`; `priority` (hero) → `fetchpriority=high`, sin lazy, `<link rel=preload>`.
- vídeo real → `<video muted playsinline loop preload="none" poster>`; autoplay solo si no `prefers-reduced-motion` y en viewport (IntersectionObserver); botón pausa (WCAG 2.2.2).
- reseña placeholder → tarjeta "RESEÑA" con autor/texto ficticio marcado `data-placeholder`. **JSON-LD de rating nunca se emite con placeholders** (aunque `includeRatingSchema:true`): datos falsos en schema = riesgo de penalización.
- `scripts/check-placeholders.mjs` lista placeholders pendientes; `--strict` (producción) falla si quedan.

## 8. Accesibilidad (WCAG 2.2 AA)
Skip-link, landmarks (`header/nav/main/footer`), un `h1`, jerarquía validada en test sobre el HTML generado, foco visible (`:focus-visible`, 3:1), objetivos ≥ 44 px, botón de menú con `aria-expanded/aria-controls`, marquee con duplicado `aria-hidden` y pausa, `prefers-reduced-motion` desactiva parallax/contadores, FAB de WhatsApp con `aria-label` traducido y sin tapar contenido (safe-area-inset). Test de **contraste** de los tokens (texto/fondo y acento/fondo, ambos temas) calculado en Node: ≥ 4.5:1.

## 9. Rendimiento (presupuestos, `check-budgets.mjs` falla el build)
HTML ≤ 50 KB gz/página · CSS crítico inline ≤ 14 KB, CSS total ≤ 25 KB gz · JS ≤ 15 KB gz · fuentes ≤ 2 woff2 subset ≤ 120 KB total, `font-display: swap` + `size-adjust` · imagen LCP ≤ 180 KB · peso inicial ≤ 600 KB sin vídeo · vídeo nunca en carga inicial (solo póster). Objetivos: LCP < 2,5 s (4G lento), CLS < 0,05, INP < 200 ms, Lighthouse ≥ 95. Assets con hash en nombre → cache inmutable. Fluid type con `clamp()` y container queries; probar 320 px → 3840 px (cap de ancho de línea y `max-inline-size` en 4K).

## 10. Seguridad
- Escape por defecto: `h\`\`` escapa todo; `raw()` explícito y auditado por grep en test. Texto enriquecido de content limitado a `**negrita**`, `*cursiva*`, `[enlace](https://…)` con allowlist de esquemas (`https`, `mailto`, `tel`, `wa.me`).
- CSP generada por `csp.mjs` con **hashes sha256** de cada `<style>`/JSON inline: `default-src 'none'; script-src 'self'; style-src 'self' 'sha256-…'; img-src 'self' data:; media-src 'self'; font-src 'self'; connect-src 'none'; frame-src <solo si mapEmbedUrl>; base-uri 'none'; form-action 'none'; object-src 'none'`. En `<meta>` (vale para file://) + `dist/_headers` con `frame-ancestors 'none'`, HSTS, `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`. Cero atributos `style=""`: ratios como clases `.r-4-5` generadas desde los ratios usados en config, para no necesitar `'unsafe-inline'`.
- Enlaces externos `rel="noopener noreferrer"`. Mapa: imagen estática + enlace, no iframe por defecto (privacidad y CSP).
- Validación de config: WhatsApp solo dígitos E.164, URLs `https:`, emails, IDs `[a-z0-9-]`.

## 11. Puntos de extensión
Secciones (registro), variantes por sección, idiomas, tema (tokens CSS en `site.theme.tokens` → `:root` generado, con modo claro/oscuro), páginas (`pages[]`), fuentes, `formEndpoint`, analítica (adaptador `analytics: {provider, id}` apagado por defecto y solo tras consentimiento), y hooks de build: `site/plugins.mjs` exportando `{ beforeRender(ctx), afterPage(html, page), emit() => [{path, content}] }`.

## 12. Validación y tests (todo repetible con `npm run check`)
`validate.mjs`: forma de `site.json` (validador propio mínimo, sin Ajv), secciones activas existen en registro, IDs de menú/extras/media coherentes entre config y cada locale, claves faltantes por idioma. Tests `node --test`: unit (escape, `t`/fallback/plurales, pricing incl. mínimo de comensales y `minimumSpend`, mensaje WA codificado), snapshot por sección, y estáticos sobre `dist/` (un h1, ids únicos, alt/aria en todo media, enlaces internos y hreflang recíprocos resuelven, CSP sin `unsafe-*`, sin `import` en app.js, presupuestos).

## 13. Riesgos y trade-offs
- Sin dependencias = reinventar bundler/validador/servidor mínimos; mitigado manteniéndolos pequeños y testeados. No optimizamos imágenes en build (sin `sharp`): el chef debe subir variantes, o script opcional con `ffmpeg`/`cwebp` si están instalados.
- Script clásico único (por file://) renuncia a code-splitting; aceptable con 15 KB.
- One-page por idioma: SEO long-tail limitado (menús/zonas sin URL propia). Extensible a páginas por menú vía `pages[]` si marketing lo pide.
- Dirección física: un chef a domicilio puede no querer publicarla; propongo `contact.address.public:boolean` y `areaServed` en JSON-LD (`LocalBusiness`/`FoodEstablishment` como service-area business).
- Creatividad (animaciones, vídeo de fondo) vs presupuestos: todo efecto debe ser CSS-first, opt-in por sección y degradable.
