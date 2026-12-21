# Notas de implementación — fullstack (fase A)

## Qué consume el código de fullstack del ctx de devops
- `ctx.page.sections` (ids de la página actual) para la nav y los anclajes. En el 404 llega vacío, así que la nav apunta a la home con `ctx.url({ hash, page:'home' })`.
- `ctx.url({ locale, page:'home' })` para el enlace de la marca y para los anclajes a secciones que no están en la página.
- `ctx.alternates` para el selector de idioma (en una landing apunta a la misma landing en los otros idiomas).
- `ctx.assets.fonts` (opcional): si llega como array y no incluye `fraunces-latin.woff2`, no se hace el `preload`. Si no llega, siempre se precarga.
- `ctx.year` para los años de experiencia (`year - foundedYear`) y el copyright.

## Contenido (es.json): convenciones que devops debe saber
- **`content.media` usa claves literales con punto** (`"menu.brasa"`), tal como dice el contrato (`content.media["<key>"]`). `renderMedia` lee `ctx.content.media[key]` directamente y no usa `ctx.t('media.menu.brasa')`, porque eso recorrería `media → menu → brasa`. Si el test de paridad aplana las claves con puntos, el resultado es el mismo en todos los idiomas, así que no hay problema.
- **Titulares con `*énfasis*`**: `hero.title`, `*.title` y `landings.*.hero.title` llevan asteriscos para la cursiva brasa. **Hay que quitar los `*`** en cualquier salida de texto plano (`og:title`, `llms.txt`, JSON-LD). Hoy `meta.*` no los lleva.
- `faq.items[].a` y `about.facts[]` son texto final con cifras escritas a mano (30 %, 7 días, 240 €, 65–170 €). No se interpolan. Si cambia `pricing`, hay que actualizarlos en todos los idiomas.
- Claves opcionales añadidas para seo.js: `meta.serviceName`, `about.jobTitle`, `landings.<slug>.landing.name`. Además, `notFound.{title,text,cta}` para el 404.
- Plantillas de WhatsApp: además de `default|menu|comanda|gift` hay `occasion` y `custom` (más de 16 comensales).

## Ref de WhatsApp
`refCode({ source, menu, guests, origin })` → `W-[SOURCE-][MENU-][N-][ORIGIN]`. Ejemplos: `W-BRASA-8-SITGES` (comanda en la landing de Sitges), `W-HERO`, `W-FAB-SITGES`, `W-ROMANTIC-AUTOR-2` (tarjeta de ocasión), `W-GIFT`. `origin` es el slug de la landing; en la home va vacío.

## Decisiones de detalle dentro del contrato
- `estimate`: `billedGuests = max(guests, menu.minGuests, pricing.minGuests)`. Los extras por persona se multiplican por los comensales **reales**. El mínimo de 240 € se aplica a menú + extras y el desplazamiento se suma aparte. `zoneCents: null` cuando la zona es «a consultar». Campos extra: `menu`, `zone`, `minimumCents`, `perPersonCents`. Avisos: `minGuests`, `belowMin`, `minimum`, `zoneQuote`, `waiter`, `custom`.
- `src/lib/pricing.js` exporta también `ticketLines` (líneas del ticket, compartidas por el build y el cliente), `priceTable` (la tabla sin JS) y `fromPriceCents`.
- Validación por sección (`validate`): el hero valida `site.media` (lista cerrada) y que `occasions[].menu` y `pricing.defaultMenu` existan. `menus` valida `content.menus.items.<id>`, `configurator` valida extras y zonas, `gallery` valida las claves de `props.items` y `faq` valida la forma de `faq.items`. `media.js` exporta `validateMedia`, `RATIOS`, `FOCALS` y `SPANS` por si `core/validate.js` las quiere usar.
- El FAB se oculta mientras están a la vista la comanda, el hero o el contacto, porque los tres ya tienen su propio CTA de WhatsApp.
- El menú móvil usa `<dialog>` con invokers nativos (`commandfor`/`command`) y un fallback en JS. Sin JS, la nav se muestra en una segunda fila del header.
- `theme-init.js` guarda la preferencia en `localStorage["lumbre-theme"]`. El módulo `theme` actualiza todas las `meta[name=theme-color]`.
- Ficheros auxiliares míos que no están en el árbol del contrato: `src/layout/util.js` y `src/layout/icons.js`.

## Pendiente / para el moderador
- **Fuentes**: `fetch-fonts` solo trae el eje `wght`. Las cursivas de Fraunces (`<em>` en titulares) salen sintéticas, y `SOFT`/`WONK`/`opsz` no tienen efecto (se ignoran sin romper nada). Mejora para v2: añadir `fraunces-latin-italic.woff2` con los ejes completos y su `@font-face`.
- **`--strict`** falla hoy solo porque faltan `ca.json` y `en.json` (fase B). En strict, las reseñas y las cifras se ocultan mientras `verified:false`.
- **Verificación visual**: no hay navegador en el sandbox y el panel de vista previa no estaba abierto, así que **no he podido sacar capturas**. En la fase C hay que revisar 320 px, 768 px, 1440 px y 2560 px+, los dos temas, la comanda con JS (impresión de líneas, avisos, enlace), el filtro de dieta y el carrusel. Hay una copia autocontenida para previsualizar en `outputs/preview-home.html`, con la CSP quitada (solo sirve para previsualizar).
