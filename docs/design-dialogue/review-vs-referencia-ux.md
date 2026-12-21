# Revisión UX/arte: Mazicheff vs pablomunozchef.com (2026-12-21)

Base: `dist/index.html` (build de hoy, 8 secciones, CSS 12,2 KB gz y JS 5,6 KB gz) y CSS de `src/`. Manda DECISIONS §6b.

## 1. Veredicto
- **No hace falta rediseñar.** Nuestra base es mejor que la referencia en ritmo, peso, precio inmediato (configurador) y mobile, porque los menús van en carril horizontal y hay CTA y FAB de WhatsApp siempre visibles.
- **Jerarquía:** el hero está bien. El fallo es el orden: la primera prueba social (4,9 ★) llega en la 6.ª sección y las condiciones (señal, cancelación) quedan escondidas en la FAQ.
- **Percepción premium:** hoy la frenan los placeholders, no el código. Además, el hero tiene 4 animaciones en bucle a la vez, y eso resta calma. En mobile, el hero reserva 5,5 rem solo para el sello.

## 2. Top 6 cambios (por prioridad)
| # | Qué | Dónde | Por qué | Esf. |
|---|---|---|---|---|
| 1 | **Prueba social arriba.** Una línea «★ 4,9 · 127 reseñas en Google» enlazada a `#reviews`, fusionada con `.micro` para no sumar altura. Además, reordenar a hero → menus → **reviews** → journey → configurator → about → faq → contact | `sections/hero/index.js` (nuevo `.hero-rating`, reutiliza el SVG de estrella de `.rv-summary`) y `sites/mazicheff/site.json` `sections[]` | Es lo que mejor hace la referencia. Hoy la confianza llega tarde. Mientras `verified:false` debe llevar «ejemplo» (DECISIONS §1). Si no, no se renderiza | S |
| 2 | **Banner de campaña configurable** («Navidad en casa · 24, 25 y 31 dic →»). Va en el hero como píldora encima del kicker. Se configura con `site.campaign {id, from, to, menu?}` y `content.campaign.<id>.{label,cta}`, y lleva `Ref W-CAMP-<ID>` | `sections/hero/index.js` + `style.css` (`.hero-campaign`). El build lo pinta solo si hoy cae entre `from` y `to`. `validate` avisa si la campaña ha caducado | Hoy es 21-dic: estamos en plena temporada. No alarga la página (1 línea). Sin JS | S-M |
| 3 | **Carta desplegable por menú.** Sustituir `.mc-dishes` por `<details class="mc-carta"><summary>Ver la carta · 9 pases</summary><ol>…</ol></details>`, con la carta **completa** y la línea «con maridaje: X €/pers.», que se calcula a partir de `extras.wine` | `sections/menus/index.js`, `menus/style.css` | Las tarjetas se acortan unas 6 líneas cada una y quedan a la misma altura. Además se corrige una incoherencia: el Menú Autor dice «9 pases» y lista 5. Es nativo, accesible por teclado y Google lo indexa | S-M |
| 4 | **Condiciones en 4 cifras grandes:** 30 % de señal · cancelación gratis hasta 7 días antes · 3 días de antelación · 240 € de mínimo. Es un `<dl class="cf-terms">` que **sale de `site.pricing`**, sin cifras escritas a mano | `sections/configurator/index.js`, bajo el CTA del ticket. Estilo `.ab-stats` (reutilizar) | Da confianza y filtra justo donde se decide. Nuestro 30 % es un argumento frente al 50 % de la referencia. Así se puede acortar la respuesta 5 de la FAQ. **Hay que corregir DECISIONS §1**, que hoy dice «solo en la FAQ» | M |
| 5 | **Calma en el hero y menos scroll en mobile.** Quitar la animación `emberText` y el `drop-shadow` del `em` del H1 (dejar el degradado estático). Quitar `flicker` de `.seal-core .i`. En `<60em`, ocultar `.hero-seal` y eliminar `.hero-copy{padding-top:5.5rem}` | `sections/hero/style.css` | Hoy hay 4 bucles a la vez (ember, shimmer, spin y flicker). Lo premium es la contención. En mobile se recuperan unos 90 px sobre el pliegue y se ahorra repintado. `prefers-reduced-motion` ya está cubierto en `09-utilities.css` | S |
| 6 | **Contacto directo visible arriba:** el teléfono en texto (`tel:`) en el header a partir de 80em, en lugar de `.social-hdr` (hoy solo se ve a partir de 90em y aporta poco). En el `<dialog>` móvil, añadir teléfono y email en `.nd-foot` | `layout/header.js`, `styles/08-chrome.css` | Cliente B2B y de villas: el teléfono visible transmite solvencia, como en la referencia. En la barra móvil no se toca: ya están el CTA y el FAB | S |

Siguiente paso, **solo cuando haya fotos reales**: una variante `variant:"strip"` de `gallery`, en una sola fila con scroll-snap, `grid-auto-rows` de ≤13 rem y ≤8 fotos, que sustituya al bento (más alto). Iría dentro de `about` o justo después de `menus`.
Prerrequisito P0 que no es código: la **fotografía real** (hero, 3 menús y retrato) es lo que hace premium la referencia. `renderMedia` y la pausa de vídeo ya están listos.
Mientras `media.reviews.video` sea un placeholder, conviene no pintar `.rv-video`: en mobile añade unos 20 rem de una caja vacía.

Restricciones de los 6 cambios: ninguno alarga la página, ni añade dependencias o `style=`. Todos funcionan sin JS, salvo el 2, que tampoco lo necesita. Mantienen AA: foco en `summary` y contraste de los tokens actuales.

## 3. Qué NO copiar
- **Slider Revolution, collage de 20 fotos y tira de otras 20:** LCP y peso disparados, y una página muy larga. Contradice §6b y los presupuestos (`budgets`).
- **Cinta marquee:** es movimiento sin información y suma altura. Ya está en v2. Como mucho, una línea estática.
- **Foto al pasar el ratón por el nombre del menú:** no funciona en táctil y no es accesible.
- **10 menús:** provocan parálisis de decisión. Mantener 3 + 1 a medida, y la campaña como 5.º temporal como mucho.
- **Formulario-cuestionario largo con respuesta diferida:** nuestra ventaja es el precio al instante más WhatsApp.
- **Carrusel numerado 01/07 de servicios y bloque día/noche:** alargan sin convertir. `occasions` ya está desactivado por eso.
- **Vídeo de fondo obligatorio:** solo con poster ligero como LCP, botón de pausa y nada de autoplay si hay `prefers-reduced-motion`.
- **Mezcla ES/EN en la copy, tono grandilocuente, señal del 50 % y pie de 4 tarjetas que repite el menú.**
