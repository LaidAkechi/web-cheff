# Revisión de marketing: Mazicheff frente a pablomunozchef.com (2026-12-21)

Fuentes: `ref-pablomunozchef.md`, DECISIONS §6b, `site.json`, `content/es.json` y `dist/index.html` (build de hoy: HTML 14,9 KB gz, JS 5,6 KB gz, 27 placeholders, `demo:true`).

## 1. Veredicto
- **Qué hace mejor la referencia:** se ve real. Hay fotos y vídeo del chef y de los platos por todas partes, reseñas con nombre justo después del hero, campaña de Navidad activa y un posicionamiento premium (villas, empresas, «dirección culinaria»). Por eso se percibe como cara y fiable.
- **Qué hacemos mejor nosotros:** el precio se ve al instante (desde 65 € en el hero, tarjetas con precio y la comanda con su total), se reserva en un clic por WhatsApp con la comanda ya escrita, la página es mucho más corta y ligera, está en 3 idiomas con hreflang y tiene SEO/GEO, no usa cookies y las condiciones son más amables (señal del 30 % frente al 50 %).
- **¿Está «agresiva y perfecta»?** Todavía no. La estructura convierte mejor que la de la referencia, pero ahora es una maqueta: imágenes SVG de ejemplo, reseñas marcadas «EJEMPLO» y la prueba social en la sección 6 de 8. Lo que falta es sobre todo **material real**, no código.

## 2. Los 6 cambios más importantes (por impacto)

| # | Qué cambiar | Dónde | Tipo | Esfuerzo |
|---|---|---|---|---|
| 1 | **Material real.** Hacen falta: un vídeo del hero de 8–12 s (brasa y emplatado) con su poster, el retrato del chef, las fotos de los 3 menús y **una foto para «a medida»**. La clave `menu.medida` no existe en `site.json` y por eso esa tarjeta sale sin imagen. Hacen falta también 3 reseñas reales con nombre (p. ej. «Laura M. · Aniversario»). Después, `verified:true` y `demo:false` | `site.json` (`media.*.src`, añadir `menu.medida`, `reviews`), `es/ca/en.json` (`reviews.items[].meta`), `media/` | Contenido | M (depende de la sesión de fotos; el código ya lo admite) |
| 2 | **Prueba social en el hero.** Una línea bajo los CTA: «★ 4,9 · 127 reseñas en Google →», que enlace a `#reviews` o a Google. Usa los datos de `site.reviews`. En modo demo lleva la marca EJEMPLO. No añade scroll y es lo que más copia la referencia | `src/sections/hero/index.js` y la clave nueva `hero.rating` | Código + contenido | S |
| 3 | **Campaña de temporada, ya.** Hoy es 21-dic: «Fin de Año y Reyes en casa: quedan fechas el 31-dic y el 5/6-ene». Va en el kicker del hero y en el `lead` de menús, y se quita a mano el 7-ene. Sin código y sin lógica de fechas, así el build sigue siendo determinista | `hero.kicker`, `menus.lead`, `client.whatsapp.default` (mencionar la fecha) en es/ca/en | Contenido | S |
| 4 | **Precio con maridaje en cada tarjeta** («85 € · con maridaje 117 €»). Es lo que hace la referencia y pone un ancla de precio que sube el ticket medio. Se calcula con `extras.wine`, sin datos nuevos | `src/sections/menus/index.js` y la clave `menus.withWine` | Código + contenido | S |
| 5 | **Condiciones en el microcopy, no solo en la FAQ.** Cambiar «Sin compromiso · Señal solo al confirmar» por «Señal del 30 % al confirmar · Cancelación gratis hasta 7 días». Reduce el riesgo percibido justo en el clic. Es una sola línea y no crea sección nueva (la regla de §1, «señal y cancelación solo en la FAQ», se refería a no hacer bloques) | `ui.cta.micro` en es/ca/en | Contenido | S |
| 6 | **Posicionamiento premium y B2B en la copy.** El lead del hero debe decir «casas, villas y empresas». La tarjeta «a medida» debe hablar de villas, empresas y grupos de más de 16, con un enlace a la landing `empresas`. En `about.lead` va una credencial **verificable** (restaurantes donde trabajó, años). Hoy «formado en Barcelona y el País Vasco» es vago | `hero.lead`, `menus.items.medida.*`, `about.lead/body` (+ un enlace en `menus/index.js` si se quiere el link, S) | Contenido (+ código mínimo) | S |

Nada de esto alarga la página: son líneas dentro de secciones que ya existen. No hay dependencias, `style=` ni scripts de terceros, y la CSP y la ausencia de cookies no cambian.

Opcional, si después aún sobra scroll: pasar `journey` de 5 a 4 pasos (fusionar los de las 22:30 y las 23:15). Es contenido y de esfuerzo S.

## 3. Qué NO copiar de la referencia
- **El collage de ~20 fotos, la tira horizontal, el marquee y el carrusel 01/07.** Contradicen «menos scroll» (§6b) y son el principal motivo de su peso. Con 6 fotos buenas basta.
- **10 menús con la carta plato a plato.** Provocan parálisis de elección. Lo nuestro (3 cerrados + 1 a medida) convierte mejor y es lo que pidió el cliente.
- **El formulario largo («Cuestionario Culinario Exclusivo»).** Es más fricción y la respuesta llega más tarde. Nuestra comanda por WhatsApp con el precio ya visible es superior. Además, un formulario obligaría a tener backend, RGPD con almacenamiento y quizá un captcha de terceros.
- **El depósito del 50 % y el bloque de 4 cifras de penalización.** Filtra clientes, pero frena al particular. Nos quedamos con el 30 % y la cancelación gratis hasta 7 días.
- **La copy grandilocuente y en spanglish** («High-Performance Breakfast», «perfil gastronómico exacto»). Seguimos con un tono concreto y en el idioma de cada página.
- **El catálogo de servicios** (batch cooking, nutrición deportiva, coctelería). Dispersa el mensaje. Si llega a haberlos, irían en landings (`site.landings[]`), no en la home.
- **Slider Revolution, vídeo pesado sin control y WordPress.** Nuestro vídeo debe llevar poster, `preload="none"` y el botón de pausa que ya existe.
