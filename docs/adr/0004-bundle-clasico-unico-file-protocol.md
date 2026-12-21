# 0004. Un único bundle clásico (IIFE) que funciona en `file://`

- Estado: Aceptado (R13 aplicado por fullstack)
- Fecha: 2026-12-21 · Responsable: DEVOPS (bundler) / FULLSTACK (cliente)

## Contexto
El cliente quiere poder abrir `dist/index.html` con doble clic. Los módulos ES nativos no cargan en `file://` (CORS), y un bundler como esbuild sería una dependencia (ADR-0001). El JS es poco: configurador, header, tema, FAB, carrusel y reloj.

## Decisión
- El código se escribe en ESM (`src/client/boot.js`, `src/client/modules/<name>.js` y `src/lib/*.js`) y `core/bundle.js` genera **un único `assets/app.<hash>.js`**: un IIFE `'use strict'` con `start();` al final, cargado con `defer`.
- Forma permitida, la única: `import { a, b } from './rel.js'`, estático, relativo, con nombres y con `.js`. Están prohibidos default, `* as`, `as`, imports de efecto, `import()`, `export default`, `export {}`, `export *`, `import.meta` y `require`. Los nombres de nivel superior tienen que ser únicos en todo el bundle. Si se incumple, el build falla con fichero y motivo.
- Los ficheros se ordenan topológicamente y se detectan los ciclos.
- Entran en el bundle `boot.js`, los `modules` que piden el layout y las secciones activas, y las `lib` que estos importen. Nada más.
- `theme-init.js` es un script clásico aparte, síncrono en `<head>` y de 400 B como máximo. Solo aplica `data-theme` desde `localStorage`.
- Arranque: `start()` cambia `no-js` por `js`, lee `#site-data` y ejecuta `fn(el, ctx)` en cada `[data-module~=name]`, con un `try/catch` por módulo.
- **Mejora progresiva**: sin JS se ven la tabla de precios, el enlace genérico de WhatsApp y la navegación en una segunda fila.
- **`file://` se resuelve en un solo sitio**: `npm run build -- --target file` escribe `index.html` en los enlaces a carpetas. El cliente no reescribe enlaces.

## Consecuencias
+ Una sola petición de JS (unos 6 KB gzip), sin dependencias, válido para cualquier hosting y para `file://`.
+ Las `lib` puras se comparten tal cual entre el build (tabla sin JS) y el navegador (comanda en vivo), con la misma lógica de precios.
− No hay code splitting ni árbol de dependencias de terceros. Si el JS superara unos 15 KB gzip (`budgets.jsKb`), habría que revisar esta decisión.
− El ámbito compartido obliga a usar nombres únicos (por ejemplo `pricingFind`, `bootRegistry`).
− Un build `web` abierto con doble clic muestra el listado de carpetas al navegar: hay que usar `--target file`.

## Alternativas descartadas
- **ESM nativo con `<script type="module">`**: no funciona en `file://` (fue la propuesta de la ronda 1).
- **esbuild o Rollup**: son dependencias. El subconjunto que necesitamos cabe en unas 110 líneas probadas.
- **Un script por módulo**: más peticiones y orden frágil, y sigue haciendo falta un sistema de módulos.
- **Parchear enlaces en el cliente además de `--target file`**: son dos mecanismos para lo mismo y el parche no sirve sin JS.
