# 0009. SEO, GEO y landings

- Estado: Aceptado (R2 y R17 aplicados, más los hallazgos P1 de devops de review-seo-geo)
- Fecha: 2026-12-21 · Responsable: DEVOPS (`seo.js`, `llms.js`, build) / FULLSTACK (contenido)
- Nota: P-A (analítica a v2) sigue por decidir

## Contexto
El cliente pidió que la web capte demanda local («chef privado Barcelona/Sitges/Maresme», empresas) y que la citen los buscadores y los asistentes de IA, sin datos inventados y sin cookies.

## Decisión
- **`core/seo.js` es puro** (recibe strings y devuelve strings) y genera el `<head>`:
  - title y description propios de cada idioma y landing (longitud y unicidad en `validate`);
  - canonical, hreflang recíprocos y `x-default`, OG y Twitter, robots y `theme-color`;
  - la CSP en `<meta>`;
  - `og:image` (+ `width`/`height` 1200×630 y `alt`) desde `landings[].ogImage` o `seo.ogImage`; el build falla si el fichero no existe;
  - JSON-LD `@graph`: `WebSite`; `LocalBusiness`/`FoodEstablishment` y `Person` **idénticos en todas las páginas de un idioma** (salen del contenido de la home); `areaServed` con un `City` por municipio (`zones[].areaServed`) o el nombre de la zona, sin duplicados; `contactPoint` de reservas (WhatsApp, idiomas, `hoursAvailable`) y `ReserveAction`; `priceRange` calculado de los menús; `Service` con un `Offer` por menú y, en una landing con zona, solo esa zona; `FAQPage` si hay FAQ y `BreadcrumbList` en las landings.
- **Nunca `AggregateRating`** con `demo:true` o `verified:false`. Hay doble guardia, en `validate` y en `seo`.
- **Archivos**: `sitemap.xml` con `xhtml:link` alternates, `_headers` y `robots.txt` (`Disallow: /` mientras haya `demo`; si no, `seo.aiCrawlers` = `allow|block` para GPTBot, ClaudeBot y el resto).
- **GEO**: `core/llms.js` genera `llms.txt` (idioma por defecto, con enlaces) y `llms-full.txt` (todos los idiomas) **a partir del contenido**, nunca escritos a mano. El contenido citable es `about.facts[]` (strings «Etiqueta: valor»), la FAQ en lenguaje natural y la barra de confianza. Nombre, dirección y teléfono son los mismos en todas partes.
- **Lecturas fijas**: el SEO lee rutas concretas del contenido: `meta.{title,description,serviceName}`, `about.{jobTitle,bio,facts[]}` (`bio` opcional y en tercera persona; la biografía visible en primera persona no se cita), `menus.items.<id>.{name,tagline,dishes[]}`, `zones.<id>.{name,places}`, `extras.<id>.name`, `faq.items[{q,a}]` y `landings.<slug>.landing.name`. Si falta una clave obligatoria, la detecta `validate`. No se prueban varias rutas candidatas.
- **Landings** (`site.landings[]` = `{slug, zone, sections}`):
  - las `sections` son un subconjunto de `site.sections`;
  - el contenido es `content.landings.<slug>` fusionado en profundidad sobre la base;
  - las secciones reciben `ctx.page = {type, slug, zone}`;
  - el configurador preselecciona la zona.
- **Medición sin cookies**: el `Ref` del mensaje de WhatsApp lleva la fuente y el origen (`W-BRASA-8-SITGES`). La analítica externa es opcional (`analytics.provider`) y solo entonces se añade su origen a la CSP.
- Los datos de ejemplo se marcan «EJEMPLO» mientras `verified:false`, la web lleva `noindex` con `demo:true` y `--strict` falla mientras quede cualquiera de las dos cosas.

## Consecuencias
+ Una landing nueva es solo datos: una entrada en `site.json` más los textos. Hereda SEO, JSON-LD y sitemap.
+ Lo que se dice en `llms.txt` y en el JSON-LD es lo mismo que se ve en la página.
− Las landings son variaciones de la home (mismas secciones y contenido fusionado), no páginas libres. Blog y recetas quedan para v2 (`pages[]`), con su propio ADR.
− Cambiar la forma del contenido obliga a tocar `seo.js` y `llms.js` a la vez, que es justo lo que se busca.

## Alternativas descartadas
- **Meta y JSON-LD inyectados por JS**: no todos los rastreadores ejecutan JS y además choca con la CSP.
- **Plantillas propias por landing**: duplican secciones. La fusión de contenido da textos únicos sin código nuevo.
- **`llms.txt` escrito a mano**: se desincroniza de precios y zonas.
- **Lecturas tolerantes con varias rutas** (v1): esconden errores de contenido que `validate` debe detectar.
