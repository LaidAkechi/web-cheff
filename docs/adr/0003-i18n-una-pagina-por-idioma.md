# 0003. i18n: una página HTML completa por idioma

- Estado: Aceptado (R8, R10 y R12 aplicados)
- Fecha: 2026-12-21 · Responsable: DEVOPS (pipeline) / FULLSTACK (contenido)

## Contexto
Hay tres idiomas (es por defecto, ca y en) y podría haber más. Los buscadores y los asistentes de IA tienen que ver cada idioma como una URL propia con su title, description y hreflang. La web tiene que funcionar sin JS y en `file://`.

## Decisión
- **Cada idioma es una página HTML completa generada en el build**: es en la raíz, `/ca/` y `/en/`. Las landings van en `/<slug>/` y `/<locale>/<slug>/`. No hay detección de idioma ni redirecciones en el cliente.
- Los textos están en `content/<locale>.json` y todos los idiomas tienen **la misma forma de claves**. El test de paridad usa `keyShape`/`shapeDiff` y falla si quedan `⟦TODO⟧` o strings vacíos. `new-locale` crea el fichero con todos los textos marcados.
- `ctx.t(key, vars)` busca por ruta con puntos y, si no encuentra la clave, la busca en el idioma por defecto. Si sigue sin estar, muestra `⟦key⟧` (en `--strict` es un error). Interpola `{var}`.
- **Un solo helper de búsqueda e interpolación**: `lib/i18n.js` (`lookup`, `interpolate`, `tr`). Lo usan el cliente, `core/i18n.js` (que solo añade `makeT`, `deepMerge`, `deepFreeze`, `keyShape`, `shapeDiff`, `findUntranslated`, `prefixStrings` y `plain`), `validate.js` y `llms.js`.
- **El motor no lleva textos de idioma**. El 404 sale de `content.notFound` y las etiquetas FOTO/VÍDEO de `content.ui.ph`. Única excepción tolerada: las etiquetas de `llms.txt` (`LLM_LABELS` en `core/llms.js`), que se pueden sobrescribir con `content.llms`. `validate` exige `notFound.{title,text,cta}` en cada idioma.
- El navegador solo recibe `content.client`, dentro de `#site-data`.
- SEO: hreflang recíprocos con `x-default`, `og:locale` y sus alternates, y `<html lang>` por página (ADR-0009).
- Si falta un idioma, se usa el contenido del idioma por defecto y se avisa. En `--strict` es un error.

## Consecuencias
+ La indexación es correcta por idioma, la página se puede citar sin JS y el JS del cliente lleva poco texto.
+ Añadir un idioma es crear un fichero y traducirlo. El test indica qué falta.
− Cada idioma multiplica las páginas generadas (3 × (home + 3 landings) + 404). Se asume: el build tarda menos de un segundo.
− Las cifras escritas a mano en la FAQ y en `about.facts` no se interpolan y hay que actualizarlas en cada idioma.

## Alternativas descartadas
- **i18n en el cliente (JSON más JS que cambia los textos)**: perjudica al SEO, hace parpadear la página y no funciona sin JS.
- **Idioma en un parámetro (`?lang=`) o en subdominios**: el primero no se indexa bien y el segundo complica el hosting y los certificados.
- **Claves de traducción planas (`"hero_title"`)**: se pierde la estructura por sección que usan el test de paridad y las landings.
