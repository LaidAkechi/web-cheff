# 0007. Medios: placeholders visibles y clases cerradas

- Estado: Aceptado (R1, R4 y R12 aplicados)
- Fecha: 2026-12-21 · Responsable: FULLSTACK (`media.js`, CSS) / DEVOPS (`validate.js`)

## Contexto
La v1 se publica sin fotos ni vídeos reales. Los huecos tienen que verse claramente como pendientes («cinta de carrocero»), mantener la maqueta definitiva (sin saltos de CLS) y desaparecer solos cuando llegue cada fichero. La CSP prohíbe `style=` (ADR-0005), así que el ratio no puede ir inline.

## Decisión
- `renderMedia(ctx, key, opts)` vive en `src/core/media.js` y se usa como `ctx.media(key, opts)`. Los datos están en `site.media.<key>`: `{type: photo|video, src, ratio, focal, span, width, height, poster}`. El texto o `alt` está en `content.media["<key>"]`, con clave literal con punto.
- Las **listas cerradas se definen una sola vez**, en `media.js`, y `validate.js` las importa:
  - `RATIOS` 1/1 4/5 3/4 4/3 3/2 16/9 9/16 21/9 → clases `r-a-b`;
  - `FOCALS` top|center|bottom → `f-*`;
  - `SPANS` tall|wide|big → `span-*`.
  Cualquier otro valor es un error de `validate`. El CSS define exactamente esas clases.
- **Sin `src`**: `<figure class="ph r-… f-…" data-placeholder="photo|video" data-key role="img" aria-label>` con la cinta (etiqueta de `content.ui.ph`), la pista y la clave. Las reseñas de ejemplo llevan `data-placeholder="review"`.
- **Con `src`**:
  - foto: `<img loading="lazy" decoding="async" width height alt>`; `width` y `height` son obligatorios en las fotos;
  - vídeo: `<video muted playsinline preload="none" poster>`.
- Opciones admitidas, y solo estas:
  - `priority`: `eager` + `fetchpriority="high"`, solo en el hero;
  - `autoplay`: `autoplay loop` y sin `controls`;
  - `decorative`: `alt=""` o `aria-hidden`;
  - `class`.
- **Seguimiento**: `npm run validate` lista los medios sin `src`. El build informa del número de placeholders y `--strict` (`validate` y `build`) falla mientras quede alguno. No hay un comando aparte.

## Consecuencias
+ Marketing y la cliente ven qué falta y con qué encuadre. Sustituir un hueco es editar `src`, `width` y `height` en `site.json`.
+ Sin CLS ni estilos inline. El vocabulario visual es corto y está probado (`media.test` y `config.test`).
− Cualquier ratio nuevo exige tocar `RATIOS` y el CSS, y eso es deliberado.
− No hay imágenes responsive (`srcset`) ni conversión de formatos: las imágenes se optimizan fuera. Si hiciera falta, se añadiría con un ADR, sin dependencias o con una aprobada.

## Alternativas descartadas
- **`style="aspect-ratio:…"` inline**: lo prohíbe la CSP.
- **Imágenes de stock o generadas mientras tanto**: se confunden con las reales y se publican por error.
- **`sharp` u otro pipeline de imágenes**: dependencia nativa y build más lento para unas 15 imágenes.
- **Validar los medios también en `media.js` y en el hero**: era la duplicación de la v1.
