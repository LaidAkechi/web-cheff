# 0001. Generador estático en Node 22 sin dependencias

- Estado: Aceptado (R16 aplicado: `scripts/e2e.js` y `scripts/run.ps1` retirados)
- Fecha: 2026-12-21 · Responsable: ARQUITECTO / DEVOPS

## Contexto
Es la web de una chef privada: contenido estable, pocas páginas, varios idiomas y hosting estático (Cloudflare Pages o Netlify). Se trabaja en Windows y en Linux. El cliente quiere poco mantenimiento y nada de sobreingeniería. Cada dependencia de npm trae actualizaciones, avisos de seguridad y diferencias entre sistemas.

## Decisión
- El build es **Node ≥ 22 y solo módulos `node:`**. `package.json` no tiene `dependencies` ni `devDependencies`, y no hay `npm install`.
- La salida es `dist/` autocontenido: HTML completo por página, un CSS y un JS con hash (8 caracteres de sha256), fuentes propias, `_headers`, `sitemap.xml`, `robots.txt` y `llms*.txt`.
- El build es **determinista**: entradas ordenadas, sin marcas de tiempo, el año sale de `SOURCE_DATE_EPOCH` y `.gitattributes` fuerza LF. Dos builds dan los mismos bytes en Ubuntu y en Windows.
- Las piezas propias se mantienen mínimas y conservadoras: plantillas `html```, minificador de CSS (quita comentarios y espacios) y mini-bundler (ADR-0004).
- Los tests usan `node:test` (ADR-0008).
- No se integran herramientas opcionales del tipo «si está instalado, se usa» (Playwright y similares). Si alguna hace falta de verdad, entra con un ADR que la convierta en dependencia explícita.
- La interfaz son los comandos `npm run <tarea>`, que funcionan igual en PowerShell, CMD y bash. No hay envoltorios por sistema operativo.

## Consecuencias
+ Se clona y se construye. CI no tiene caché de dependencias y la superficie de ataque es mínima.
+ Los hashes son reproducibles y los despliegues se pueden comparar byte a byte.
− No hay TypeScript, JSX, Sass ni optimización de imágenes. Las imágenes se preparan fuera (ancho y alto en `site.json`).
− El minificador y el bundler propios solo admiten lo que dice su contrato. Cualquier otra forma rompe el build a propósito.

## Alternativas descartadas
- **Astro, Eleventy o Vite**: resuelven más de lo que hace falta a cambio de cientos de dependencias transitivas y de actualizaciones mayores periódicas.
- **WordPress u otro CMS**: necesita servidor, base de datos y parches. El contenido cambia poco y cabe en JSON versionado.
- **SPA con hidratación**: perjudica al SEO y al CWV, y no funciona sin JS ni en `file://`.
