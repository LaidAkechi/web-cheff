# Architecture Decision Records

Aquí se registran las decisiones que fijan cómo está montada la web y qué patrones hay que seguir. El contrato operativo sigue siendo [`../DECISIONS.md`](../DECISIONS.md). Los ADR explican **por qué** se decidió así y qué **no** hay que hacer.
Cuando un ADR y DECISIONS.md no coinciden, se corrige uno de los dos en el mismo PR.

Estados posibles:
- **Aceptado**: describe el código actual.
- **Propuesto**: describe el estado final tras un recorte pendiente de [`review-simplicity.md`](../design-dialogue/review-simplicity.md). La línea «Pendiente» dice cuál.
- **Sustituido por NNNN**.

| ADR | Título | Estado |
|---|---|---|
| [0001](0001-generador-estatico-sin-dependencias.md) | Generador estático en Node 22 sin dependencias | Aceptado |
| [0002](0002-motor-e-instancia-sites.md) | Motor (`src/`) e instancias (`sites/<slug>/`) | Aceptado |
| [0003](0003-i18n-una-pagina-por-idioma.md) | i18n: una página HTML completa por idioma | Aceptado |
| [0004](0004-bundle-clasico-unico-file-protocol.md) | Un único bundle clásico (IIFE) que funciona en `file://` | Aceptado |
| [0005](0005-csp-estricta-sin-inline.md) | CSP estricta sin `unsafe-inline` | Aceptado |
| [0006](0006-secciones-como-modulos-registro.md) | Secciones como módulos con registro explícito | Aceptado |
| [0007](0007-media-placeholders-clases-cerradas.md) | Medios: placeholders visibles y clases cerradas | Aceptado |
| [0008](0008-estrategia-de-tests.md) | Estrategia de tests | Aceptado |
| [0009](0009-seo-geo-landings.md) | SEO, GEO y landings | Aceptado |
| [0010](0010-principio-de-simplicidad.md) | Principio de simplicidad | Aceptado (rige desde hoy) |
| [0011](0011-legal-privacidad-sin-cookies.md) | Páginas legales como datos y web sin cookies | Aceptado |

## Cómo se añade un ADR
1. Se copia la plantilla en `NNNN-titulo-en-kebab.md`, con el número siguiente.
2. Máximo 40 líneas. Si no cabe, la decisión es demasiado grande: hay que partirla.
3. Toda dependencia nueva, carpeta de primer nivel nueva, flag nuevo de CLI o clave nueva de `site.json` que no sea de contenido necesita un ADR (ADR-0010).

## Plantilla
```md
# NNNN. Título en imperativo o sustantivo

- Estado: Propuesto | Aceptado | Sustituido por NNNN
- Fecha: AAAA-MM-DD · Responsable: FULLSTACK | DEVOPS | ARQUITECTO
- Pendiente: (solo si es Propuesto) recorte o tarea de la que depende

## Contexto
Qué problema hay, qué restricciones existen (cliente, contrato, plataforma) y qué fuerza la decisión.

## Decisión
Lo que se hace, en frases verificables (ficheros, contratos, reglas).

## Consecuencias
+ Lo que se gana.
− Lo que cuesta o lo que deja de poder hacerse.

## Alternativas descartadas
- Alternativa: por qué no.
```
