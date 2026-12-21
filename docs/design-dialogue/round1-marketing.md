# Ronda 1 — Marketing digital (conversión, marca, SEO local, copy)

## 1. Posicionamiento y concepto creativo
- **Posicionamiento:** no vendemos "un chef", vendemos **una noche sin trabajo para el anfitrión**: el restaurante viene a casa, con la cocina limpia al terminar y el precio claro desde el principio. Lo que nos diferencia de Take a Chef/Airbnb es la relación directa con la chef (sin comisión, trato humano y una respuesta rápida por WhatsApp).
- **Concepto: "La comanda"**. Toda la web gira en torno a un objeto real de cocina, el **ticket de comanda**. El usuario "escribe su comanda" (menú, personas, fecha, zona, extras), la ve imprimirse en un ticket térmico con el total en vivo y la **envía por WhatsApp tal cual**. Esto convierte el formulario, que es lo que nadie quiere rellenar, en el momento más memorable de la web. Encaja con la marca "Lumbre" (fuego, brasa) y no se parece a ninguna plantilla.
- **Hilo narrativo:** "Del mercado a la sobremesa". Hay un reloj que avanza por la velada (18:30 → 23:15) y que estructura la sección "La velada".
- **Tono verbal:** cercano y seguro, en primera persona de Lucía ("llego", "cocino"), sin superlativos vacíos ("experiencia única", "pasión por la cocina" quedan prohibidos). Frases cortas y sensoriales, con datos concretos.

## 2. Dirección de arte
- **Paleta "Carbón y ceniza"** (modo oscuro por defecto, porque realza la foto de comida y el brillo de la brasa). Evitar el cliché negro + dorado.
  - Oscuro: `bg #12100E` (carbón), `surface #1C1916`, `text #F2EBE1` (ceniza), `muted #A89F94`, `accent #E8622C` (brasa, en lugar del #ff7a3d del borrador, que es demasiado neón), `accent-2 #F0A64A` (ámbar), `olive #7A8450` (solo para el Menú Verde).
  - Claro: `bg #F6F1E9` (papel de comanda), `text #1E1A16`, `accent #B4441A`.
  - Hay que comprobar el contraste AA del texto acento sobre los fondos con un test automático.
- **Tipografía:** Fraunces variable para titulares (ejes SOFT/WONK, cursiva expresiva en una o dos palabras por titular), Manrope para el texto y **una monoespaciada** (p. ej. JetBrains Mono, solo un peso) para el ticket, las horas y los precios. **Autoalojadas** en woff2 con el subset latin + latin-ext (por la ç y la l·l del catalán), con un máximo de unos 120 KB en total. Fuera el enlace a Google Fonts del borrador, por RGPD (ver §8).
- **Imagen:** luz cálida y lateral, manos, fuego, mesa real de cliente y nada de banco de imágenes. Los **placeholders tienen que ser parte del diseño**: una etiqueta de cinta de carrocero, como en la mise en place, con el tipo y la indicación (p. ej. "FOTO · Menú Brasa, plano cenital, luz de vela, 4:3"). Así se ven intencionados y le dicen al cliente qué foto hacer.
- **Microinteracciones (todas útiles y todas desactivables con `prefers-reduced-motion`):**
  1. **Ticket que se imprime**: crece línea a línea al elegir opciones, el total sube con un contador y aparece la etiqueta "Enviar comanda".
  2. **Reloj de la velada** fijo (sticky) mientras se recorren los pasos, sin secuestrar el scroll.
  3. **Filtro de dieta** (sin gluten, vegetariano, sin lactosa…): ilumina los menús compatibles y apaga el resto. Resuelve una duda que frena la compra.
  4. **Brillo de brasa** en el hero: un degradado radial animado en CSS que sigue suavemente al cursor en escritorio, sin canvas ni partículas pesadas.
  5. Chips de fecha rápida ("este viernes", "sábado", "otra fecha") que rellenan la comanda.

## 3. Estructura de la one-page (orden y objetivo de cada sección)
| # | Sección | Objetivo |
|---|---|---|
| 1 | **Hero** | Promesa, precio "desde" y 2 CTA. Vídeo en bucle sin sonido, con un póster que actúa como LCP |
| 2 | **Barra de prueba** (sustituye al marquee) | Confianza inmediata: "4,9 en Google · 850+ veladas · Respuesta en <2 h". Sin cifras reales, se oculta |
| 3 | **Ocasiones** (renombra "services") | Que el visitante se reconozca: cena íntima, celebración, empresa, clase de cocina, villa/estancia. Cada tarjeta abre WhatsApp con su propio mensaje |
| 4 | **Menús** | Elegir menú: precio por persona, mínimo de comensales, alérgenos/adaptaciones y CTA "Quiero este menú" |
| 5 | **La velada** (journey) | Quitar el miedo ("¿y mi cocina?") con un timeline por horas que acaba en "cocina impecable" |
| 6 | **La comanda** (configurador) | Convertir: estimación en vivo y envío por WhatsApp |
| 7 | **La chef** (about) | Ponerle cara al producto: retrato, trayectoria y 3 cifras |
| 8 | **Reseñas** + vídeo-reseña 9:16 | Prueba social con fuente visible y enlace a Google |
| 9 | **Galería** | Deseo: platos, mesas, fuego |
| 10 | **Zona de servicio** | SEO local + respuesta a "¿venís a…?": lista de barrios y municipios con suplemento |
| 11 | **FAQ** | Responder objeciones (cocina necesaria, señal, cancelación, niños, alergias) |
| 12 | **Contacto** | Último CTA, WhatsApp, email y horario de respuesta |

- **CTA persistente:** en móvil, una barra inferior fija con [WhatsApp] [Calcular]. En escritorio, un botón flotante de WhatsApp que se oculta cuando la comanda está a la vista, para no duplicar el CTA.
- Va al principio porque el comprador de un chef privado decide por **ocasión + precio + confianza**. La biografía llega cuando ya hay interés.

## 4. Estrategia de CTA y WhatsApp
- **CTA principal:** "Reservar fecha por WhatsApp". **Secundario:** "Calcular mi velada" (lleva a la comanda). Nunca "Enviar" ni "Contactar" a secas.
- **Mensaje prellenado** (plantilla i18n configurable, con `encodeURIComponent`):
  > Hola Lucía 👋 Me gustaría el **Menú Brasa** para **6 personas** el **sáb 14/03** en **Gràcia**. Extras: maridaje. Estimación web: **702 € (117 €/pers.)**. Alergias: —. Ref: W-BRASA-6
  - El **código Ref** sirve para medir qué menú o sección convierte, ya que WhatsApp no pasa UTM.
- **Microcopy bajo los CTA:** "Respondo en menos de 2 h · Sin compromiso · Señal solo al confirmar".
- **Estimador:** muestra el total y el precio por persona, **IVA incluido** (es obligatorio con consumidores), con la leyenda "estimación orientativa; el presupuesto final llega por WhatsApp". Si se superan los 16 comensales, muestra "Evento a medida, hablamos" en lugar de un precio.
- **Medición** sin cookies (Umami/Plausible autoalojado, o nada al principio): eventos `wa_click{origen}`, `comanda_completa`, `menu_select`. KPI: tasa de clics a WhatsApp por visita.

## 5. Prueba social
- **Orden de fuerza:** vídeo-reseña de un cliente real (9:16, con subtítulos quemados, 20–30 s) > reseñas de Google con nombre, fecha y ocasión > cifras.
- Cada reseña lleva **fuente + fecha + ocasión** ("Aniversario, 8 pers., Google, oct. 2026") y un enlace al perfil de Google Business, además de un botón "Dejar reseña" para clientes anteriores.
- **Cifras:** calcular los años a partir de `foundedYear` (no fijar 12 en el código). Cambiar "90% local" por "90 % producto de proximidad", más claro. Si las cifras no son reales, la sección se oculta (flag `verified`).
- Logos de empresas o prensa solo si existen y hay permiso.

## 6. Copy de ejemplo (es)
- **Hero H1:** "Esta noche, el mejor restaurante de Barcelona es tu casa."
  - Alternativa de marca: "Fuego, mercado y sobremesa. *En tu mesa.*"
- **Subtítulo:** "Lucía Ferrer cocina para ti y los tuyos: menú de mercado, servicio en mesa y tu cocina impecable al irse. Desde 65 € por persona."
- **Ocasiones:** "¿Qué celebramos?" · "Una cena para dos que no se olvide" · "Tu equipo, sin reservar restaurante" · "Aprende el plato, cómelo después".
- **Menús (intro):** "Cuatro cartas, cero rigidez. Todos se adaptan a alergias y dietas: dímelo y lo cocino."
- **La velada:** "18:30 Llego con el mercado de la mañana · 20:00 Primer bocado · 22:30 Sobremesa sin prisa · 23:15 Tu cocina, como si nadie hubiera estado."
- **Comanda:** "Escribe tu comanda" → botón "Enviar comanda por WhatsApp" → nota "Sin pago ahora. Te confirmo disponibilidad y menú final."
- **Reseñas:** "Lo que se dice en la sobremesa."
- **Cierre:** "Las fechas de los sábados vuelan. Pregunta por la tuya." (solo si es verdad; si no, "¿Hablamos de tu fecha?").
- **ca:** no traducir literalmente; usar copy local ("xef a domicili", "sobretaula"). **en:** dirigido a turistas, expats y villas ("Private chef in Barcelona for your villa, apartment or celebration").

## 7. Menús y precios: revisión del borrador
- Los precios son coherentes con el mercado (media en BCN de unos 81 €). Propongo estos cambios:
  1. **Conflicto con el mínimo:** 2 personas × Mercado 65 € = 130 €, pero `minimumSpend` es 260 €. La comanda tiene que mostrar "Mínimo por servicio: 260 €" y redirigir a parejas al **Menú Autor** (2 × 120 = 240 €). Propongo un mínimo de **240 €**, o crear un "Menú para dos" a 125 €/pers.
  2. Añadir un **ancla premium**, "Mesa del chef / Degustación" a 160–180 €/pers. (mín. 4). Hace que Autor parezca razonable y capta tickets altos.
  3. **Brasa:** indicar el requisito ("terraza, jardín o barbacoa; si no, cocino a la plancha") para evitar decepciones.
  4. **Desplazamiento por zonas** en lugar de `travelFee: 0`: BCN 0 €, área metropolitana +30 €, Sitges/Maresme/Penedès +60 €, Costa Brava a consultar.
  5. `maxGuests: 40` no es creíble para una chef sola. Propongo que el estimador llegue hasta 16 y que, a partir de ahí, ofrezca evento a medida. Camarero obligatorio a partir de 10 comensales (140 € por cada 10).
  6. Añadir **niños (<12) al 50 %** y, en la FAQ, **señal del 30 %** + política de cancelación.
  7. Cada menú lleva campos `courses` (n.º de pases), `allergensAdaptable` y `dietTags` para el filtro de dieta.

## 8. SEO local
- **Palabras clave:** es "chef privado Barcelona", "chef a domicilio Barcelona", "cena privada en casa"; ca "xef a domicili Barcelona"; en "private chef Barcelona". Más una línea de cola larga por ocasión y zona dentro del texto.
- **Metadatos (es):** `title` "Chef privado a domicilio en Barcelona · Lumbre | Lucía Ferrer" (≤60 caracteres), `description` "Cena de restaurante en tu casa: menús de mercado y brasa desde 65 €/pers., servicio y limpieza incluidos. Reserva por WhatsApp." OG 1200×630 por idioma, `hreflang` es/ca/en + `x-default`, URL canónica por idioma y `lang` correcto.
- **schema.org (JSON-LD generado desde la config):**
  - `LocalBusiness` con `founder` → `Person` (jobTitle "Chef privada"), `areaServed` (lista de municipios), `priceRange`, `telephone`, `sameAs` (redes sociales y perfil de Google Business) y `makesOffer` → `Offer` por menú con `UnitPriceSpecification` (precio por persona, EUR).
  - `FAQPage`: Google ya no muestra el rich result salvo en webs oficiales/salud, pero el marcado no perjudica y ayuda a los buscadores con IA.
  - **No** usar `Restaurant`/`servesCuisine`/`hasMenu`, porque no es un restaurante.
- **Dirección:** si es el domicilio de la chef, **no publicar la calle**. Se configura en Google Business como negocio de área de servicio y en el schema solo van `addressLocality`/`postalCode`. Mismos datos de nombre, dirección y teléfono en la web, el perfil de Google y las redes.
- **Rendimiento como SEO:** LCP < 2 s en 4G con el póster del vídeo en AVIF/WebP, el vídeo cargado en diferido y sin autoplay si `Save-Data` está activo. Las imágenes con `srcset` y medidas fijas (CLS ≈ 0).

## 9. Qué NO hacer (riesgos)
- **No publicar reseñas ni cifras inventadas** fuera de los placeholders marcados "RESEÑA". Las reseñas falsas son una práctica desleal (Directiva Ómnibus, transpuesta en el RDL 24/2021), y además hay que **informar de cómo se verifican** las reseñas (p. ej. "Reseñas procedentes de Google").
- **No usar `AggregateRating`/`Review` en el schema** propio. Google no muestra estrellas autopromocionales de LocalBusiness desde 2019 y con datos falsos es arriesgado. `includeRatingSchema: false` se mantiene y el build debe fallar si se activa con datos de demo.
- **RGPD:** nada de Google Fonts por CDN (sentencia LG München, 2022), nada de iframe de Google Maps (se usa un mapa SVG propio de zonas + enlace "Abrir en Maps") y nada de YouTube embebido (vídeo propio, o un iframe de youtube-nocookie que solo se carga tras un clic). Así **no hace falta banner de cookies**. La política de privacidad debe mencionar que WhatsApp pertenece a Meta.
- **Legal:** aviso legal LSSI (titular, NIF, contacto), precios con IVA incluido e información de los **14 alérgenos** disponible (Reglamento UE 1169/2011). Esto último además es argumento de venta.
- No usar: scroll-jacking, carrusel en el hero, pop-ups, chatbot, audio automático, urgencia falsa ("quedan 2 fechas"), "precio a consultar", fotos de banco ni formularios de más de 5 campos.

## 10. Requisitos para los demás roles
- Toda la copy, las plantillas de WhatsApp y los textos de los placeholders deben estar en el i18n JSON, sin texto fijo en el código.
- Necesito flags `verified` para estadísticas y reseñas, `showStreet` en la dirección y `zones[]` con suplemento en el pricing.
- Tests: contraste AA de los tokens, longitud del title/description, schema válido sin rating, URL de WhatsApp bien codificada y estimador que respeta el mínimo.
