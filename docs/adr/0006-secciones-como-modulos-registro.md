# 0006. Secciones como módulos con registro explícito

- Estado: Aceptado (R1, R6, R7 y R9 aplicados)
- Fecha: 2026-12-21 · Responsable: FULLSTACK (secciones) / DEVOPS (build)

## Contexto
La home tiene 12 secciones y cada landing reutiliza un subconjunto. El orden, la activación y las props se cambian en `site.json` sin tocar código. Las secciones las escribe fullstack y el build que las ejecuta, devops.

## Decisión
- Una sección es una carpeta `src/sections/<id>/` con `index.js` y, si hace falta, `style.css`. El `index.js` exporta:
  - `render(ctx)`, obligatorio, que devuelve `html```;
  - `modules`, opcional, con los nombres de los módulos de cliente que necesita;
  - `clientData(ctx)`, opcional, que se publica en `#site-data` como `sections[id]`.
- **No exporta `id`** (la clave del registro es el id) ni `validate()`. Las reglas de configuración viven solo en `core/validate.js` (ADR-0010, «una regla, un sitio»).
- **Registro explícito** en `src/sections/index.js`: `export const registry = { hero, proof, … }`, con `import * as`. No hay autodescubrimiento por sistema de ficheros.
- `site.sections[]` decide el orden, `enabled`, `nav` y `props`. `site.landings[].sections` es un subconjunto de esos ids. El `style.css` de una sección solo entra en el CSS si está activa en alguna página.
- **ctx** (uno por página; cada sección recibe `{...ctx, section}`; el layout, además, `head` y `bodyEnd`):
  `site`, `content`, `locale`, `locales`, `page {type,slug,zone,sections,path}`, `section {id,variant,props}`, `t`, `url`, `asset`, `abs`, `media`, `money`, `alternates`, `assets {css,js,theme}`, `year` y `strict`. `variant` sigue mientras no se decida P-B.
  `site` y `content` están congelados, y el resto es un objeto plano. Una sección no hace I/O ni muta nada y no usa defensas contra campos que el contrato garantiza (`ctx.url`, `ctx.page.sections`…).
- Los helpers compartidos (`sectionHead`, `waHref`, `sectionHref`, `list`, `emph`, `exampleBadge`) están en `layout/util.js`. Uno entra ahí solo si lo usan dos o más secciones o layouts.
- Si una sección lanza un error, el build falla con la sección, el idioma y la página.

## Consecuencias
+ Añadir una sección es una carpeta, una línea en el registro y una entrada en `site.json`, más sus textos y su regla en `validate.js` si tiene datos propios.
+ El HTML de cada sección se puede leer en un solo fichero y no hay jerarquías.
− Validar una sección nueva obliga a editar `core/validate.js`, que es de devops. Se coordina con una nota en `impl-notes`, que es el precio de no duplicar reglas.
− `variant` no se lee hoy. Si una sección necesita variantes, se añade con su primer uso real.

## Alternativas descartadas
- **Autodescubrimiento de `src/sections/*`**: es magia implícita y el orden pasa a depender del sistema de ficheros.
- **Clases o herencia de secciones**: no hay estado ni ciclo de vida que lo justifique.
- **`validate()` por sección**: se probó en v1 y acabó duplicando 5 reglas de `core/validate.js`.
- **JSX o componentes**: dependencia y paso de compilación (ADR-0001).
