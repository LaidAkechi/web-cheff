# Revisión QA · accesibilidad · seguridad (independiente)

Revisado el 21/12/2026 a partir de `src/`, `sites/lumbre/`, `deploy/` y de `dist/` (`npm run build` y `npm test` en verde: 190/190).
No hay navegador en el sandbox. Los contrastes están **calculados**: mezcla oklab de `color-mix` y composición alfa sobre los tokens de `site.json`.
Dueño: **FS** = fullstack, **DO** = devops. Recuento: **1 P1 · 6 P2 · 14 P3**.

## P1 (bloqueante)

**P1-1 · El FAB de WhatsApp no tiene nombre accesible por debajo de 768 px** (WCAG 4.1.2 y 2.4.4). FS
- `src/styles/08-chrome.css:206`: `.fab-label { display: none; }`. Solo vuelve a verse en `@media (min-width: 48em)` (línea 211).
- El SVG lleva `aria-hidden` (`icons.js:38`). En móvil, el CTA flotante principal es por tanto un enlace vacío: el lector de pantalla lee «enlace» o la URL de wa.me.
- Arreglo mínimo: por debajo de 48em, ocultar `.fab-label` con el patrón `.vh`, como ya hace `.hdr-cta span` en `08-chrome.css:97`, en vez de `display:none`. Otra opción es dar al `<a>` un `aria-label` en `layout/fab.js:8`.

## P2 (importante)

**P2-1 · El placeholder del vídeo del hero se solapa con el sello y con la ceja (lo que se ve en la captura a 618 px), y además tiene poco contraste.** FS
- Causa. Por debajo de 60em, el sello y el contenido del placeholder se anclan **en la misma esquina superior derecha**:
  - `hero/style.css:102`: el sello es `position:absolute; top: header-h + .5rem; right: gutter; width: 6.25rem`, es decir, ocupa de y≈76 a 176 px.
  - `hero/style.css:13`: `.hero-media .ph` usa `place-content: start end; justify-items: end; padding-top: header-h + 1.5rem`, así que su contenido arranca en y≈92.
  - El contenido del placeholder es una rejilla con 4 filas (`07-media.css:24-63`): el triángulo `::before`, la cinta, la pista (`max-width: 34ch`, unos 250 px) y la clave, separadas por `.6rem`. En total mide unos 150 px y baja hasta y≈245.
  - `.hero-copy { padding-top: 5.5rem }` (`:103`) solo reserva la altura del sello. Cuando el contenido es más alto que el viewport, la ceja empieza en y≈190, dentro de la franja del placeholder.
  - La regla `@container (max-width: 13rem)` que oculta la pista (`07-media.css:65`) nunca salta en el hero, porque allí el placeholder ocupa todo el ancho.
- Contraste. Con `opacity:.6` (`:13`) y la veladura `::after`, la pista queda en **3,08:1 (oscuro) / 2,45:1 (claro)** y la cinta en **3,54 / 2,58**.
- Arreglo mínimo, en `hero/style.css`:
  - Quitar `opacity:.6`.
  - Dentro de `@media (max-width:59.99em)`:
    ```css
    .hero-media .ph { z-index:1; place-content:start start; justify-items:start;
      padding:calc(var(--header-h) + .75rem) calc(var(--gutter) + 7rem) 0 var(--gutter); }
    .hero-media .ph::before, .hero-media .ph-hint, .hero-media .ph-key { display:none; }
    ```
  - Así queda solo la cinta, arriba a la izquierda, dentro de la franja libre de 5,5rem, y la pista sigue disponible en el `aria-label`.
  - El `z-index:1` sube el placeholder por encima de la veladura, que en el borde izquierdo es casi opaca. El texto del hero sigue por encima, porque `.hero-media` está en z:-2.

**P2-2 · Los bordes de los controles no llegan a 3:1** (WCAG 1.4.11). FS
- `--c-line-strong` es el 28 % de `--c-text` (`02-tokens.css:65`). Da **2,27:1 en oscuro y 1,82:1 en claro**.
- Es el único borde de:
  - los inputs y el select (`06-components.css:94`), cuyo fondo `--c-bg` sobre `.s-config` (surface) solo tiene 1,08:1 de diferencia;
  - las tarjetas `.opt` (`configurator/style.css:24`);
  - la casilla simulada `.opt-check::after` (`:45`);
  - `.step-btn` (`:54`);
  - los chips (`06-components.css:112`);
  - los botones de tema y de menú (`08-chrome.css:83`).
- Arreglo: un token para bordes de control de al menos el 40 % en oscuro (3,41:1) y del 50 % en claro (3,24:1), o subir `--c-line-strong` a esos valores.

**P2-3 · Al elegir una sección en el menú móvil, el foco vuelve al botón del menú** (WCAG 2.4.3). FS
- `header.js:23` tiene `dialog.addEventListener('close', () => open.focus())`.
- El evento `close` se dispara **después** de navegar al ancla (es asíncrono), así que este `focus()` reinicia el punto de navegación secuencial. El siguiente Tab va al CTA del hero y la página vuelve arriba.
- Arreglo: borrar la línea 23. `<dialog>` ya devuelve el foco por sí solo al cerrarse con Escape o con el botón de cerrar.

**P2-4 · El filtro de dieta reordena las tarjetas y deja el texto en 2,15:1.** FS
- `menus/style.css:73-80` aplica `order:1` (el orden visual deja de coincidir con el del DOM y del Tab: 2.4.3 y 1.3.2) y `opacity:.4`.
- Con esa opacidad, el texto muted queda en **2,15:1 / 1,81:1**, y las tarjetas atenuadas tienen CTAs activos (1.4.3).
- Arreglo: quitar `order`. Aplicar la atenuación (`opacity` y `grayscale`) solo a `.mc-media` y, por ejemplo, `border-style:dashed` a la tarjeta.

**P2-5 · Cuando haya vídeo real en el hero, se reproducirá en bucle sin forma de pararlo.** Hoy no ocurre (`src:""`), pero ocurrirá en cuanto se ponga el vídeo. FS
- `media.js:77-89`: con `autoplay`, el vídeo lleva `loop` y no lleva `controls`.
- Esto incumple 2.2.2 (más de 5 s de movimiento sin pausa) e ignora `prefers-reduced-motion`, porque ningún módulo pausa el vídeo.
- Además, `renderMedia` no admite `<track>`. El vídeo de reseñas (testimonio con voz) necesitará subtítulos (1.2.2).
- Arreglo mínimo: no poner `autoplay` si `reduceMotion()` lo pide, más un botón de pausa (un módulo `hero` de unas 10 líneas). Añadir `opts.captions` → `<track kind="captions">`.

**P2-6 · Parpadeo del estado sin JS en cada carga.** FS
- `no-js` → `js` solo cambia en `boot.js:25-26`, dentro del bundle con `defer`. Hasta que se ejecuta, el primer pintado puede mostrar:
  - la nav en una segunda fila con los idiomas (`08-chrome.css:107-110`);
  - la tabla estática en lugar de la comanda.
- Al cambiar la clase hay CLS en la cabecera y en el hero.
- Arreglo: añadir `document.documentElement.className='js'` a `theme-init.js`, que se carga síncrono y sigue por debajo de 400 B. Hay que anotarlo en `impl-notes`, porque el contrato dice que theme-init solo aplica el tema.
- Riesgo: si el bundle no carga, el formulario queda oculto. Para evitarlo, `boot` puede volver a poner `no-js` si falla.

## P3 (menores)

1. **Live region al cargar la página** (`configurator.js:116-117,138`). `update(false)` rellena `role=status` a los 300 ms, así que se anuncia «Total estimado…» sin que nadie haya tocado nada. También se re-anuncia en cada tecla en el campo de alergias. Arreglo: escribir el status solo si `animate` y el total ha cambiado. FS
2. **Números en los nombres accesibles.** `<span class="cf-n">01</span>` está dentro de cada `label`/`legend` (`configurator/index.js:62,69,78,84,90,96`) y el nombre queda «01Menú». Arreglo: `aria-hidden="true"` en `.cf-n`. FS
3. **Comensales 0 o campo vacío.** `estimate` usa 4 en silencio (`pricing.js:42`) mientras el input muestra 0 o nada, y el mensaje de WhatsApp dice 4 sin avisar. Arreglo: tratarlo como `belowMin` y mostrar el aviso. FS
4. **Fecha anterior al mínimo.** Solo se fija `min` (`configurator.js:32`). Con `novalidate`, una fecha escrita a mano antes del mínimo se envía tal cual. Arreglo: añadir un aviso `warn.leadTime` y `aria-invalid`. FS
5. **Carrusel: el foco se pierde.** `b.disabled = …` (`carousel.js:17`) desactiva el botón que tiene el foco al llegar al final, y el foco cae a `<body>`. Arreglo: usar `aria-disabled` y no hacer nada en el click. FS
6. **El menú móvil se cierra con cualquier toque en una zona vacía.** El `<dialog>` ocupa toda la pantalla (`08-chrome.css:112-131`) y `t === dialog` (`header.js:21`) es cierto en todo el hueco que deja `margin-block: auto`. Arreglo: quitar ese caso. Escape y el botón de cerrar ya bastan. FS
7. **Placeholders decorativos expuestos.** `renderMedia` ignora `opts.decorative` cuando no hay `src` (`media.js:63-66`). El hero y el fondo de contacto se exponen como `role=img` y el lector anuncia «Pendiente: vídeo…» antes del `h1`. Arreglo: con `decorative`, poner `aria-hidden="true"` y no poner `role`. FS
8. **El alt por defecto será la indicación para el fotógrafo.** `alt: m.alt || hint` (`media.js:97`), y `hint` es la indicación de rodaje («plano cenital, 8–12 s»). Arreglo: que `validate` exija `media.<key>.alt` cuando haya `src`. FS
9. **Contraste de la zona actual en modo claro.** `.zone.is-current .zone-fee` (13,6 px) queda en **4,30:1** (`area/style.css:15,23`, solo en las landings). Arreglo: subir la mezcla al 6 % o usar `--c-text`. FS
10. **Movimiento con scroll aunque se pida menos movimiento.** La regla global de `prefers-reduced-motion` (`09-utilities.css:17`) solo cambia la duración, y la animación `j-in`/`j-fill` ligada a `view()` (`journey/style.css:68-73`) sigue desplazando al hacer scroll. Arreglo: meter ese `@supports` dentro de `@media (prefers-reduced-motion: no-preference)`. FS
11. **4K.**
    - `html{font-size:calc(.625vw + 6px)}` (`04-base.css:9`): el zoom al 200 % en pantallas de 1600 px o más solo aumenta el texto entre 1,2 y 1,8 veces, porque la parte en vw se encoge. Arreglo: limitarlo con `clamp(100%, …, 125%)`.
    - `renderMedia` no genera `srcset`/`sizes`, así que las fotos reales de 1600 px se verán borrosas en 4K o retina. FS
12. **`Permissions-Policy: interest-cohort=()`** (`deploy/headers.json:30`). FLoC ya no existe y Chrome registra «Unrecognized feature» en la consola, lo que puede hacer fallar el `e2e`, que trata los errores de consola como fallo. Arreglo: quitarlo. DO
13. **Enlaces legales a `#`** (`site.json:181-185`). Además, `--strict` no lo detecta. Arreglo: tratar `href:"#"` como placeholder en `validate`. FS/DO
14. **Sin JS, el ticket muestra «Fecha por decidir» y una REF vacía.** `tk-meta` no lleva `js-only` (`configurator/index.js:106`). Arreglo: marcarlo `js-only`. FS

## Seguridad: correcto (con evidencia)
- **Escape.** Ningún `raw()` recibe contenido. Los únicos usos son de confianza:
  - `icons.js` y `journey ticks()`, que generan SVG propio;
  - `emph()`, que hace `esc()` **antes** de sustituir `*x*`;
  - el head y el bodyEnd de devops;
  - `jsonScript`, que escapa `<`, U+2028 y U+2029 (`html.js:54-58`).
- **Enlaces y URLs.**
  - No hay ningún `target=_blank`.
  - `wa.me` lleva solo dígitos y el texto con `encodeURIComponent` (`whatsapp.js:23-27`).
  - `tel:` lleva solo `+` y dígitos.
  - `validate.js:64,70,95` exige https en `mapsUrl`, `social` y `reviewWriteUrl`.
- **Calle.** La calle no aparece en `dist/` ni en `#site-data`. La única coincidencia de «Exemple» en `ca/` es la nota de reseña, un falso positivo.
- **CSP.** Es coherente con lo que se carga:
  - todo sale de `self`;
  - `data:` solo se usa para el grano SVG del CSS;
  - `style.setProperty` (`velada.js:16`) es CSSOM y no lo bloquea `style-src`;
  - `form-action 'none'` no afecta, porque el formulario hace `preventDefault`.

## Tests: huecos que valen la pena (sin sobreingeniería)
- **T1 (FS).** Test estático de que cada clave `tc('…')`/`warn.*`/`whatsapp.*` usada en `src/client/modules/*.js` existe en `content.client` de cada idioma. Hoy la regla «sin ⟦» solo mira el HTML generado en el build, no lo que pinta el cliente en el navegador.
- **T2 (FS).** En `contrast.test.js`, añadir:
  - un par «no texto» ≥ 3:1 para el borde de los controles (habría detectado P2-2);
  - el texto del placeholder del hero.
- **T3 (DO).** En `e2e.js`, que ya usa Playwright de forma opcional:
  - añadir los anchos 320 y 618 a `WIDTHS`;
  - una pasada con `javaScriptEnabled:false` y otra con `data-theme=light`;
  - comprobar que todo `a`/`button` visible tiene `innerText` o `aria-label` (habría detectado P1-1, porque `innerText` ignora `display:none`);
  - un smoke de la comanda: cambiar los comensales a 20 y comprobar que `[data-tk=send]` incluye «evento a medida».

## Sin verificar (necesita navegador, fase C)
- CSP `<meta>` con `'self'` en `file://`: Firefox trata cada fichero como un origen distinto. Hay que comprobar que la app y las fuentes cargan con `--target file`.
- Cabecera entre 384 y 400 px: la marca, el tema, «Reservar», el menú y los huecos suman unos 347 px de 348 disponibles (cálculo aproximado). Si no cabe, sube el corte de `.hdr-cta` a 26em.
