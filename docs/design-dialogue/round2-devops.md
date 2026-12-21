# Ronda 2 — DevOps (respuesta a arquitecto, marketing y fullstack)

## Acuerdos
- **Con todos**: Node 22 sin dependencias, `node --test`, funciones de render puras, fuentes autoalojadas (sin Google Fonts), sin redirección por `Accept-Language`, `t()` con *fallback* y modo `--strict`, assets con hash y caché `immutable`.
- **Con arquitecto**: rutas relativas, `--strict` que falla si quedan placeholders o rating schema con datos de demo, solo se empaqueta CSS/JS de secciones activas, `default-src 'none'`, mapa sin iframe por defecto.
- **Con marketing**: nada de `AggregateRating`/`Review` en JSON-LD (el test lo comprueba), sin iframe de Maps ni YouTube ⇒ sin banner de cookies y `frame-src 'none'`. Analítica fuera de v1 (con `Ref:` en el mensaje de WhatsApp basta para medir).
- **Con fullstack**: `src/js/lib` puro e importable desde Node, mejora progresiva y presupuestos de tamaño.

## Desacuerdos (con razón)
1. **Fullstack: ES modules + `import()` dinámico → NO.** Chrome/Edge en Windows bloquean `<script type="module">` desde `file://` (origen `null`), así que la web se abriría sin JS al hacer doble clic en `dist\index.html`. Además, reescribir imports con hash añade un grafo de hashes que no aporta nada con ~15 KB. **Gana el script clásico único del arquitecto**, con un matiz mío: el *código fuente* sí son ES modules (para que los tests de Node los importen tal cual) y el build los aplana. `bundle.js` (~60 líneas) los ordena topológicamente, quita `import` y `export` y lo mete todo en una IIFE `'use strict'`. Reglas: solo `import { a } from './x.js'` estático y relativo, sin `as`, sin `default`, sin `import *` y nombres de nivel superior únicos. El build falla si se rompe alguna. Así el arquitecto no necesita el truco de `globalThis`.
2. **Fullstack: `<style>` inline para los tokens, `style="aspect-ratio:…"` y script de tema inline → NO.** Los tokens del config van a `tokens.generated.css`, concatenado al CSS principal. Los ratios y *spans* van como clases (`.r-4-5`, `.span-tall`) generadas a partir de los valores que aparecen en el config. El tema sin parpadeo usa `theme-init.<hash>.js`: un script externo, síncrono, en `<head>` y de menos de 400 B. Por el contrario, cambiar estilos desde JS con CSSOM (`el.style.setProperty('--x', v)`) **sí está permitido** por la CSP, así que el brillo de brasa de marketing funciona igual.
3. **Arquitecto: CSS crítico inline con hash sha256 → fuera de v1.** Un solo CSS de ≤25 KB gz cacheado no justifica separar el crítico y mantener hashes. Si algún día hace falta, `csp.js` ya sabrá calcularlos.
4. **Arquitecto: `.mjs` → `.js` con `"type":"module"`.** Es una convención y no cambia nada técnico. Evita problemas de MIME en servidores viejos.
5. **Fullstack: `<form>` GET a `wa.me` sin JS → mejor un `<a href="https://wa.me/…">` con mensaje genérico.** Así se mantiene `form-action 'none'`. Con un form habría que permitir `https://wa.me https://api.whatsapp.com`, porque `wa.me` redirige y Chrome comprueba también la redirección.

## Concesiones (recorto de mi ronda 1)
- Fuera de v1: **Docker, nginx y su generación desde `headers.json`**, **precompresión `.gz`** (la CDN ya comprime; el presupuesto se sigue midiendo con `zlib`), live-reload por SSE (en `dev` se recarga con F5), `test:report` en JUnit, `manifest.webmanifest`, `run.sh`, `check` como script aparte (los tests ya hacen el parse con `vm.Script`) y los jobs de CI e2e, docker y deploy.
- `basePath` sobra con rutas relativas. Solo hace falta `site.url` para canonical, hreflang, sitemap y OG.
- Adopto los presupuestos del arquitecto, que son más estrictos, en `site.budgets` como fuente única.

## Punto 3 — CSP sin `unsafe-inline`: qué implica
- `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; media-src 'self'; manifest-src 'self'; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'`. En las cabeceras se añade además `frame-ancestors 'none'`.
- **JSON-LD y `<script type="application/json" id="site-data">`** son bloques de datos que el navegador no ejecuta, así que la CSP no los bloquea y **no necesitan hash**. Obligatorio: serializarlos con `<`→`\u003c` y U+2028/2029 escapados, y comprobarlo en un test.
- Cero `style=`, `on*=` y `<script>` ejecutables inline. El test HTML lo vigila.
- Una sola fuente de verdad, `deploy/headers.json`, de la que salen: `<meta http-equiv="CSP">` en cada página (funciona en `file://` y GitHub Pages; ahí `frame-ancestors` se ignora), `dist/_headers` (Cloudflare Pages/Netlify, hosting recomendado) y las cabeceras de `serve.js`. Así una violación se ve ya en `localhost`.

## Punto 2 — `sites/<slug>/` + `--site`: lo adopto
`src/` = motor, `sites/lumbre/` = instancia. El borrador `src/config/site.json` pasa a `sites/lumbre/site.json`. Por defecto `--site sites/lumbre --out dist`. **Test clave**: un `tests/fixtures/mini-site` (2 idiomas, 3 secciones) también compila, lo que demuestra que el motor no depende de Lumbre. Problema de `file://`: un enlace a `ca/` abre el listado de la carpeta. Por eso `--target file` hace que `ctx.url()` añada `index.html`; el destino `web` (por defecto) enlaza a carpetas limpias.

## POSTURA FINAL
1. **JS cliente**: el código fuente son ES modules estáticos y la salida un único `app.<hash>.js` clásico con `defer`, más `theme-init.<hash>.js` síncrono. Sin `import()` ni reescritura de imports.
2. **Instancias**: `sites/<slug>/{site.json, content/<l>.json, media/}` y CLI `--site --out --target web|file --strict`.
3. **CSP estricta sin `unsafe-inline` ni hashes en v1.** JSON-LD y datos como bloques no ejecutables escapados, tokens en CSS generado y ratios como clases. Fuente única en `headers.json` → meta + `_headers` + `serve.js`.
4. **v1 =** build, validación, tests estáticos (config, i18n, HTML/a11y, enlaces, hreflang, JSON-LD sin rating, presupuestos, build doble con hashes idénticos, cabeceras vía `serve.js`), `sitemap.xml`, `robots.txt`, `404.html`, `_headers`. CI con un job `verify` en matriz ubuntu + windows y actions fijadas por SHA. Playwright opcional (se salta si no está instalado) y fuera de `verify`. Sin Docker, nginx, `.gz` ni deploy automático.
5. **Reparto, en paralelo contra el contrato de `DECISIONS.md`.**
   - **Mío**: `package.json`, `src/core/{build,load,validate,i18n,paths,assets,bundle,css,csp,seo,html}.js` (en `html.js` va el escape `h```/`raw`, porque es seguridad), `scripts/{build,dev,serve,validate,placeholders,new-site,e2e}.js`, `scripts/run.ps1`, `deploy/headers.json`, `.github/workflows/ci.yml` y `tests/{config,i18n,html,build,headers,bundle}.test.js`.
   - **Del fullstack**: `src/sections/<id>/`, `src/layout/`, `src/styles/`, `src/client/` y `src/shared/{pricing,whatsapp,media}.js`, más sus `tests/unit/*` y snapshots por sección.
   - **Contenido**: `sites/lumbre/` con la copy de marketing.
   - **Orden**: primero yo entrego el esqueleto en verde con una sección `hero` de prueba. Mientras, el fullstack hace tokens, CSS y las librerías puras con sus tests. Después monta las secciones en el registro y mis tests estructurales pasan a validar la salida real.
6. **Comandos que verá el usuario** (en Windows: `powershell -ExecutionPolicy Bypass -File scripts\run.ps1 <tarea>`, que comprueba Node ≥ 22 y usa `npm.cmd`):
   - `npm run build` · `build -- --site sites/x --out dist-x --target file`
   - `npm run dev`: compila, vigila cambios y sirve en http://127.0.0.1:4321
   - `npm run serve`: sirve `dist/` con las cabeceras de producción
   - `npm run validate`
   - `npm test`
   - `npm run verify`: validate, build y test, lo mismo que CI
   - `npm run placeholders [-- --strict]`
   - `npm run new-site -- <slug>`
   - `npm run e2e`: opcional
   - `npm run clean`
