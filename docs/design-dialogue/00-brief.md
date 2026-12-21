# Brief — Web para chef privado a domicilio

## Petición del cliente (Raul)
- Web para un **chef privado a domicilio**. Muy creativa, que destaque, llame la atención y sea novedosa.
- **Todo modular, reutilizable** (idealmente una plantilla que sirva para otro chef/negocio cambiando solo configuración), robusta, siguiendo best practices.
- **Responsive** para todo tipo de pantallas (móvil pequeño → 4K).
- **Multi-idioma**, por defecto **castellano** (propuesta: es, ca, en; fácil añadir más).
- Donde vayan imágenes/vídeos/reseñas: dejar **placeholders visibles** que indiquen "VÍDEO", "FOTO" o "RESEÑA" (y qué debería ir). Datos inventados pero **fácilmente configurables**.
- **Icono de WhatsApp**, **dirección**, **menús** con opciones de menú / lo que se ofrece.
- Todo guardado en `D:\web`. **Tests** necesarios y todo como **scripts reutilizables** (tests, validaciones, build…) para poder repetirlos sin gastar tokens.
- Entorno del usuario: Windows 11 (PowerShell). Node 22 disponible en el sandbox Linux de pruebas. Preferir cero dependencias en runtime.

## Investigación de referencias (resumen)
- Plataformas: Take a Chef (flujo: el cliente describe el evento → recibe propuestas de menú personalizado con presupuesto → reserva; el precio incluye diseño de menú, desplazamiento, ingredientes, preparación, servicio en mesa y limpieza; extras como bebidas, camareros o vajilla se cobran aparte). En Barcelona el menú medio ronda **~81 €/persona**. Airbnb Services: perfiles de chef con menús de ~100 € a omakase >300 € mínimo.
- Webs de chefs/catering (roundups Colorlib, Wix "Private Chef Elegant", Natural Chef Mallorca): estructura típica = servicios, menús de ejemplo, galería, testimonios, contacto. Para un chef privado con pocos menús, una **one‑page** es suficiente.
- Debilidades habituales: webs plantilla genéricas, precios opacos, CTA débiles, formularios largos, nada de WhatsApp, poca prueba social, mal rendimiento por fotos pesadas.
- Oportunidades: transparencia de precio (estimador en vivo), reserva directa por WhatsApp con mensaje prellenado, storytelling de "la velada" (del mercado a la sobremesa, cocina impecable al irse), alergias/dietas como argumento de confianza, contenido local (mercados, zonas).

## Borrador inicial existente
- `D:\web\src\config\site.json` — borrador de configuración (marca inventada "Lumbre", chef "Lucía Ferrer", Barcelona, menús mercado/brasa/autor/verde, precios, extras, orden de secciones, media placeholders). Es un **borrador**: se puede cuestionar y cambiar.
- Idea preliminar de arquitectura: generador estático en Node sin dependencias (plantillas = funciones puras que devuelven HTML), contenido por idioma en JSON, una página por idioma (`/`, `/ca/`, `/en/`) con hreflang, JS cliente pequeño en módulos `data-module`, CSS con design tokens. También abierta a debate.

## Reglas del debate
- Ronda 1: cada rol escribe su propuesta en `docs/design-dialogue/round1-<rol>.md` (máx. ~120 líneas, concreto, sin relleno).
- Ronda 2: cada rol lee las otras propuestas y escribe `round2-<rol>.md`: acuerdos, desacuerdos (con razón), concesiones y postura final.
- El moderador consolida en `docs/DECISIONS.md` (contrato vinculante para la implementación).
