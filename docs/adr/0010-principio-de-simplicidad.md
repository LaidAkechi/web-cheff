# 0010. Principio de simplicidad

- Estado: Aceptado (rige para todo cambio desde hoy)
- Fecha: 2026-12-21 · Responsable: ARQUITECTO (todos los roles lo aplican en cada PR)

## Contexto
El cliente pidió explícitamente que no haya sobreingeniería. La revisión de la v1 (`design-dialogue/review-simplicity.md`) encontró unas 580 líneas sobrantes (15 %). Casi nunca era una mala idea: eran reglas duplicadas, defensas contra el propio contrato, opciones sin uso y andamiaje temporal que se quedó.

## Decisión
Reglas que se comprueban en cada PR:
1. **Un solo uso = en línea.** Una función o constante con un único llamante, y de menos de unas 15 líneas, se escribe donde se usa. Se extrae cuando aparece el **segundo uso real**, no «por si acaso». Una abstracción nueva necesita 3 usos o un ADR.
2. **Una regla, un sitio.** Cada regla de configuración vive en `core/validate.js`, con su caso negativo en `config.test.js`. Cada regla de salida vive en un test de `dist/`. No se duplica en secciones, en `lib` ni en otro test.
3. **No defenderse del propio contrato.** Nada de `ctx.x ? … : respaldo`, `(site && site.y) || {}` ni lecturas con varias rutas candidatas cuando el contrato o `validate` garantizan el dato. Sí se defiende lo que viene de fuera: el navegador (`IntersectionObserver`, `localStorage`), la red y el sistema de ficheros.
4. **Sin opciones sin consumidor.** No se añaden un flag de CLI, una opción de función, una clave de `site.json` o un `export` que no tengan un uso en el repositorio **y** un test. Lo que deja de usarse se borra en el mismo PR.
5. **Sin andamiaje que se quede.** Los respaldos de tipo «mientras X no exista» llevan `// TEMP(fase)` y se borran al cerrar la fase. Tampoco hay tests con `skip` condicionados a la fase.
6. **Sin dependencias** (`dependencies`, `devDependencies` ni opcionales «si está instalado») salvo con un ADR nuevo que justifique por qué `node:` no basta.
7. **Un mecanismo por problema.** Si dos piezas resuelven lo mismo (por ejemplo `file://` en el build y en el cliente), se queda una.
8. **Los textos, en el contenido.** El motor no lleva textos de idioma. Excepción documentada: `LLM_LABELS` (ADR-0003).
9. **Límites de tamaño**: 300 líneas por fichero de código, 60 líneas por función y 4 parámetros posicionales como máximo (si hacen falta más, un objeto). Superarlo exige justificarlo en el PR o partir el fichero por responsabilidad, no por capas artificiales.
10. **Exportar solo lo que se importa.** `export` solo si otro módulo o un test lo usan.
11. **Los tests prueban comportamiento.** Un test por regla. El nombre dice qué protege. Nada de `assert.ok(true)`.
12. **Hay presupuesto de tamaño.** `src/` + `scripts/` (JS) rondan las 3050 líneas tras los recortes. Un PR que haga crecer el total más de un 5 % sin funcionalidad nueva del contrato se revisa contra este ADR.

Checklist del PR (en la descripción): ¿hay un uso nuevo sin test? ¿Hay una regla duplicada? ¿Hay un respaldo contra el contrato? ¿Algún fichero pasa de 300 líneas? ¿Hay dependencias nuevas?

## Consecuencias
+ El código se lee en una pasada. Cada regla tiene un dueño y un test, y cambiar algo toca un solo sitio.
+ Los recortes futuros salen solos: lo que no tiene consumidor no llega a entrar.
− A veces se repiten 2 o 3 líneas parecidas en dos sitios hasta que aparece el tercer uso. Se acepta.
− Validar una sección nueva obliga a tocar un fichero del otro rol (`validate.js`). Se coordina con una nota en `impl-notes`.

## Alternativas descartadas
- **Linter o métricas automáticas en CI** (tamaño, complejidad): añaden herramienta y configuración. La checklist y la revisión bastan para este tamaño.
- **Abstraer pronto para «facilitar el futuro»**: la v1 demuestra que el futuro imaginado no llega y que el código especulativo se queda.
