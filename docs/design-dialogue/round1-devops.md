# Ronda 1 — Propuesta DevOps (build, calidad, CI/CD, despliegue, seguridad)

## 0. Principios
- **Cero dependencias en runtime y en el camino crítico** (build, dev, tests, validación): solo Node 22 (`node:test`, `node:http`, `node:crypto`, `node:zlib`, `fs.cp`, `--watch`). `package.json` con `"type":"module"`, todo en `.js` (evita el MIME de `.mjs` en nginx antiguos).
- **Un solo comando que haga lo mismo en todas partes**: `npm run verify` = lo que ejecuta CI. Los wrappers `.ps1`/`.sh` solo lo llaman.
- **Build determinista** (mismas fuentes ⇒ mismos hashes) y **funciones puras**: las plantillas no leen disco ni usan `Date.now()`; todo entra por `ctx`.
- **Una única fuente para las cabeceras de seguridad** (`deploy/headers.json`) de la que se generan nginx, `_headers` (Netlify/Cloudflare) y las del servidor local, para que un fallo de CSP se vea ya en `localhost`.
- Dependencias **opcionales** solo para e2e/capturas (Playwright). Si no están instaladas, esos tests se marcan como `skip`, no fallan.

## 1. Comandos (npm scripts + wrappers)
| npm | Qué hace |
|---|---|
| `build` | `node scripts/build.js` → `dist/` (modo prod) |
| `dev` | build en modo dev + watch de `src/` + servidor con live-reload (SSE `/__reload`, solo en dev) |
| `serve` | sirve `dist/` tal cual con las cabeceras de producción (`PORT`, por defecto 4321, bind 127.0.0.1) |
| `validate` | valida `site.json` + contenidos i18n (sin build) |
| `check` | `node --check` sobre todo el JS + test de variables CSS |
| `test` | `node --test tests/` (unit + config + i18n + html + build + headers) |
| `test:report` | igual con `--test-reporter=junit` → `reports/junit.xml` (+ `spec` en consola) |
| `e2e` | Playwright opcional: capturas multi‑viewport → `reports/screenshots/` |
| `verify` | `validate` → `check` → `build` → `test` (lo que corre CI) |
| `clean` | borra `dist/` y `reports/` |
| `docker:build` / `docker:run` / `docker:smoke` | imagen nginx, arranque en :8080, `curl` de cabeceras |

- `scripts/run.ps1 <tarea>` (PowerShell 5.1 y 7): comprueba Node ≥ 22, `$ErrorActionPreference='Stop'`, ejecuta `npm run <tarea>` y propaga `exit $LASTEXITCODE`. Uso: `powershell -ExecutionPolicy Bypass -File scripts\run.ps1 verify`.
- `scripts/run.sh <tarea>`: equivalente bash (`set -euo pipefail`). `.gitattributes`: `*.sh eol=lf`, `*.ps1 eol=crlf`.
- Código Windows‑safe: rutas con `path`/`fileURLToPath`, URLs siempre con `path.posix`; normalizar CRLF al leer JSON/plantillas.

## 2. Pipeline de build (`scripts/build.js`, exporta `build({ outDir, mode }) → { pages, assets }`)
1. Cargar y **validar** config + contenidos (aborta con errores legibles por ruta: `content/ca.json › menus.brasa.title falta`).
2. CSS: concatenar `src/assets/css/main.css` resolviendo `@import` relativos; inyectar los `theme.tokens` del config como fichero generado (no `style=` inline). Minificado ligero (comentarios/espacios).
3. JS: hash de abajo arriba (hojas primero) y reescritura de los `import './x.js'` relativos a su nombre con hash. Contrato: solo imports estáticos relativos.
4. Assets → `dist/assets/<nombre>.<hash8>.<ext>`; `dist/asset-manifest.json` (mapa lógico → hasheado) para tests.
5. Páginas: `dist/index.html` (es, por defecto), `dist/ca/index.html`, `dist/en/index.html`; idiomas desde `site.locales`. Añadir un idioma = añadir `content/<xx>.json` y la clave en `locales`.
6. `404.html` (idioma por defecto + enlaces a los demás), `sitemap.xml` con `xhtml:link` alternates + `x-default`, `robots.txt` con `Sitemap:`, `manifest.webmanifest` (nombre, colores del tema, iconos de `src/static/`), copia de `src/static/` (favicon SVG, iconos, fuentes, og-image).
7. Precompresión `.gz` (zlib) para `gzip_static` de nginx; generar `dist/_headers`, `dist/_redirects` y `.nojekyll`.
8. `site.basePath` (por defecto `/`) para soportar GitHub Pages en subcarpeta; todas las URLs internas vía `ctx.url()`.
- Presupuestos (fallan el test): HTML ≤ 60 KB, CSS ≤ 40 KB gz, JS ≤ 25 KB gz por página.

## 3. Estrategia de tests (`tests/`, todos con `node:test`)
Helper `tests/lib/html.js`: tokenizador mínimo de etiquetas/atributos (suficiente porque controlamos el HTML generado). `tests/html.test.js` hace `build()` una vez en un directorio temporal (`before`).
- **unit/** (funciones puras de `src/lib/`): estimador de precio (precio por menú × comensales, `minGuests` por menú, `minimumSpend`, extras `pricePerGuest` vs `flat`, límites min/max, redondeo); `waLink()` (solo dígitos, 8–15, `text` codificado); `t()` i18n (interpolación `{var}`, fallback a idioma por defecto); `esc()` HTML; render de placeholder media.
- **config.test.js**: campos obligatorios; `defaultLocale ∈ locales`; ids de `sections` únicos y cada uno con plantilla existente; `pricing.menus` ⇔ `media.menus` ⇔ `content.*.menus` mismas claves; `minGuests ≤ defaultGuests ≤ maxGuests`; URLs `https://`; `geo` en rango; WhatsApp `^\d{8,15}$`; tokens de tema con nombre `--…` existente en `tokens.css`.
- **i18n.test.js**: paridad profunda de claves entre idiomas (lista de rutas que faltan/sobran), sin cadenas vacías, mismas variables `{x}` por clave, arrays estructurados con la misma longitud.
- **html.test.js** (por página): `<!doctype html>`; `<html lang>` = idioma; exactamente un `<h1>`; `<title>` y `meta description` no vacíos y con longitud razonable; todo `<img>` con `alt` (vacío solo si decorativo); **ids únicos**; cada `href="#x"` tiene un `id="x"`; enlaces internos apuntan a ficheros existentes en `dist/`; `hreflang` completo (todos los idiomas + `x-default`) y `canonical` absoluto propio; JSON‑LD: `JSON.parse` ok, `@context` schema.org, `@type` esperado, `address`/`telephone`/`url` presentes; enlaces `wa.me` válidos; **sin** `undefined`, `null`, `NaN`, `[object Object]`, `{{`; sin `<script>` inline (salvo `application/ld+json`) ni atributos `style=`/`on*=` (CSP); `target="_blank"` ⇒ `rel="noopener"`; nº de placeholders `data-placeholder` = nº de media con `src` vacío, cada uno con su etiqueta (FOTO/VÍDEO/RESEÑA).
- **css.test.js**: todo `var(--x)` está definido (en CSS o en tokens del config); aviso de tokens no usados; llaves equilibradas.
- **js**: `node --check` de `src/**/*.js` y `scripts/**/*.js`; `src/lib/` se importa en Node sin DOM.
- **build.test.js**: existen sitemap (N URLs × alternates), robots, manifest (JSON válido, iconos existen), 404; todo asset referenciado existe y no hay huérfanos; **build doble ⇒ hashes idénticos**; presupuestos de tamaño.
- **headers.test.js**: arranca `serve.js` en puerto 0 y comprueba CSP, HSTS, nosniff, caché `immutable` en assets, `no-cache` en HTML, 404 real con `404.html`; y que `deploy/nginx/security-headers.conf` está sincronizado con `headers.json`.
- **e2e (opcional, Playwright)**: viewports 320, 375, 768, 1024, 1440, 2560, 3840 × cada idioma; capturas; `scrollWidth ≤ innerWidth` (sin scroll horizontal); **0 errores de consola** (detecta violaciones de CSP); anclas de nav; el configurador actualiza el total; cambio de idioma; `href` de WhatsApp. Axe‑core opcional.

## 4. Seguridad y cabeceras (`deploy/headers.json`)
- CSP: `default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; frame-src <solo si mapEmbedUrl>; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`. Orígenes extra se **derivan del config** (mapa, fuentes externas).
- Propongo **auto‑alojar las fuentes** (woff2 en `src/static/fonts/`) en vez de Google Fonts: CSP más estricta, RGPD (sentencias UE sobre Google Fonts) y menos latencia. Si se mantiene `googleFonts`, el build añade `fonts.googleapis.com`/`fonts.gstatic.com`.
- Tema claro/oscuro sin FOUC con un script **externo** pequeño y bloqueante en `<head>` (sin inline ⇒ sin hashes CSP).
- `Strict-Transport-Security: max-age=31536000; includeSubDomains` (sin `preload` hasta confirmar dominio), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Cross-Origin-Opener-Policy: same-origin`, `X-Frame-Options: DENY`.
- Caché: `/assets/*` `public, max-age=31536000, immutable`; HTML/sitemap/manifest `no-cache`.
- Sin redirección automática por `Accept-Language` (malo para SEO/crawlers); como mucho, sugerencia de idioma en cliente.

## 5. Docker + nginx
- `Dockerfile` multi‑stage: `node:22-alpine` (`npm run verify` dentro, así la imagen nunca se construye con tests rojos) → `nginxinc/nginx-unprivileged:<versión fijada>-alpine`, puerto 8080, usuario no root, `HEALTHCHECK`. `.dockerignore` (node_modules, reports, .git).
- `deploy/nginx/default.conf`: `server_tokens off`, `gzip_static on`, `try_files $uri $uri/ =404`, `error_page 404 /404.html`, `include security-headers.conf` (generado), MIME para `.webmanifest`.
- `scripts/docker-smoke.sh` / `.ps1`: build, run, `curl -I` y comprobación de cabeceras, stop.

## 6. CI (GitHub Actions, `.github/workflows/ci.yml`)
- Disparadores: push/PR + `workflow_dispatch`. `permissions: contents: read`; `concurrency` por rama. Actions **fijadas por SHA**.
- Job `verify`: matriz `ubuntu-latest` + `windows-latest` (Windows ejecuta `pwsh scripts/run.ps1 verify` para probar el wrapper y las rutas). Sin `npm ci` mientras no haya dependencias. Sube `dist/` y `reports/` como artefactos.
- Job `e2e` (opcional, solo `workflow_dispatch` o rama main): instala Playwright + Chromium con caché, sube capturas.
- Job `docker` (main): build + smoke.
- Job `deploy` (main, tras `verify`): permisos mínimos solo ahí (`pages: write`, `id-token: write`, o token de Cloudflare como secreto).

## 7. Hosting estático (recomendación)
1. **Cloudflare Pages o Netlify** (preferente): gratis, CDN, HTTPS, y leen `_headers`/`_redirects` ⇒ CSP/HSTS reales. Publicar `dist/`, comando `npm run build`.
2. **Docker + nginx** en VPS/servidor propio: control total, mismas cabeceras.
3. **GitHub Pages** solo como demo: no permite cabeceras propias (CSP solo vía `<meta>`, sin `frame-ancestors` ni HSTS a medida); requiere `basePath`.

## 8. Contrato que necesito del fullstack (para trabajar en paralelo)
- `src/config/site.json` (global) + `src/content/<locale>.json` (textos; mismas claves en todos).
- `src/lib/*.js` — **puro, sin DOM, compartido build+cliente**: `price.js` → `estimate(pricing, { menu, guests, extras }) → { base, extras, total, belowMinimum, warnings }`; `whatsapp.js` → `waLink(number, text)`, `buildMessage(t, state)`; `i18n.js` → `t(dict, path, vars)`; `html.js` → `esc`, `attrs`, plantilla etiquetada `html`.
- `src/templates/layout.js` → `export function renderPage(ctx) → string`.
- `src/sections/<id>.js` → `export default function render(ctx) → string`, un fichero por id de `sections`. `ctx = { config, content, locale, locales, t, url(locale, hash?), asset(path), alternates, mode }`.
- `src/assets/css/main.css` (entrada, `@import` relativos) + `tokens.css`; `src/assets/js/main.js` (entrada) + `src/assets/js/modules/<name>.js` con `export function init(el, ctx)` activado por `data-module="<name>"`.
- `src/static/` se copia tal cual a la raíz de `dist/`.
- Convenciones HTML: id de sección = id del config; placeholders con `data-placeholder="photo|video|review"` y texto visible; nada de `<script>`/`style=`/`on*=` inline; ratios de media vía clase/`data-ratio` (lista finita en CSS), no `style`.
- Yo entrego primero: `package.json`, `build.js` con secciones stub, `serve.js`/`dev.js`, validador, tests y wrappers; el fullstack sustituye los stubs sin tocar el pipeline.
