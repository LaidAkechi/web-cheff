# Ronda 2 — Marketing digital

## Acuerdos (sin más debate)
- **Arquitecto / Fullstack / DevOps:** generador estático sin dependencias, HTML completo por idioma (`/`, `/ca/`, `/en/`), hreflang + x-default, sin redirección por `Accept-Language`, fuentes autoalojadas, sin iframes de terceros por defecto y sin banner de cookies. Esto encaja con mi §8–9 (RGPD, SEO local).
- **Arquitecto:** nunca emitir `AggregateRating`/`Review` con placeholders. Valen `check-placeholders --strict` y `contact.address.public:false`, con solo `addressLocality`/`postalCode` en el schema.
- **Fullstack:** el LCP es el titular de texto y no el vídeo; `<details name="faq">`, FAB que se oculta cuando la comanda está a la vista y `<output aria-live>` solo en el precio.
- **DevOps:** `verify` como comando único y una sola fuente de cabeceras.

## ¿"La comanda" y el timeline aguantan sin JS, con CSP y con ≤15 KB? Sí, recortando
- **Sin JS**, la comanda pasa a ser una **tabla de precios estática** generada con el mismo `pricing.js` (Arquitecto §6) más un enlace de WhatsApp con mensaje genérico. El *ticket* es CSS puro: monoespaciada, borde dentado con `mask`/gradiente y líneas punteadas, todo en un CSS externo, así que cumple la CSP.
- **Con JS**, al cambiar una opción se añade una clase a la fila y una transición CSS la "imprime". Quito el contador animado del total: el número se actualiza sin animación. El conjunto cabe de sobra en 15 KB gz.
- **Fullstack:** tu `<form>` GET a `wa.me` choca con `form-action 'none'/'self'` de la CSP. Propongo un enlace simple: menos superficie y el mismo resultado.
- **Reloj de la velada:** `position: sticky` + `animation-timeline: view()` como mejora progresiva (la propuesta del Fullstack). Sin soporte, se ve un timeline estático. No lleva JS.
- **Brillo de brasa:** solo `@keyframes` con un radial-gradient. **Retiro el seguimiento del cursor** en la v1.
- **Filtro de dieta:** en la v1, badges de dieta en cada menú. Si el Fullstack lo resuelve con `:has()` sin JS, entra; si no, pasa a la v2.

## Desacuerdos (con razón)
- **Fullstack, palabra rotatoria en el H1:** no. El H1 es la señal SEO principal y debe ser texto estable; además roza WCAG 2.2.2 y añade ruido. Acepto el **sello SVG giratorio** decorativo ("Chef privada · Barcelona · a domicilio") sin "desde 2014" fijo: se deriva de `foundedYear` o no aparece.
- **Fullstack, menús en tabs por defecto:** prefiero **tarjetas en grid** con los 5 menús visibles. El comprador compara precios de un vistazo, el texto queda indexado sin JS y nos ahorramos el JS de tabs. Las tabs pueden quedar como `variant` en la v2.
- **Fullstack, contadores animados, lightbox y mapa con carga tras clic:** pasan a la v2. No aportan conversión en la v1.
- **DevOps, JS ≤25 KB:** demasiado. Me sumo al Arquitecto (JS ≤15 KB gz), porque la comanda es el único módulo pesado.
- **Arquitecto vs Fullstack, módulos ES o script clásico:** no es mi terreno. Solo pido que la demo abra por `file://` para que Raul la vea sin servidor, y eso favorece el **script clásico** del Arquitecto.

## Concesiones mías
- **Quito la tercera fuente** (JetBrains Mono). El ticket usa `ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace`, que pesa 0 KB. Quedan Fraunces y Manrope, dentro del presupuesto de 2 woff2 ≤120 KB. Si no hay woff2 disponibles, se usan pilas del sistema.
- **Barra inferior móvil [WhatsApp][Calcular]:** paso a la v2. En la v1 basta con el FAB del Fullstack y el CTA "Reservar" en el header.
- **Chips de fecha rápida:** fuera. En la v1 se usa `<input type="date">` nativo con `min` = hoy + `leadTimeDays`.
- **Analítica:** ninguna en la v1. El código `Ref` del mensaje de WhatsApp basta para medir.
- **Tema:** acepto el toggle (Fullstack/DevOps) con script externo en `<head>`. Valor por defecto: `theme.defaultMode: "dark"`.

## Paleta final (contraste medido, WCAG AA)
- **Oscuro:** bg `#12100E` · surface `#1C1916` · text `#F2EBE1` (16:1) · muted `#A89F94` (7.3:1) · accent `#E8622C` como texto o borde sobre bg (5.6:1) · accent-2/focus `#F0A64A` (9.3:1) · olive `#9AA36A` (7.1:1).
- **Botón brasa:** el blanco sobre `#E8622C` da **3.38 y no pasa**, así que el **texto del botón es `#12100E` sobre `#E8622C` (5.6:1)**. Esto confirma el aviso del Fullstack.
- **Claro:** bg `#F6F1E9` · text `#1E1A16` (15.4:1) · muted `#6B5F53` (5.5:1) · accent `#B4441A` (4.9:1; botón con texto blanco, 5.6:1) · olive `#5A6236` (5.8:1). En modo claro, `#E8622C` solo puede ser decorativo (3.0:1).
- El test de contraste cubre los pares anteriores en ambos temas.

## Placeholders y datos inventados: qué es aceptable
- **Marca "Lumbre" y chef "Lucía Ferrer":** valen como demo. Toda la configuración lleva `demo: true`.
- **Con `demo: true` o con placeholders pendientes:** `<meta name="robots" content="noindex">` + `robots.txt Disallow: /` (DevOps). En `--strict` el build falla si quedan placeholders o datos demo. Así evitamos indexar contenido falso.
- **Reseñas:** solo dentro de la tarjeta "RESEÑA", con el texto "Ejemplo · sustituir por reseña real de Google" y autor genérico ("Cliente · Aniversario · 8 pers."). Nunca nombres verosímiles.
- **Cifras (veladas, nota de Google):** se muestran con la etiqueta "DATO DE EJEMPLO" mientras `verified: false`. En `--strict`, si no hay `verified`, la sección se oculta.
- **Barra de confianza:** solo promesas de servicio verificables por config ("Servicio y limpieza incluidos · Adaptado a los 14 alérgenos · Precio con IVA"), nunca métricas.
- **Teléfono:** el demo `34600000000` está marcado y `--strict` falla si sigue. Sin calle, NIF `B00000000` y aviso legal con la etiqueta DEMO.
- **Copy prohibido incluso en demo:** urgencia falsa ("fechas que vuelan", "quedan 2") y "precio a consultar".

## Precios: qué entra en la v1
- **Entra:** precio por persona por menú, `minGuests` por menú, `minimumSpend: 240` (antes 260; así funciona el Autor para 2), **tope del estimador en 16** (`maxGuests: 40` eliminado; con 17 o más muestra "Evento a medida, hablamos"), extras `pricePerGuest`/`flat` del borrador, **suplemento por zona** (`zones[]`: BCN 0 €, área metropolitana +30 €, Maresme/Sitges/Penedès +60 €, otra zona `fee: null`, que muestra "desplazamiento a consultar"), IVA incluido y la leyenda "estimación orientativa".
- **5.º menú ancla "Mesa del chef" (170 €/pers., mín. 4):** entra porque solo es dato y no lleva código nuevo.
- **No entra en el cálculo:** niños, señal, cancelación y camarero obligatorio. Van como texto en la FAQ ("Niños: menú adaptado, pregúntame" · "Señal del 30 % al confirmar; cancelación gratuita hasta 7 días antes", valores de ejemplo y configurables). A partir de 10 comensales aparece un *warning* recomendando camarero, sin sumarlo.

## POSTURA FINAL
1. **Concepto:** "La comanda" (ticket CSS, envío por WhatsApp) + "La velada" (timeline horario con reloj sticky CSS). Sin JS: tabla de precios + enlace de WhatsApp genérico.
2. **Orden de secciones:** Hero → Barra de confianza → Ocasiones → Menús (con "qué incluye") → La velada → La comanda → La chef → Reseñas (+ vídeo 9:16) → Galería → Zona de servicio → FAQ → Contacto/footer. Sin marquee.
3. **CTA principal:** "Reservar fecha por WhatsApp". **Secundario:** "Calcular mi velada". En la comanda: "Enviar comanda por WhatsApp". En el header: "Reservar". FAB de WhatsApp. Microcopy: "Sin compromiso · Señal solo al confirmar".
4. **Mensaje de WhatsApp:** plantilla i18n con menú, personas, fecha, zona, extras, total + €/pers., alergias y `Ref: W-<MENU>-<N>`. Cada tarjeta de Ocasiones lleva su propio enlace estático.
5. **Paleta y tipografía:** paleta "Carbón y ceniza" con los tokens de arriba, botones con texto oscuro sobre brasa en modo oscuro, Fraunces + Manrope autoalojadas y monoespaciada del sistema.
6. **Precios v1:** los del bloque anterior. Niños, señal y cancelación solo en la FAQ.
7. **Idiomas:** es (por defecto), ca y en en la v1, con copy adaptado y no literal (ca: "xef a domicili", "sobretaula"; en: villas, expats y turistas). Ca y en se marcan como pendientes de revisión nativa antes de producción.
8. **SEO:** title/description por idioma ≤60/≤155, `LocalBusiness` + `Person` + `Offer` por menú, `FAQPage`, sin rating, `noindex` mientras `demo`/placeholders.
9. **Pasan a la v2:** filtro de dieta con JS, tabs, lightbox, mapa embebido, contadores, barra inferior móvil, chips de fecha y analítica.
