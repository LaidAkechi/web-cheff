# Notas de implementación — FULLSTACK, fase C

## Claves de contenido nuevas (para que el moderador las fusione; no he tocado los JSON)

| Ruta | es | ca | en |
|---|---|---|---|
| `footer.landingsTitle` | Zonas y eventos | Zones i esdeveniments | Areas and events |
| `client.comanda.warn.leadTime` | Reservo con al menos {days} días de antelación: elige una fecha posterior. | Reservo amb almenys {days} dies d'antelació: tria una data posterior. | I need at least {days} days' notice: please pick a later date. |
| `ui.video.pause` | Pausar el vídeo de fondo | Pausa el vídeo de fons | Pause background video |

- `ui.video.pause` solo se pinta si `media.hero.src` tiene un vídeo, así que hoy no falla nada. Las otras dos claves hacen fallar dos tests hasta que se fusionen: «sin ⟦» de `html.test` y el test T1 de `tests/unit/i18n.test.js`.
- `ui.video.pause` es la etiqueta fija de un botón conmutador con `aria-pressed`. `aria-pressed="true"` significa «pausado», así que el texto no cambia.

## Cambios de contrato (DECISIONS §3)

- **`theme-init.js` también cambia `no-js` → `js`.** Lo hace de forma síncrona, antes del primer pintado, para evitar el parpadeo (QA P2-6). `boot.js` ya no toca la clase, para no tener dos mecanismos.
  - Riesgo aceptado: si `app.js` no carga, el formulario de la comanda queda oculto. La tabla estática también queda oculta, pero el CTA genérico de WhatsApp sigue visible.
- **`boot.js` ya no reescribe los enlaces en `file://`** (recorte 13). Esto lo resuelve `--target file`.
- **`renderMedia(ctx, key, opts)`**:
  - Solo admite `priority`, `autoplay`, `decorative` y `class`.
  - Los textos FOTO/VÍDEO/Pendiente salen de `ctx.t('ui.ph.*')`.
  - Ya no se inventan `width`/`height`: se emiten si están en `site.media` (en las fotos con `src` los exige `validate`).
  - `decorative` sin `src` emite `aria-hidden="true"`, sin `role` ni `aria-label` (QA P3-7).
  - `autoplay` ya **no** emite el atributo `autoplay`, sino `data-autoplay loop` sin `controls`. El módulo de cliente `video` (que pide el hero) arranca el vídeo solo si no se pide menos movimiento, y el botón de pausa lo detiene (QA P2-5).
  - Nueva clave opcional `media.<key>.captions` (ruta a un `.vtt`) → `<track kind="captions" srclang default>`.
  - Ya no existen `validateMedia`, `MEDIA_TYPES` ni `ratioClass`. Sigue exportando `RATIOS`, `FOCALS` y `SPANS` (para `validate.js`, recorte 1b).
- **Secciones**: quitados `export const id`, `export const modules = []` y todos los `validate()` (recortes 1a y 6). Quedan `modules` en `hero` (`video`), `journey`, `configurator` y `reviews`.
- **`layout/fab.js` eliminado**: el FAB va en línea en `page.js`. `page.js` ya no lee `ctx.assets.fonts` ni tiene respaldos para `ctx.asset`/`ctx.head`.
- **Header**: los idiomas salen de `ctx.alternates` y la nav de `ctx.page.sections`.
- **`clientData` del configurador**: ya no envía `defaultMenu`/`defaultGuests` (el cliente lee `site.pricing`).
- **`estimate()`**:
  - `guests` sin dar (`null`/`undefined`) → `defaultGuests`.
  - `0`, vacío o por debajo de `minGuests` → `minGuests` con aviso `belowMin` (QA P3-3; antes usaba 4 en silencio).
  - Se elimina `PRICING_STATUS`.

## Para DEVOPS (sus ficheros; no los he tocado)

1. **`ctx.url({ page: '<slug>' })` en el 404 devuelve la home.** `build.js`, en `url()`, fuerza `slug = null` si `is404`. Por eso en `404.html` los enlaces del pie a las landings apuntan a `/`. Debería devolver `/<slug>/` (o `/ca/<slug>/`).
2. **`validate.js`, claves nuevas que valida su dueño:**
   - `occasions[].landing` debe existir en `site.landings` (slug).
   - `media.<key>.captions`: ruta relativa, igual que `src`/`poster` (línea del bucle `['src','poster']`).
   - `media.<key>` en el contenido debe existir para cada clave (ahora `renderMedia` lo lee sin respaldo).
3. **QA P3-8:** cuando haya `src`, el `alt` es `content.media.<key>`, que hoy es la indicación para el fotógrafo. Propuesta: `validate --strict` avisa si una foto con `src` conserva el texto de la pista. Marketing debe reescribir esa clave como `alt` al subir la foto.
4. **QA P3-13:** tratar `legal[].href === "#"` como placeholder en `validate --strict`.
5. **README línea 4 (intro):** dice «una chef privada»; con el rebrand es «un chef privado».
6. **Enlace a la propia página:** `ctx.url()` entre carpetas genera `../ca/sitges/` desde `ca/` (funciona, pero sobra un salto). Es cosmético.

## Hecho en datos (`site.json`, mío)

- `occasions.corporate.landing = "empresas"`: el título de la tarjeta enlaza a `/empresas/` (SEO P1-1).
- `area` añadida a las 3 landings (SEO P2-10). La zona de la landing se resalta y su enlace lleva `aria-current="page"`.
- `zones[].areaServed` con los municipios reales para el `City` del JSON-LD y para `llms.txt` (SEO P1-4 y P2-7; devops ya lo consume).
- `seo.priceRange: "65–170 €"` (SEO P2-8): citable y neutro en los 3 idiomas.

## Pendiente (sin coste ahora; cuando haya medios reales)

- `srcset`/`sizes` para las fotos en 4K y retina (QA P3-11b): no tiene sentido sin ficheros reales.
- Subtítulos `.vtt` del vídeo-reseña: el mecanismo ya existe (`captions`).
