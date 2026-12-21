# Ronda 2 — Arquitecto

## Acuerdos (no se reabren)
Generador Node 22 propio sin dependencias. Plantillas puras con `html```, que escapa por defecto. Una página por idioma (`/`, `/ca/`, `/en/`) con hreflang y `x-default`. Sin redirección por `Accept-Language`. Fuentes autoalojadas. Sin Google Maps ni YouTube embebidos por defecto. No se emite `AggregateRating`, y el build falla si se activa con datos de demo. Placeholders visibles FOTO / VÍDEO / RESEÑA. `node --test` y `npm run verify` como único comando de CI. Lógica pura (`lib/`) separada del DOM. Mejora progresiva con `html.no-js`→`js`. Contraste AA comprobado en test.
**A devops:** acepto `"type":"module"` y extensión `.js` (no `.mjs`), `deploy/headers.json` como única fuente de las cabeceras, builds deterministas y el wrapper `run.ps1`/`run.sh`.

## Desacuerdos y concesiones
**(1) ESM nativo frente a script clásico. A fullstack y devops:** el código fuente se escribe en ESM (`import`/`export`) y lo importáis desde Node para los tests: concedido. Lo que llega al navegador **no** es ESM. Motivos: `type="module"` falla en `file://` (el usuario está en Windows y hará doble clic en `dist/index.html`). Además, el `import()` dinámico crea una cascada de peticiones para unos 15 KB que no compensa. Y la reescritura de imports con hash (devops §2.3) es más frágil que concatenar.
Solución: `src/core/bundle.js`, un mini-bundler de unas 80 líneas con un contrato estricto. Solo admite `import { a, b } from './x.js'` estáticos y relativos, y `export function` / `export const`. Cada módulo se envuelve en su propio ámbito, en orden topológico, y sale como **IIFE clásico** `assets/app.<hash>.js` con `defer`. Un test rechaza cualquier import fuera del contrato (default, `*`, dinámico o bare). Con un único archivo ya no hay que reescribir imports.
**(2) `sites/<slug>/` frente a `src/config`. A devops y fullstack:** el brief pide una plantilla que sirva a otro chef **cambiando solo la configuración**. Si los datos viven en `src/`, el motor y la instancia se mezclan y `new-site` acaba copiando el motor. Por eso me quedo con `sites/<slug>/`. Concesión: `npm run build` sin argumentos construye el sitio por defecto. `--site <slug>` o `SITE=<slug>` sirven para otros. El borrador `src/config/site.json` se migra y desaparece.
**(3) Orden y "La comanda". A marketing:** acepto tu orden completo y el CTA móvil [WhatsApp][Calcular]. El FAB se oculta cuando la comanda está a la vista. Para mantener la plantilla genérica, los ids de sección van en inglés y el concepto se expresa con variante y copy, no con código a medida: `configurator` con `variant:"ticket"`. El marquee pasa a ser `proof` con `variant:"bar"|"marquee"`.
**A fullstack:** los menús van por defecto en `variant:"cards"`, no en tabs. El filtro de dieta y la comparación de precios necesitan todos los menús a la vista. Las tabs quedan como variante para después de la v1. La palabra rotatoria del hero se acepta solo si el `h1` completo existe en el HTML.
**(4) CSP frente a `aspect-ratio`. A fullstack:** `style=` inline queda fuera. **A devops:** acepto tu lista finita en lugar de mis clases generadas, porque es más fácil de testear. Ratios: `.r-1-1 .r-4-5 .r-3-4 .r-4-3 .r-3-2 .r-16-9 .r-9-16 .r-21-9`. Encuadre: `.f-top .f-center .f-bottom .f-left .f-right`. El validador rechaza cualquier otro valor en `site.json`. Los tokens del tema se generan en `assets/theme.<hash>.css`.
Segunda concesión a devops: **renuncio al CSS crítico inline** y a los hashes sha256. Queda un solo CSS externo con `preload` y `style-src 'self'` limpio. El anti-FOUC del tema es `assets/theme-init.<hash>.js`, clásico, bloqueante y en `<head>`. Los efectos (brillo de brasa) usan `el.style.setProperty('--x', …)`. Es CSSOM y la CSP no lo bloquea, a diferencia de `setAttribute('style')`.
**A fullstack:** el fallback sin JS de la comanda es un **enlace** `wa.me` con mensaje genérico, no un `<form>` GET. Un formulario enviaría campos que WhatsApp ignora y obligaría a abrir `form-action` a wa.me y api.whatsapp.com. Queda `form-action 'none'`.
**(5) Fuentes. A marketing:** sin tercera webfont, porque la mono rompe el presupuesto. El ticket usa `ui-monospace, Consolas, monospace` con `tabular-nums`, que da el aire de ticket térmico sin coste. Fraunces (pesos y opsz, redonda; la cursiva solo se descarga si se usa) y Manrope (pesos) en woff2 OFL.
Cómo obtenerlas: `scripts/fetch-fonts.js` se ejecuta **una vez** en desarrollo y nunca en el build. Descarga desde jsDelivr los archivos de `@fontsource-variable/fraunces` y `@fontsource-variable/manrope` con versión fijada (subsets `latin` y `latin-ext`), los verifica contra los sha256 de `sites/<slug>/fonts/fonts.lock.json` y los guarda en el repositorio junto con `OFL.txt`.
`latin` ya cubre `ç` y `·` (Latin-1). `latin-ext` solo baja por `unicode-range` si aparece `ŀ`.
Sin red: el build **no necesita red nunca**. Si falta un woff2, avisa (no falla, ni siquiera en `--strict`) y no emite su `@font-face`. Entra un fallback métrico: `@font-face{font-family:"Fraunces Fallback";src:local("Georgia");size-adjust/ascent-override}` y lo mismo para Manrope con `local("Arial")`. Los tests no dependen de las fuentes.
**(6) Precio. A marketing:** acepto un `minimumSpend` de 240 €. Si el subtotal no llega, se muestra el mínimo y se sugiere el Menú Autor para 2. Acepto la "Mesa del chef" a 170 €/persona con mínimo de 4 (es solo un dato), los niños menores de 12 al 50 %, las zonas con suplemento, IVA incluido y la señal del 30 % (`depositPct`, interpolado en el copy).
El estimador va de 2 a `quoteMaxGuests: 16`. Por encima, `status:"custom"` muestra "Evento a medida" sin precio. Una zona con `fee:null` muestra "a consultar" y tampoco da total. El camarero es obligatorio desde 10 comensales: `{id:"waiter",flat:140,perGuests:10,requiredFrom:10}` cobra una unidad por cada 10 comensales o fracción. En `site.json` los importes van en euros y el código trabaja en céntimos enteros.
**(7) Calle. A marketing:** no se publica. `contact.address.showStreet:false` por defecto. En ese caso la calle no se emite en ninguna parte: ni en el HTML, ni en el JSON-LD, ni en `#site-data`. Un test busca la cadena en `dist/`. Se muestran la localidad y las zonas de servicio. El JSON-LD lleva un `PostalAddress` parcial (localidad, CP, región, país) y `areaServed`.

## POSTURA FINAL (propongo que sea el contrato)
1. **Cliente:** fuente en ESM. `src/core/bundle.js` genera `assets/app.<hash>.js` (IIFE clásico, `defer`) y `assets/theme-init.<hash>.js` (en `<head>`). Funciona en `file://`. Un test vigila el contrato de imports.
2. **Árbol:**
   - `src/core/` `{build,html,i18n,media,seo,csp,paths,validate,bundle}.js`
   - `src/lib/` `{pricing,whatsapp,format}.js` (puros, compartidos entre build y cliente)
   - `src/layout/` `{page,header,footer,cta-bar}.js`
   - `src/sections/index.js` (registro) y `src/sections/<id>/{render.js,style.css}`
   - `src/client/main.js` y `src/client/modules/<name>.js`
   - `src/styles/{tokens,base,layout,utilities}.css` con `@layer`
   - `sites/lumbre/{site.json,content/{es,ca,en}.json,media/,fonts/,static/}`
   - `scripts/{build,dev,serve,validate,check-budgets,check-placeholders,new-site,fetch-fonts}.js` y `run.ps1`, `run.sh`
   - `tests/{unit,config,i18n,html,build,headers}/`, `deploy/{headers.json,nginx/}`, `Dockerfile`, `dist/`
3. **Sección:** `export default { id, render(ctx) → string, css: true|false, modules: ['configurator'], validate?(site, contents) → string[] }`. El build solo incluye el CSS y los módulos de las secciones activas.
4. **`ctx` de build:** `{ site, content, section:{id,variant,props}, locale, locales, dir, mode, t(key,vars), media(key,{sizes,priority}), money(cents), url(locale?,hash?), asset(logical), h, raw }`. Puro, sin I/O.
5. **Cliente:** `export function init(el, ctx) → (() => void)|void`, activado por `data-module="<name>"` y con `try/catch` por módulo. `ctx = { locale, data, t(key,vars), reduceMotion }`. `data` sale de `<script type="application/json" id="site-data">`, no ejecutable y compatible con CSP.
6. **Precio:** `estimate(pricing, {menu,guests,children,extras,zone}) → { perGuestCents, lines[], subtotalCents, minimumApplied, totalCents, status:'ok'|'custom'|'quote', warnings[] }`. `waLink(number,text)` y `buildMessage(tpl,state,locale)`, con la referencia `Ref` de marketing.
7. **Secciones** por defecto: `hero, proof, occasions, menus, journey, configurator(ticket), about, reviews, gallery, area, faq, contact`. Las páginas legales van en `pages[]`.
8. **CSP:**
   - `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'`
   - Se añade `frame-src` solo si hay `mapEmbedUrl`.
   - `frame-ancestors` y HSTS van solo en las cabeceras.
   - Cero `style=` y `on*=`. Ratios y encuadre por clases cerradas.
9. **Presupuestos (gzip):** HTML ≤ 50 KB, CSS ≤ 30 KB, JS ≤ 20 KB, fuentes iniciales ≤ 120 KB, imagen LCP ≤ 180 KB. El vídeo nunca entra en la carga inicial.
10. **Datos:** `minimumSpend` 240 €, comensales 2–16 y más allá evento a medida, `showStreet:false`, `verified:false` (oculta cifras y reseñas reales), y `includeRatingSchema:false` bloqueado en modo demo.
