# Revisión SEO local y GEO de `dist/` (marketing, fase B)

Estado: `npm run verify` en verde (validate + build + 194 tests). `ca.json` y `en.json` tienen la misma forma de claves que `es.json`, los mismos `{placeholders}` y los mismos `*énfasis*` (comprobado con un script). Hay que pedir una **revisión nativa de ca y en antes de producción**.

**Cambios en `es.json`** (sin cambiar la forma de las claves):
- H1 con la palabra clave: «Chef privada en Barcelona. *Esta noche, el restaurante es tu casa.*». La idea de la marca se mantiene y la intención de búsqueda pasa a la señal principal.
- `meta.description` con la ciudad y lo que incluye. `hero.lead` con la horquilla de 2 a 16 personas.
- `reviews.lead` dejaba de ser verdad con datos de demo («publicadas en Google, sin filtros»). Ahora es neutro.
- `about.facts`: la zona con sus suplementos, el precio de 65 a 170 €, y la reserva con la antelación mínima y la señal. Así cada línea se puede citar sola.
- Landings: titles y H1 con «chef privado en Sitges», «chef a domicilio en el Maresme» y «chef privado para eventos de empresa en Barcelona». Los leads nombran municipios reales. Todos los títulos caben en ≤60 y las descripciones en ≤155, en los 3 idiomas.

**Lo que ya está bien**: hay un solo `h1` por página; el canonical apunta a la propia página; los hreflang son recíprocos y llevan `x-default` (también en las landings); `og:locale` y sus alternates son correctos; el `noindex` y el `Disallow: /` funcionan en demo; no se emite `AggregateRating`. El `@graph` tiene WebSite, LocalBusiness, Person, Service con 5 Offer, FAQPage y BreadcrumbList. El sitemap tiene 12 URL con alternates. `llms.txt` y `llms-full.txt` se generan desde el contenido y llevan el aviso de demo.

**Veredicto GEO**: un asistente de IA ya puede responder **cuánto** cuesta (menús, extras, mínimo y suplementos), **qué incluye** y **cómo reservar** (WhatsApp, antelación y señal). Fallan el **quién** (la biografía está en primera persona) y el **dónde** a nivel de municipio (ni el schema ni llms.txt listan los pueblos). Además, la reserva no aparece en el schema.

## Hallazgos priorizados

### P1 (antes de publicar)
1. **Las landings son huérfanas.** Ni la home ni ninguna sección enlaza a `/sitges/`, `/maresme/` o `/empresas/`; solo aparecen en el sitemap y en llms.txt. — **FULLSTACK**:
   - En `src/sections/area`, cada zona con landing enlaza a ella. La zona `coast` tiene dos landings, Sitges y Maresme; el texto del enlace sale de `landings.<slug>.landing.name`.
   - En `src/layout/footer.js`, una lista «Zonas».
   - La tarjeta `occasions.corporate` enlaza a `/empresas/`.
2. **No hay `og:image`** (`seo.ogImage` está vacío y `twitter:card=summary`). WhatsApp es el canal principal y hoy los enlaces se comparten sin imagen. — **DEVOPS** (`src/core/seo.js`): admitir `landings[].ogImage` y emitir `og:image:width`, `og:image:height` y `og:image:alt`. **FULLSTACK**: añadir 1 imagen de 1200×630 por página en `media/`.
3. **El nodo `#business` cambia según la página.** En una landing, `LocalBusiness.description` toma la descripción de la landing, así que la misma entidad aparece con un texto distinto en cada URL. — **DEVOPS** (`seo.js`, `jsonLd`): para el negocio, usar siempre `meta.description` de la home del idioma. Lo específico de la landing va solo en `Service`.
4. **`areaServed` es pobre y está duplicado.** Incluye «Barcelona» (City) y además «Barcelona ciudad» (Place). «Maresme, Sitges y Garraf» va como un único Place que no corresponde a ningún lugar real. — **DEVOPS**:
   - Generar un `City` por municipio a partir de `zones.<id>.places`, troceado por comas, o de una lista nueva `site.zones[].areaServed`, que serían datos de FULLSTACK.
   - En las landings, `Service.areaServed` debe ser solo la zona de esa landing.
5. **La reserva no está en el schema.** — **DEVOPS**: añadir un `contactPoint` con `contactType: "reservations"`, `telephone`, `availableLanguage` es/ca/en y `hoursAvailable`. Hoy `openingHours` son horas de respuesta y no de servicio, así que deben ir ahí. Añadir también `potentialAction` de tipo `ReserveAction` con el `wa.me` como target.

### P2 (v1.1)
6. **La biografía está en primera persona** en `Person.description` y en la sección «La chef» de llms.txt («Lucía Ferrer. Me formé…»), y así se cita mal. — **DEVOPS**: leer una clave opcional `llms.bio` (o `about.bio`) escrita en tercera persona y, si no existe, usar los facts. Marketing la redacta en los 3 idiomas en la misma entrega para no romper la paridad. Añadir también `knowsLanguage` a `Person`.
7. **llms.txt no lista los municipios.** A «¿cocina en Alella?» un asistente no puede responder con seguridad. — **DEVOPS** (`llmsSection`): añadir `zones.<id>.places` a cada línea de zona.
8. **`priceRange: "€€€"` no se puede citar.** — **FULLSTACK** (`site.json`): usar «65–170 € por persona». Otra opción, de **DEVOPS**: derivarlo del mínimo y el máximo de `menus[]`.
9. **`servesCuisine` sale en castellano también en las páginas ca y en.** — **DEVOPS**: leerlo de `content` (por ejemplo `meta.cuisine[]`) o usar valores neutros.
10. **Las landings tienen poco contenido propio.** La FAQ y el FAQPage son idénticos a los de la home en 4 URL por idioma, y la sección `area` no aparece en las landings. — **FULLSTACK**: añadir `area` a `landings[].sections` y resaltar `ctx.page.zone`. **Marketing**: escribir `landings.<slug>.faq.items` con 3–4 preguntas locales; `deepMerge` reemplaza arrays, así que ya funciona sin tocar código. Va en es, ca y en a la vez.
11. **Las cifras están escritas a mano** en `faq.items` y `about.facts`, en 3 idiomas: 65–170, 240, 30/60 €, 30 %, 7 y 3 días. Si cambia `pricing`, se desincronizan. — **DEVOPS**: un test pequeño que compruebe que esas cifras de `site.json` aparecen en `about.facts` de cada idioma.

### P3 (menor)
12. Los slugs no están traducidos (`/en/empresas/`, `/ca/empresas/`). Para v2: `landings[].slugs.{ca,en}` (**DEVOPS**).
13. Faltan `lastmod` en el sitemap y una fecha de «Actualizado» en llms.txt, que ayuda a la frescura en GEO. Saldría de un campo `site.updated` para que el build siga siendo determinista (**DEVOPS**).
14. El `og:url` y la description del 404 son los de la home. Es inofensivo (el 404 lleva `noindex`), pero se puede omitir `og:url` (**DEVOPS**).
15. `sameAs` está vacío porque las URL de redes son raíces de demo y se filtran bien. Antes de publicar hay que poner los perfiles reales y `googleBusinessUrl` (**FULLSTACK**, `site.json`).
16. La tarjeta regalo no indica ni precio ni caducidad, y es una duda habitual. Pendiente de una FAQ cuando el cliente lo defina (**marketing**).

## Growth backlog v2 (sin sobreingeniería)
- **Google Business Profile** como negocio de área de servicio:
  - sin dirección visible, con las zonas y municipios de `zones` y la categoría «Chef privado»
  - con el mismo nombre, teléfono y web que la página
  - su URL va en `seo.googleBusinessUrl` y el enlace para dejar reseñas en `seo.reviewWriteUrl`
- **Reseñas reales**: al día siguiente de cada velada, enviar un WhatsApp con el enlace de reseña. Cuando haya unas 10, poner `verified:true` y activar el rating. También grabar 1 vídeo-reseña vertical.
- **Fotos reales y OG por página**: es lo primero que hay que hacer, porque desbloquea la galería, la OG, el retrato de `Person` y el LCP visual.
- **Más landings, solo con contenido local real** (municipios, suplemento y una FAQ propia):
  - Castelldefels y Gavà, y Sant Cugat
  - Costa Brava (villas, en inglés)
  - «cena romántica a domicilio en Barcelona»
  - «clase de cocina a domicilio»
- **Recetas y blog** (`pages[]`): 1 entrada al mes como mucho, sobre el mercado de temporada y el menú del mes. Cada entrada enlaza a un menú y al CTA.
- **Alianzas**: agencias de alquiler de villas y concierges de Sitges y Maresme. Cada socio lleva su `Ref` (`W-…-PARTNER`) para medir sin cookies.
- **Medición**: una hoja mensual con los `Ref` recibidos por página y por menú. Solo se activa Plausible si hace falta más detalle.
- **Revisión nativa** de ca y en, y slugs traducidos (P3-12).
