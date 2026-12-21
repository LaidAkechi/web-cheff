# Mazicheff — web estática multi-sitio

Generador estático en **Node 22 sin dependencias**. `src/` es el motor y `sites/<slug>/` cada instancia
(la primera es `sites/mazicheff/`, un chef privado en Barcelona). El build produce HTML completo por idioma,
un CSS y un JS con hash, y funciona tanto en un hosting estático como abriendo `dist/index.html` con doble clic.

El contrato que manda está en [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Operación

### Requisitos
- Node.js **22 o superior** (`node -v`). Nada más: no hay `npm install`.
- Los comandos son `npm run <tarea>` y funcionan igual en PowerShell, CMD y bash (no hay envoltorios por sistema).
  Si la versión de Node es antigua, los scripts lo dicen y terminan.

### Comandos

| Comando | Qué hace |
|---|---|
| `npm run build` | Construye `sites/mazicheff` en `dist/`. Opciones: `-- --site sites/<slug> --out <dir> --target web\|file --strict` |
| `npm run dev` | Build en modo dev y servidor en <http://127.0.0.1:4321>. `node --watch-path` reinicia el proceso al guardar en `src/`, `sites/` o `deploy/` (recarga con F5) |
| `npm run serve` | Sirve `dist/` con las mismas cabeceras que producción (CSP incluida) |
| `npm run validate` | Valida `site.json` y el contenido, y lista los medios que siguen sin `src`. `-- --strict` = listo para publicar |
| `npm test` | Tests (`node:test`): configuración, i18n, HTML/a11y/SEO, build, cabeceras, bundle y los unitarios |
| `npm run verify` | `validate` + `build` + `test`. Es exactamente lo que ejecuta CI |
| `npm run new-site -- <slug>` | Copia `sites/mazicheff` a `sites/<slug>` con `demo:true` y los medios vacíos |
| `npm run new-locale -- <código>` | Crea `content/<código>.json` con todos los textos marcados `⟦TODO⟧` y lo añade a `site.locales` |
| `npm run fetch-fonts` | Descarga **una vez** Spectral (estática 400/500/600 + cursivas reales) y Manrope (variable) a `sites/<slug>/fonts/` con `fonts.lock.json` y `OFL.txt` |
| `npm run clean` | Borra `dist/`, `dist-*/` y `reports/` |

Ejemplos (iguales en PowerShell):
```sh
npm run build -- --target file              # para abrir dist/index.html desde el explorador de archivos
npm run build -- --site sites/otra --out dist-otra
npm run build -- --strict                   # falla si quedan demo:true, verified:false, placeholders o ⟦…⟧
npm run dev -- --port 8080
```

### Antes de publicar (checklist)
1. `site.json`: `demo:false`, `verified:true` solo cuando reseñas y cifras sean reales, `site.url` con el dominio final,
   `contact.whatsapp` real (solo dígitos con prefijo de país, p. ej. `34612345678`) y `legalEntity` con los datos
   fiscales reales del titular (`name`, `taxId`, `address`, `email`; `--strict` falla con «EJEMPLO» o `00000000T`).
2. Sustituye los medios (`site.json → media.<clave>.src`, `width`, `height`). `npm run validate` lista los que faltan.
3. Imagen para compartir: 1200×630 px en `media/` y su ruta en `seo.ogImage` (y, si quieres, `landings[].ogImage`).
4. `npm run validate -- --strict` y `npm run build -- --strict`.
5. Sube `dist/`.

Mientras `demo:true`, todas las páginas llevan `noindex` y `robots.txt` contiene `Disallow: /`. Las páginas legales
llevan siempre `noindex, follow` (están en el sitemap, no en `llms.txt`).

**Cookies**: la web no usa cookies (el tema va en `localStorage`, no hay analítica con cookies y las fuentes son propias),
así que no lleva banner (ADR-0011). Si se activa un proveedor de analítica que use cookies (`COOKIE_PROVIDERS` en
`src/core/validate.js`, hoy vacía: Plausible y Umami no las usan), `validate` da error hasta que exista un banner (v2).

### Despliegue

**Cloudflare Pages** (recomendado)
- Build command: `npm run build` · Build output directory: `dist` · Variable `NODE_VERSION=22`.
- `dist/_headers` se aplica solo (CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS y caché
  `immutable` para `assets/*`). `404.html` se sirve automáticamente para rutas inexistentes.
- Alternativa sin build en la nube: `npm run build` en local y subir `dist/` con `npx wrangler pages deploy dist`
  o arrastrando la carpeta al panel.

**Netlify**
- Build command: `npm run build` · Publish directory: `dist` · `NODE_VERSION=22` en las variables de entorno.
- Netlify también lee `dist/_headers` y `dist/404.html`. Para subir a mano: arrastra `dist/` a *Deploys*.

**Otros** (GitHub Pages, un servidor cualquiera): sube `dist/`. La CSP viaja también en `<meta http-equiv>`
dentro de cada página; lo único que se pierde sin `_headers` es `frame-ancestors` y las cabeceras de caché.

### CI
`.github/workflows/ci.yml` ejecuta `npm run verify` en Ubuntu y Windows con Node 22 (actions fijadas por SHA)
y publica `dist/` como artefacto. `SOURCE_DATE_EPOCH` fija el año del pie para que el build sea reproducible;
`.gitattributes` fuerza LF para que los hashes coincidan en ambos sistemas.

### Cómo funciona el build (`src/core/build.js`)
1. **Carga** `sites/<slug>/site.json` y `content/<idioma>.json`. Si falta un idioma, usa el de por defecto
   y avisa (`--strict`: error).
2. **Valida** (`src/core/validate.js`, el único sitio con reglas de configuración): tipos, WhatsApp solo dígitos,
   idiomas, secciones del registro, ratios/encuadres/spans de la lista cerrada de `media.js`, menús, zonas, extras,
   landings, horario, longitudes de `meta.title` (≤ 60) y `meta.description` (≤ 155) por idioma y por landing, y que
   existan todas las claves de contenido que lee el motor.
3. **CSS**: `src/styles/*.css` por nombre → `style.css` de las secciones activas → tokens de `site.theme.tokens`
   en `@layer tokens`. Sale minificado en `assets/app.<hash>.css`.
4. **JS** (`src/core/bundle.js`): `boot.js` + los módulos que piden el layout y las secciones activas + las `lib`
   que importan, en un único IIFE `'use strict'` con `start();` al final (`assets/app.<hash>.js`, cargado con
   `defer`). Solo se admite `import { a, b } from './rel.js'`; cualquier otra forma rompe el build.
   `theme-init.js` se copia aparte con hash y se carga síncrono en `<head>`.
5. **Copia** `media/` → `dist/media/`, `fonts/*.woff2` + `OFL.txt` → `dist/assets/fonts/` y `static/` → raíz.
   Si faltan fuentes, avisa y se usan las de respaldo.
6. **Renderiza** cada página: la home de cada idioma (`/`, `/ca/`, `/en/`), cada landing (`/<slug>/`,
   `/ca/<slug>/`…), cada página de `site.pages[]` (`/aviso-legal/`, `/ca/aviso-legal/`…, con la sección `legal`)
   y `404.html`. El contenido de una landing es `content.landings.<slug>` fusionado en profundidad
   sobre el contenido base; una página legal toma su `meta` de `content.legalPages.<key>.meta`. Hay un `ctx` por página (`site` y `content` congelados) y cada sección recibe
   `{ ...ctx, section }` (ADR-0006; `ctx.page = { type, slug, key, zone, sections, path }`; `ctx.url({ page: slug })`
   sirve para landings y páginas).
7. **SEO/GEO** (`src/core/seo.js` y `src/core/llms.js`): `<head>` con title, description, canonical, hreflang
   recíprocos + `x-default`, OG/Twitter (con `og:image` 1200×630 si hay imagen), robots, theme-color, CSP y JSON-LD:
   `WebSite`; `LocalBusiness`/`FoodEstablishment` igual en todas las páginas del idioma (descripción de la home,
   `priceRange` calculado de los menús con precio, `areaServed` por municipio, `contactPoint` de reservas por WhatsApp con
   idiomas y horario, `ReserveAction`); `Person` (con `about.bio` en tercera persona y `knowsLanguage`);
   `Service` con un `Offer` por menú (sin `price` si el menú es a medida; en una landing, solo su zona; no en las
   páginas legales); `FAQPage`; `BreadcrumbList` en landings.
   Nunca `AggregateRating` con datos de demo. Además `sitemap.xml` con alternates, `robots.txt`, `_headers`,
   `llms.txt` y `llms-full.txt` (ficha factual para asistentes de IA generada desde el contenido, no a mano).
8. Todo es **determinista**: dos builds seguidos producen los mismos ficheros y hashes (8 caracteres de sha256).

### Cabeceras y CSP
La única fuente es [`deploy/headers.json`](deploy/headers.json). De ahí salen el `<meta>` CSP de cada página,
`dist/_headers` y las cabeceras de `npm run serve`/`dev`. La política no permite `unsafe-inline`: nada de
`style=`, `on*=` ni `<script>` inline ejecutable (los bloques `application/ld+json` y `application/json` son datos).
Si activas analítica (`analytics.provider: plausible|umami`), su script y su dominio se añaden solos a la CSP.

### Claves de `site.json` que lee devops
| Clave | Uso |
|---|---|
| `engine` *(opcional)* | Carpeta del motor relativa al sitio (por defecto `src/`). Solo la usa `tests/fixtures/mini-site` para demostrar que el núcleo no depende de Mazicheff |
| `zones[].areaServed` *(opcional)* | Municipios de la zona (`["Sitges", "Vilanova i la Geltrú"]`): un `City` cada uno en el JSON-LD y la lista en `llms.txt`. Sin ella se usan el nombre y `places` de la zona |
| `contact.openingHours` | `["Mo-Su 10:00-23:00"]`: horas de respuesta para reservas (`contactPoint.hoursAvailable`) |
| `seo.ogImage`, `landings[].ogImage` | Ruta dentro de `dist` (`media/og.jpg`) de una imagen de 1200×630. Si no existe, el build falla |
| `analytics.websiteId` | Obligatoria con `provider: "umami"` (atributo `data-website-id`). Con Plausible se usa `analytics.domain` o el host de `site.url` |
| `analytics.src` | URL del script si no es la del proveedor por defecto |
| `media.<clave>.width/height` | Obligatorias en fotos con `src` (evitan saltos de maquetación) |
| `legalEntity` | Titular (LSSI-CE): `name`, `taxId`, `address` (dirección fiscal, solo sale en aviso legal y privacidad), `email`; opcionales `registry`, `updated` (AAAA-MM-DD) |
| `pages[]` | `{ slug, type:"legal", key }`: una página por idioma en `/<prefijo>/<slug>/`. El slug no puede repetir una landing, un idioma ni `assets media fonts home` |
| `menus[].pricePerGuest` | `null` = menú a medida («a consultar»): sin precio en el JSON-LD ni en `llms.txt`, fuera de `priceRange` |

Claves de contenido que lee el motor (obligatorias, las comprueba `validate`): `meta.{title,description,serviceName}`,
`about.jobTitle`, `notFound.{title,text,cta}`, `client.whatsapp.{default,menu,comanda}`, `menus.items.<id>.name`,
`zones.<id>.name`, `extras.<id>.name`, `landings.<slug>.landing.name`, `legalPages.<key>.{title,meta.title,meta.description}`,
`menus.onRequest` (si hay un menú con precio `null`) y `media["<clave>"]`. Opcionales:
`about.bio` (biografía en tercera persona para el JSON-LD y `llms.txt`), `about.facts[]` (strings), `menus.items.<id>.{tagline,dishes}`,
`zones.<id>.places` y `llms.*` (sustituye las etiquetas de `llms.txt`).

### Fuentes
`npm run fetch-fonts` descarga `@fontsource/spectral@5.3.1` (estática, con cursiva real) y `@fontsource-variable/manrope@5.2.8`
(eje `wght`, subconjuntos latin y latin-ext) desde jsDelivr. Detrás de un proxy corporativo:
`set NODE_USE_ENV_PROXY=1` junto a `HTTPS_PROXY`. Los ficheros quedan en `sites/<slug>/fonts/` con
`fonts.lock.json` (sha256) y se versionan con el sitio, así que solo hace falta volver a ejecutarlo para cambiar de fuente.

## Personalización

Todo se cambia en `sites/<slug>/`: **hechos** en `site.json` y **textos** en `content/<idioma>.json`. No hace falta tocar `src/`.

**Textos** (`content/es.json`; `ca.json` y `en.json` tienen la misma forma)
- Cada sección lee su subárbol: `hero`, `campaign` (banner del hero), `proof`, `occasions`, `menus`, `journey`, `configurator`, `about`, `reviews`, `gallery`, `area`, `faq`, `contact`, más `ui`, `nav`, `footer`.
- En los titulares, `*texto*` se pinta en cursiva con el color brasa (p. ej. `"Escribe tu *comanda*"`). No uses HTML.
- `client` es lo único que llega al navegador: textos del ticket (`client.comanda.*`) y plantillas de WhatsApp (`client.whatsapp.{default,menu,occasion,comanda,custom,gift,campaign}`) con `{chef} {brand} {menu} {guests} {date} {zone} {extras} {total} {perPerson} {allergies} {ref}`. Una línea cuya variable quede vacía desaparece del mensaje.
- `about.facts[]` es la «ficha rápida» citable (formato `"Etiqueta: valor"`). `faq.items[{q,a}]` alimenta también el JSON-LD y `llms.txt`: escribe las cifras en texto (no se interpolan).
- `media.<clave>` es la pista que se ve en el placeholder y el `alt` cuando hay foto. Las claves llevan punto (`"menu.brasa"`) y son literales.
- `landings.<slug>` se fusiona sobre el contenido base en esa landing: como mínimo `meta`, `hero.title`, `hero.lead` (opcional `hero.kicker`, `landing.name` para la miga de pan).

**Fotos y vídeos de demostración** (`sites/<slug>/media/demo/`)
- Ilustraciones SVG originales y ligeras (1–4 KB cada una, algunas animadas, respetan «reducir movimiento») para ver cómo queda la web. Donde iría una persona hay una silueta con «PORTADA PERSONA». `og.jpg` es la imagen para compartir en redes/WhatsApp.
- Para poner las reales: copia el fichero a `media/` y cambia en `site.json` → `media.<clave>` el `src`, `width` y `height` (fotos) o `"type": "video"` + `src` .mp4/.webm + `poster` (vídeos). Si dejas `src` vacío vuelve el placeholder FOTO/VÍDEO.
- `npm run validate -- --strict` falla mientras quede algún medio en `media/demo/`.

**Redes sociales** (`site.json` → `social[]`)
- `{ "network": "instagram", "url": "https://instagram.com/tu_cuenta" }`. Redes soportadas: `instagram`, `tiktok`, `facebook`, `youtube`, `linkedin`, `x`. Las que no tienen `url` no se pintan.
- Aparecen en la cabecera (pantallas ≥1440 px), el menú móvil, el bloque de contacto y el pie, y van en `sameAs` del JSON-LD.

**Menús, precios y zonas** (`site.json`)
- `menus[]`: `id`, `pricePerGuest` (€), `minGuests`, `courses`, `diet` (`vegetarian|vegetarianOption|vegan|veganOption|glutenFreeOption`; el filtro agrupa en vegetariano/vegano/sin gluten), `featured`. Nombre, lema, platos y `note` en `content.menus.items.<id>`.
- `extras[]`: `pricePerGuest` **o** `flat`. `zones[]`: `fee` en € (`0` = sin suplemento, `null` = «a consultar»); `areaServed` (opcional): municipios para el JSON-LD y `llms.txt`. Textos en `content.extras.<id>` y `content.zones.<id>.{name,short,places}`.
- `pricing`: `minimumSpend` (se aplica a menú + extras, el desplazamiento va aparte), `quoteMaxGuests` (por encima, «evento a medida»), `waiterRecommendedFrom`, `defaultMenu`, `defaultGuests`. La tabla de precios sin JS se calcula en el build con el mismo `estimate()`.
- `occasions[]`: `icon` (`heart users home briefcase sun chef gift`), `menu` y `guests` sugeridos; textos en `content.occasions.items.<id>`; `landing` (opcional) enlaza el título a esa landing de segmento (p. ej. `empresas`). Las demás landings con `zone` se enlazan desde su zona en «Zona de servicio»; todas, desde el pie.

**Fotos y vídeos**: deja el fichero en `sites/<slug>/media/` y rellena `media.<clave>.src` (`"media/brasa.jpg"`) con `width`/`height`. Ratios admitidos: `1/1 4/5 3/4 4/3 3/2 16/9 9/16 21/9`; `focal`: `top|center|bottom`; `span` (galería): `tall|wide|big`. Vídeo: `type:"video"`, `src` mp4/webm, `poster` y `captions` (opcional, `.vtt` de subtítulos; necesario si el vídeo tiene voz). El vídeo del hero no se reproduce solo si el visitante pide menos movimiento y lleva botón de pausa. Sin `src` se ve el placeholder «cinta de carrocero» y `npm run validate` lo lista.

**Campaña de temporada** (`site.json` → `campaign`)
- `{ "enabled": true, "until": "2027-01-06", "template": "campaign" }`: una línea fina sobre el kicker del hero con `content.campaign.{text,cta}` que abre WhatsApp con la plantilla `client.whatsapp.<template>` (`null` = `default`; Ref `W-CAMP`).
- Desaparece sola: el build no la pinta si la fecha del build (`SOURCE_DATE_EPOCH` o hoy) es posterior a `until`, y `boot.js` la oculta en el navegador (`data-until`) si caduca después de publicar. Sin JS solo cuenta el build. Para otra campaña cambia `until` y los textos; para quitarla, `enabled:false`.

**Carta, maridaje y condiciones** (sin cifras escritas a mano)
- Cada menú muestra 3 platos y el resto en «Ver la carta completa» (`<details>`, `menus.fullMenu`). `menus[].courses` debe coincidir con el número de `dishes` en cada idioma (lo comprueba `tests/unit/campaign.test.js`).
- En los menús con precio, `menus.withWine` («Con maridaje: +{amount} por persona») toma `{amount}` de `extras[id=wine].pricePerGuest`; sin ese extra, la línea no sale.
- Condiciones en 4 cifras dentro de «La comanda»: señal `pricing.depositPct`, cancelación `pricing.freeCancellationDays`, antelación `site.leadTimeDays` y mínimo `pricing.minimumSpend`. Etiquetas en `configurator.terms.{deposit,cancel,lead,minimum,days,daysBefore}`.
- `ui.cta.micro` admite `{deposit}` y `{days}` (de `pricing.depositPct` y `pricing.freeCancellationDays`).
- `hero.rating` («{rating} · {count} reseñas en {source}») sale bajo los CTA con los datos de `site.reviews`, enlazada a `#reviews`, con «EJEMPLO» mientras `verified:false` (y se oculta con `--strict` si no está verificada). `about.credential` es una credencial verificable del chef (también con «EJEMPLO» hasta `verified:true`).

**Colores**: `theme.tokens.dark|light` (`--c-bg --c-surface --c-text --c-muted --c-accent --c-accent-ink --c-accent-2 --c-olive`). `tests/unit/contrast.test.js` exige ≥ 4.5:1 en los pares de texto; `--c-accent-ink` es el texto de los botones sobre `--c-accent`. `theme.defaultMode` fija el modo inicial.

**Secciones**: orden, `enabled`, `nav:true` (aparece en el menú, etiqueta en `content.nav.<id>`) y `props` en `site.sections[]`. Reseñas y cifras salen marcadas «EJEMPLO» mientras `verified:false` y se ocultan con `--strict`.
