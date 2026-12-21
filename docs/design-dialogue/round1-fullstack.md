# Ronda 1 — Fullstack web (UI/UX, implementación, accesibilidad)

## 1. Stack: vanilla, cero dependencias en runtime
- **Generador estático Node 22 propio** (`scripts/build.mjs`): plantillas = funciones puras `(data, t) => string` con un helper `html\`\`` que escapa por defecto (`raw()` explícito para lo confiable). Salida `dist/` con `/`, `/ca/`, `/en/`.
- **Sin framework** (ni React/Astro/Eleventy): one‑page con ~12 secciones y 4 menús no justifica bundler ni hidratación; JS total objetivo **< 12 KB gzip**, CSS **< 20 KB gzip**. Cero `npm install` = build reproducible en Windows y Linux, nada que auditar.
- **ES modules nativos** en cliente (`<script type="module">`), sin transpilar: baseline 2023 (Chrome/Edge/Safari 16.4+/Firefox). Navegadores viejos reciben el HTML completo y funcional (mejora progresiva).
- Tests con `node --test` (nativo) + validadores propios (HTML, enlaces, i18n, contraste) en `scripts/`.

## 2. Sistema CSS
- **Capas**: `@layer reset, tokens, base, layout, components, sections, utilities;` → sin guerras de especificidad; un chef nuevo sobreescribe en `tokens` vía `site.json`.
- **Tokens** en `:root` (los de `theme.tokens` del JSON se inyectan en un `<style>` inline en build):
  - Color semántico: `--c-bg, --c-surface, --c-text, --c-muted, --c-accent, --c-accent-2, --c-line, --c-focus`. Nunca colores crudos en componentes.
  - Espaciado `--s-1…--s-8` con `clamp()`; radios `--r-s/m/l/pill`; sombras `--shadow-1/2`; `--ease-out`, `--dur-1/2/3`.
- **Tema claro/oscuro**: por defecto `dark` (según JSON); `light-dark()` + `color-scheme` con fallback a `[data-theme]`. Toggle guarda en `localStorage`; script inline mínimo en `<head>` para evitar FOUC. Respeta `prefers-color-scheme` si no hay preferencia guardada.
- **Tipografía fluida** (escala ~1.25→1.333): `--fs-0: clamp(1rem, .95rem + .25vw, 1.125rem)` … `--fs-7: clamp(2.75rem, 1.5rem + 6vw, 7.5rem)` para el hero. Fraunces (display, eje `opsz` y `SOFT`), Manrope (texto). `text-wrap: balance` en títulos, `pretty` en párrafos. Máx. `65ch`.
- **Layout mobile‑first**: contenedor `--container: min(100% - 2*var(--gutter), 80rem)`; para 4K, `--container-wide: 120rem` y `html{font-size}` que escala ligeramente por encima de 1920px. Breakpoints solo de página: **40em, 64em, 96em, 160em**.
- **Container queries** para componentes (tarjeta de menú, reseña, configurador, bento): `container-type: inline-size` → el mismo componente funciona en columna lateral o a ancho completo. Esto es clave para la plantilla reutilizable.
- `:has()` para estados (p. ej. extra marcado resalta su tarjeta) sin JS; `scroll-margin-top` para anclas bajo header fijo; `@view-transition` solo como progresivo.

## 3. Secciones, UI e interacción novedosa
| Sección | UI | Interacción |
|---|---|---|
| Header | Logo, nav anclada, selector idioma (`<a hreflang>`), toggle tema, CTA "Reservar" | Se compacta al hacer scroll (IntersectionObserver sobre centinela); nav móvil = `<dialog>` modal (foco atrapado gratis, Esc cierra). Scrollspy con `aria-current`. |
| Hero | Vídeo de fondo (placeholder VÍDEO) + titular gigante | **Palabra rotatoria** ("cena / celebración / aniversario…") con `aria-live="off"` y texto completo en `sr-only`; **sello SVG giratorio** ("chef privado · Barcelona · desde 2014") con `<textPath>`, enlaza al configurador. Vídeo `autoplay muted playsinline`, pausa con botón visible (WCAG 2.2.2). |
| Marquee | Cinta de mercados/productos | CSS puro (`@keyframes` translate, contenido duplicado con `aria-hidden`), pausa en hover/foco y con reduced‑motion. |
| About | Retrato 4/5 + detalle + stats | **Contadores** que animan al entrar en viewport (valor real ya en HTML). |
| Services | Qué incluye / qué no (transparencia) | Lista con iconos SVG inline (`<symbol>` + `<use>`). |
| Menús | 4 menús en **tabs accesibles** | Patrón ARIA APG (`tablist/tab/tabpanel`, flechas/Home/End, activación automática); sin JS = todos los paneles visibles en vertical. Hash `#menu-brasa` abre la pestaña. Botón "Elegir este menú" preselecciona el configurador. Badges de dieta/alérgenos. |
| La velada (journey) | Timeline 6 pasos: mercado → llegada → cocina → servicio → sobremesa → cocina impecable | **Línea de progreso** ligada al scroll: `animation-timeline: view()` (CSS scroll‑driven) con fallback IO que marca `is-active`. |
| Configurador | Menú (radio cards), comensales (stepper + range), fecha, extras (checkbox cards), alergias (textarea) | **Precio en vivo** (`<output aria-live="polite">`), desglose, aviso de mínimo de comensales/gasto, botón **"Enviar por WhatsApp"** con mensaje prellenado. Sin JS es un `<form>` que hace GET a `wa.me` con texto genérico. |
| Galería | **Bento** con `grid-template-areas` y `span` del JSON | Lightbox con `<dialog>` + flechas; imágenes `loading="lazy"`. |
| Reseñas | Carrusel horizontal + reseña en vídeo 9/16 | **scroll‑snap** nativo, botones prev/next que hacen `scrollBy`, `role="region" aria-roledescription="carrusel"`, cada slide `role="group" aria-label="3 de 8"`. Sin autoplay. Nota 4.9 visible. |
| Zona (area) | Lista de barrios/municipios + mapa | **Mapa click‑to‑load (RGPD)**: placeholder estático + botón "Cargar mapa (Google)" con aviso; solo entonces se inyecta el `<iframe>`. Enlace alternativo a `mapsUrl` siempre. |
| FAQ | `<details name="faq">` (acordeón exclusivo nativo) | Animación de altura con `interpolate-size: allow-keywords` progresiva. Genera `FAQPage` JSON‑LD. |
| Contacto/footer | Dirección (`<address>`), teléfono, email, redes, legales | `tel:`/`mailto:`, botón copiar email. |
| WhatsApp flotante | FAB esquina inferior, con `safe-area-inset` | Aparece tras pasar el hero, se oculta cuando el configurador está en viewport (no duplicar CTA). `aria-label` traducido. |

## 4. Patrón JS
- `main.js` busca `[data-module]` y hace `import()` dinámico **solo** de los módulos presentes (`tabs`, `carousel`, `configurator`, `counter`, `rotator`, `map-consent`, `lightbox`, `header`, `theme`, `fab`). Cada módulo exporta `init(el, ctx)` y devuelve `destroy()`.
- Opciones por `data-*` y datos por `<script type="application/json" id="cfg-pricing">` (precios e i18n de mensajes generados en build) → sin fetch.
- **Mejora progresiva**: todo contenido existe en HTML; JS añade clase `js` en `<html>` y comportamientos. Nada crítico depende de JS.
- **Reduced motion**: `const reduce = matchMedia('(prefers-reduced-motion: reduce)')`; módulos animados consultan `ctx.reduceMotion` y escuchan cambios. En CSS, un bloque global anula animaciones/transiciones y `scroll-behavior`.
- Lógica separada de DOM: `src/js/lib/*.js` puros (importables desde Node para tests), `src/js/modules/*.js` solo cablean DOM.

## 5. Funciones puras y testeables (`src/js/lib/`)
- `calcQuote(pricing, { menu, guests, extras })` → `{ perGuest, menuTotal, extrasLines[], travel, subtotal, minimumApplied, total, warnings[] }`. Reglas: clamp de comensales a `[min, max]` y al `minGuests` del menú, extras `pricePerGuest` vs `flat`, `minimumSpend`, céntimos enteros (sin floats).
- `formatPrice(cents, locale, currency)` con `Intl.NumberFormat`.
- `buildWhatsAppMessage(t, quote, form)` → texto con saltos de línea, fecha formateada por locale, alergias; `buildWhatsAppUrl(number, text)` → `https://wa.me/<n>?text=<encodeURIComponent>` (validar número solo dígitos, límite de longitud).
- `nextTabIndex(current, key, count)`, `slideLabel(i, n, t)`, `parseMenuHash(hash, ids)`.
- Build: `escapeHtml`, `renderSection(id, data, t)`, `resolveT(dict, key, fallbackLocale)` (falla el build si falta una clave en cualquier locale), `srcset(base, widths)`.
- Tests: tabla de casos de precio (mínimos, extras, límites), snapshot del mensaje WhatsApp por idioma, URL codificada con emojis/acentos, tecla→índice.

## 6. Componente placeholder de media
- Un único `media(slot, t)` en build: si `src` vacío → `<figure class="ph" data-kind="video|photo|review" style="aspect-ratio:16/9">` con icono SVG, etiqueta grande **"VÍDEO" / "FOTO" / "RESEÑA"** y descripción traducida de qué debe ir ("Vídeo 10 s: emplatado a cámara lenta, sin audio") + ratio y tamaño recomendado. Patrón rayado diagonal con tokens → visible en ambos temas.
- Si `src` existe → `<picture>` con AVIF/WebP + `srcset/sizes`, `width/height` reales, o `<video>` con `poster`, `preload="none"` (excepto hero: `metadata`).
- `aria-hidden` en el icono; `figcaption` legible por lectores. Validador avisa en build de placeholders restantes (lista "pendiente de contenido").

## 7. Accesibilidad (objetivo WCAG 2.2 AA)
- Skip link, landmarks, un solo `h1`, jerarquía de headings validada en test.
- `:focus-visible` con anillo de 3px `--c-focus` + offset, contraste ≥ 3:1 contra ambos fondos; objetivos táctiles ≥ 44px.
- Contraste: script que calcula ratio de los pares de tokens (texto/fondo, acento/fondo) en claro y oscuro; **el naranja `#ff7a3d` sobre texto blanco no pasa** → botones con texto oscuro sobre acento o acento solo para fondos/bordes.
- Tabs/carrusel/dialog según APG; `aria-live` solo en precio; formularios con `<label>`, `aria-describedby` para errores, `autocomplete`.
- `lang` por página y `lang` en fragmentos de otro idioma; rotador y marquee no anuncian contenido duplicado.

## 8. Rendimiento
- Presupuesto: LCP < 2.0 s en 4G, CLS < 0.05, TBT ≈ 0. Hero LCP = titular de texto (no vídeo); vídeo carga tras `load` y solo si no hay `saveData` ni reduced‑motion.
- Imágenes: `scripts/images` opcional (sin dependencia obligatoria) para generar anchos 480/800/1200/1920/2880; `loading="lazy" decoding="async"` salvo above‑the‑fold (`fetchpriority="high"`).
- **Fuentes autoalojadas** (WOFF2 subset latin‑ext, variables) en lugar de Google Fonts: mejor RGPD (sentencia LG München) y rendimiento; `preload` de Fraunces display, `font-display: swap` y `size-adjust` en fallback para evitar CLS. Propongo cambiar `theme.googleFonts` por `theme.fonts[]` locales.
- CSS crítico inline (< 14 KB) y resto con `media` swap; JS `type=module` diferido; `content-visibility: auto` en secciones bajo el pliegue.

## 9. Cambios propuestos a `site.json`
- `media.*` añadir `alt`/`hintKey` por slot y `kind: "review"` para reseñas; precios en el JSON en euros pero convertidos a céntimos al cargar.
- `pricing.extras.*` añadir `max`/`perGuestMin`; `pricing.leadTimeDays` para el `min` del date input.
- `contact.mapEmbedUrl` solo usado tras consentimiento; `theme.fonts` local; `sections[].variant` para alternar layouts (p. ej. `menus: "tabs"|"grid"`) sin tocar código.
