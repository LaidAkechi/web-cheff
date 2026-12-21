# 0008. Estrategia de tests

- Estado: Aceptado (limpieza de duplicados y saltos y R16 aplicados)
- Fecha: 2026-12-21 · Responsable: DEVOPS (integración) / FULLSTACK (unitarios)

## Contexto
El cliente pide robustez sin sobreingeniería. Lo que más importa que no se rompa: precios, enlaces de WhatsApp, SEO/hreflang, CSP, que no se publique la calle, el determinismo del build y que la web funcione sin JS. No hay dependencias (ADR-0001).

## Decisión
- **`node:test` y `node:assert/strict`**, sin librerías. `npm run verify` = `validate` + `build` + `test`, y es exactamente lo que ejecuta CI en Ubuntu y Windows con Node 22.
- **Tres capas, y cada regla se prueba en una sola**:
  1. **Unitarios** (`tests/unit/`): funciones puras como `estimate`, `ticketLines`, `buildMessage`, `refCode`, `formatMoney`, `tr` y `renderMedia`, y el contraste WCAG de los tokens.
  2. **Configuración** (`tests/config.test.js`): `validateSite` sin errores en cada instancia de `sites/` y en el fixture, más un caso negativo por regla de `core/validate.js`. Una regla de configuración nueva es una línea en `validate.js` más un caso en la tabla.
  3. **Salida** (`html`, `build`, `headers`, `bundle` e `i18n.test`): se construye en un directorio temporal y se inspecciona `dist/`, con un `h1` por página, ids y anclas válidos, `alt` y medidas, nombre accesible de enlaces y botones, hreflang recíprocos, title y description únicos (las longitudes, solo en `validate`), JSON-LD (nodo `#business` estable, `areaServed` sin duplicados, reserva) y sin `*énfasis*` en textos planos, la CSP y sus prohibiciones, que la calle no salga, `wa.me`, el determinismo (dos builds), los presupuestos gzip, el servidor con sus cabeceras, `vm.Script` y `node --check` del bundle, y la paridad de idiomas.
- **El fixture `tests/fixtures/mini-site`**, con su propio motor, prueba el pipeline sin depender de la copy de Mazicheff. Las variantes (`strict`, idioma de respaldo, analítica, `--target file`, `showStreet`) se generan con `fixtureVariant()`.
- **Sin saltos condicionales**: un test o pasa o falla. Nada de «se omite si X aún no existe». Un `t.skip` necesita una razón permanente.
- No hay snapshots de HTML completo: las aserciones son sobre propiedades (estructura, enlaces, atributos).
- No hay E2E de navegador en v1. La verificación visual (capturas en varios anchos) es manual en la fase C. Si se automatiza, entra con un ADR y una dependencia explícita.
- Cada test dice qué protege en su nombre y su mensaje de fallo señala el fichero o la clave.

## Consecuencias
+ Unos 180 tests en unos segundos, sin `npm install`. Cada fallo apunta a una regla concreta.
+ No probar lo mismo dos veces reduce el mantenimiento al cambiar una regla.
− Sin navegador no se detectan regresiones visuales ni de interacción: dependen de la revisión manual.
− Las comprobaciones de HTML con expresiones regulares (`tags()`) son aproximadas. Funcionan porque el HTML lo genera el propio motor.

## Alternativas descartadas
- **Jest o Vitest**: son dependencias y `node:test` cubre lo necesario.
- **Snapshots de HTML**: frágiles ante cualquier cambio de copy y se acaban aceptando sin revisar.
- **Playwright obligatorio en CI**: dependencia pesada y navegadores en CI. No compensa para una web de una sola página y tres idiomas.
- **Validar en las secciones y además en los tests**: era la duplicación de la v1.
