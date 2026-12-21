# 0002. Motor (`src/`) e instancias (`sites/<slug>/`)

- Estado: Aceptado (R3 y R10 aplicados)
- Fecha: 2026-12-21 · Responsable: ARQUITECTO / DEVOPS

## Contexto
El cliente quiere poder montar otra web parecida (otra chef u otro servicio) sin bifurcar el código. Además, fullstack y devops trabajaron en paralelo con ficheros de los que cada uno es responsable (DECISIONS §2).

## Decisión
- **`src/` es el motor** y tiene cuatro capas:
  - `core/`: el pipeline (`build`, `load`, `validate`, `seo`, `csp`, `css`, `bundle`, `assets`, `paths`, `i18n`), más `html.js` y `media.js`.
  - `lib/`: funciones puras sin `import`, compartidas entre el build y el navegador.
  - `layout/` y `sections/`.
  - `styles/` y `client/`.
- **`sites/<slug>/` es una instancia**: `site.json` (hechos), `content/<locale>.json` (textos), `media/`, `fonts/` y `static/`. Para cambiar textos, precios, zonas, colores, el orden de las secciones o las landings **no se toca `src/`**.
- `npm run build -- --site sites/<slug> --out <dir>`. Por defecto es `sites/mazicheff` → `dist`.
- `loadEngine(dir)` importa solo `sections/index.js` (`registry`) y `layout/page.js` (`renderPage`, `modules`). `build.js` importa directamente `./media.js` y `../lib/format.js` (siempre los de `src/`, también con otro `engine`): no hay respaldos para piezas que no existan.
- La única forma de cambiar el motor es la clave `engine` de `site.json`, relativa al sitio. La usa solo `tests/fixtures/mini-site` para demostrar que `core/` no depende de Mazicheff. No existe el flag `--engine`.
- `npm run new-site -- <slug>` copia una instancia con `demo:true`, `verified:false` y los medios vacíos.
- Responsables: devops lleva `core/` (menos `media.js`), `scripts/`, `deploy/` y CI. Fullstack lleva `media.js`, `lib/`, `layout/`, `sections/`, `styles/`, `client/` y el contenido. Nadie edita ficheros del otro: los cambios de contrato se anotan en `impl-notes-<rol>.md`.

## Consecuencias
+ Una web nueva es solo datos. El motor se prueba con dos instancias (Mazicheff y el fixture).
+ La frontera entre roles coincide con la frontera de carpetas.
− Las secciones de `src/` son de Mazicheff. Otra marca con otra maqueta necesita sus propias secciones, en el mismo `src/` o en un `engine` propio.
− Las claves nuevas de `site.json` se documentan en el README y no se pueden renombrar las que ya existen.

## Alternativas descartadas
- **Un repositorio por sitio**: el motor se duplica y los arreglos se cruzan a mano.
- **Paquete npm de tema**: contradice ADR-0001 y obliga a versionar y publicar.
- **Configuración en JS (`site.config.js`)**: invita a meter lógica en la instancia. El JSON se valida (`validate.js`) y lo puede editar alguien que no programa.
