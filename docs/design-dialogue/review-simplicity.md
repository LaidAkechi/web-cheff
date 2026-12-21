# Revisión de simplicidad (arquitecto) — v1

Fecha: 2026-12-21 · Estado de partida: `npm run verify` verde (190 tests) · **No se ha tocado código.**
Petición del cliente: el código lo más simple posible, sin sobreingeniería, sin perder lo que pide el contrato ni los tests que aportan valor.

## 1. Medición

| Zona | Líneas | Comentario |
|---|---:|---|
| `src/**/*.js` | 3235 | core 1771 · layout 301 · lib 257 · sections 636 · client 309 |
| `src/**/*.css` | 1453 | diseño; solo sobran las clases de la lista cerrada que no usa Lumbre (`r-3-2`, `f-bottom`…), y eso es intencionado |
| `scripts/*` | 606 | 545 JS + 61 `run.ps1` |
| **Base del objetivo** (JS + ps1 de `src/` + `scripts/`) | **3841** | el 20 % serían 768 líneas |
| `tests/` | 1328 + 266 del fixture | no cuenta para el objetivo, pero se revisa |

Los ficheros que más crecieron: `seo.js` 415, `build.js` 301, `validate.js` 256, `configurator` (sección 146 + cliente 139).

## 2. Qué tipo de complejidad sobra (patrones)

1. **Una regla en tres sitios.** Las mismas validaciones de medios, extras, zonas, `defaultMenu`, `faq.items` y menús están en `core/validate.js`, en el `validate()` de 5 secciones y en `media.js#validateMedia`, y algunas otra vez en `tests/unit/i18n.test.js`.
2. **Andamiaje de la fase A.** Hay código que solo servía mientras el otro rol no había escrito su parte: `fallbackRenderMedia`, el `formatMoney` de respaldo, `importIf`, `LUMBRE_SKIP`, los `try/catch` de «motor aún no disponible» y un test que es `assert.ok(true)`.
3. **Lecturas tolerantes del propio contrato.** `seo.js` prueba hasta 8 rutas candidatas para encontrar un texto (`zoneName`, `extraName`, `chefBio`, `facts` con 5 formas de objeto), cuando el contenido tiene una forma fija. En layout pasa lo mismo con los `ctx.url ? … : './'`.
4. **Opciones sin consumidor.** El flag `--engine`, `verboseWarnings`, `validationWarnings`, `banner`/`footer` del bundler, `seo.llmsTxt`, `PRICING_STATUS`, `export const id`, `variant`, `ctx.assets.fonts` y `opts.ratio|focal|span|alt` de `renderMedia`.
5. **Dos mecanismos para lo mismo.** `file://` se resuelve dos veces (`--target file` y el parche de `boot.js`). `interpolate`/`getPath` existen en `core/i18n.js` y en `lib/i18n.js`. Los textos de FOTO/VÍDEO y del 404 están en el código y también en `content`.
6. **Herramientas que nadie ejecuta.** `e2e.js` (Playwright no está instalado ni corre en CI), `run.ps1` (`npm run` ya funciona en PowerShell) y `placeholders.js` (`validate` ya lista los medios sin `src`).
7. **Congelación en profundidad de todo el ctx** (no hay ningún `Proxy`). Se hace `structuredClone` + `deepFreeze` de `site`, del contenido, de `props`, `alternates`, `assets` y `pageInfo`, y además `Object.freeze(ctx)` en 3 variantes de ctx por página. Para proteger de verdad basta con congelar `site` y `content` una vez.

## 3. Recortar ya (priorizado)

Los ADR citan cada fila como «R<n>» (R1 = fila 1a/1b, …). El riesgo es B (bajo), M (medio) o A (alto). Cada recorte va en su propio commit, con `npm run verify` en verde. Un ahorro negativo significa líneas que se quitan.

| # | Rol | Fichero:línea / función | Qué hacer | Ahorro | Riesgo |
|---|---|---|---|---:|---|
| 1a | FULLSTACK | `sections/hero/index.js:3,48-54` · `configurator:139-146` · `faq:28-36` · `menus:61-68` · `gallery:26-30` · `core/media.js:8,22-32` (`validateMedia`, `MEDIA_TYPES`) | Borrar los `validate()` de las secciones y `validateMedia`. Todas esas reglas ya están en `core/validate.js` | −56 | B |
| 1b | DEVOPS | `core/validate.js:5-8` · `:207` · `:235-245` | Importar `RATIOS/FOCALS/SPANS` de `media.js` (una sola definición). Convertir en error el aviso de `menus.items.<id>.name`. Quitar la llamada al hook `validate()` por sección. Añadir los casos negativos que faltan en `config.test` (`faq.items` sin `a`, menú sin texto) | −14 | B |
| 2 | DEVOPS | `core/seo.js:11-65` (`zoneName`, `menuDesc`, `roleOf`, `extraName`, `chefBio`, `facts`) · `core/i18n.js:110-117` (`pick`) · `seo.js:336-338` (`fill`) · `i18n.js:122,124` (quitar etiquetas HTML y `&nbsp;`) | Leer las rutas fijas del contenido: `zones.<id>.name`, `extras.<id>.name`, `menus.items.<id>.{name,tagline,dishes}`, `about.{jobTitle,body[],facts[]}` (strings). Cambiar `fill` por `interpolate`. El contenido no lleva HTML (README) | −41 | B |
| 3 | DEVOPS | `core/load.js:59-69,86-89` · `scripts/validate.js:13-18` · `tests/fixtures/mini-site/engine/lib/format.js` | Quitar el andamiaje de la fase A. `build.js` importa `renderMedia` de `./media.js` y `formatMoney` de `../lib/format.js`, y `loadEngine` solo carga `sections/index.js` y `layout/page.js` | −22 | B |
| 4 | DEVOPS | `scripts/placeholders.js` (33) · `scripts/run.ps1` (61) · `package.json` | Borrar los dos. Los medios sin `src` ya los listan `validate` (`validate.js:163-164`) y `build` (`placeholders`), y `--strict` falla. Para la versión de Node basta 1 línea en `_cli.js`. Actualizar README §Comandos y checklist, y DECISIONS §7 | −93 | B |
| 5 | DEVOPS | `scripts/dev.js` (62) | Reescribirlo con `node --watch-path=src --watch-path=sites --watch-path=deploy scripts/dev.js`: `build()` en proceso más `createStaticServer`, y Node reinicia el proceso al detectar cambios (probado con Node 22.24 en Linux). Desaparecen `spawnSync`, el debounce, el set de razones y el truco de `removeAllListeners('request')` | −47 | B-M (comprobar en Windows) |
| 6 | FULLSTACK | las 12 `sections/*/index.js` | Quitar `export const id` (el build usa la clave del registro) y `export const modules = []` (el build ya hace `mod.modules \|\| []`) | −21 | B |
| 7 | FULLSTACK | `layout/util.js:7-16` (`activeIds` → `ctx.page.sections`), `:62-65` (`plain`, que no se usa), `:3,84` (re-export de `interpolate`) · `layout/page.js:9-17` (rama de `ctx.assets.fonts` que nunca llega y `DISPLAY_FONT`) · `layout/fab.js` (pasarlo a `page.js`, un solo uso) · `layout/header.js:13-25` (`localeLinks` → `ctx.alternates`) · `sections/gallery:8-12` (`galleryKeys` → `ctx.section.props.items`) | Quitar código muerto y defensas contra el propio contrato | −32 | B |
| 8 | DEVOPS | `core/i18n.js:6-21` | `getPath` e `interpolate` pasan a ser `lookup`/`interpolate` de `lib/i18n.js` (semántica idéntica). En `makeT` sobra el tipo `'fallback'` de `onMissing` | −16 | B |
| 9 | DEVOPS | `core/build.js:132,149,162,175-176,182-189,200,229-236` · `core/i18n.js:37-39` (`clone`) | Un solo `ctx` por página, y `{...ctx, section}` para cada sección. `deepFreeze` solo de `site` (una vez) y de cada `content`, sin `structuredClone` ni `Object.freeze(ctx)`. `ctx.media = (k,o) => renderMedia(ctx,k,o)` sin el envoltorio Raw. `renderHead(ctx)` calcula canonical y alternates desde `ctx.page` en lugar del objeto `meta` | −29 | B-M |
| 10 | DEVOPS | `core/build.js:26-30,146` (`NOT_FOUND`, que ya está en `content.notFound`; `validate` lo hace obligatorio) · `:41-44,88` (las landings solo usan ids de `site.sections`) · `:89,98-104,108-109` (existencias que ya comprueban `validate` y `bundle`) · `:112,123` (avisos duplicados) · `:80,298` (`verboseWarnings`, `validationWarnings`) · `:257` (`seo.llmsTxt`: siempre se genera) · `:276-277` (demo/verified ya fallan en `validate` con strict) · flag `--engine` en `_cli.js:13`, `build.js`, `dev.js:18` y `validate.js` (se queda la clave `engine` de `site.json`) | Quitar comprobaciones redundantes y flags que no se usan | −27 | B |
| 11 | DEVOPS | `core/paths.js:14-17,39-42` (`depth` en línea, `pageFile` sin uso) · `core/csp.js:21-31` (`cspDirectives` en línea) · `core/css.js:6-7,16-17` (los tokens ya los valida `validate.js:76-89`), `:28-31` (`listCss` en línea), `:56-61` (`undefinedVars` → `tests/_helpers.js`) · `core/assets.js:7-9` (`hash8` = `sha256().slice`) · `core/bundle.js:74` (`banner/footer`), `:25` (usar `readText`) · `core/validate.js:143,196-200,223-227` (`depositPct` sin lector; `content` nunca falta porque `loadSite` rellena; título igual al del idioma por defecto, que ya avisa `loadSite`) · `scripts/serve.js:11-30` (MIME no usados) | Quitar utilidades muertas o de un solo uso | −45 | B |
| 12 | FULLSTACK | `core/media.js:10-14,34-45` (`FALLBACK`, `uiText`, `dims`), `:16-19` (`ratioClass` tolerante con `16:9`), `opts.ratio/focal/span/alt` | Los textos salen de `ctx.t('ui.ph.*')`. `width`/`height` solo si existen (las fotos los exigen en `validate`; el ratio lo pone la clase). Solo se admiten las opciones que se usan: `priority`, `autoplay`, `decorative` y `class` | −19 | B |
| 13 | FULLSTACK | `client/boot.js:10-21,41` (`bootPatchFileLinks`) | Borrarlo: `--target file` ya resuelve `file://`, también sin JS | −13 | B |
| 14 | FULLSTACK | `lib/format.js:8-17,25-30,38-43` (`try/catch` de `Intl`) · `lib/pricing.js:5` (`PRICING_STATUS`) | `validate` garantiza ISO 4217 y locales válidos | −11 | B |
| 15 | DEVOPS | `scripts/fetch-fonts.js:22,30-46,54-64` | Quitar el respaldo del tarball de npm y el lector `untar`. Las fuentes ya están versionadas con `fonts.lock.json` | −27 | B |
| 16 | DEVOPS | `scripts/e2e.js` (68) | Borrarlo: Playwright no es dependencia, nunca se ha ejecutado y no está en CI. Si se adopta, se reintroduce con un ADR nuevo | −68 | M |
| 17 | DEVOPS | `core/seo.js:324-415` → `core/llms.js` | Separar `llms.txt` para que `seo.js` quede por debajo de 300 líneas (ADR-0010). No ahorra líneas | 0 | B |
| 18 | FULLSTACK | `04-base.css:40,46` · `08-chrome.css:30` · `hero/style.css:53` · `about/style.css:28` | Quitar `font-variation-settings` `SOFT`/`WONK`/`opsz`: no hacen nada porque las fuentes solo traen el eje `wght` (impl-notes-devops) | −5 CSS | B |

**Total «recortar ya»: −581 líneas JS/ps1 (FULLSTACK −152, DEVOPS −429), un 15,1 % de 3841.** Además, −5 de CSS.
Tamaños estimados después: `build.js` unas 245 · `seo.js` unas 275 + `llms.js` unas 95 · `validate.js` unas 232 · `load.js` unas 45 · `media.js` unas 55 · `dev.js` unas 15.

### Tests que comprueban lo mismo dos veces (recortar con su recorte)
| Rol | Test | Por qué sobra | Ahorro |
|---|---|---|---:|
| FULLSTACK | `unit/i18n.test.js:19-47` (3 tests) | Longitudes de meta, faq, menús/extras/zonas y la calle ya los cubren `validate.js`, `html.test` («sin ⟦», «la calle no aparece») y `config.test`. Las plantillas `client.whatsapp.*` y `media.<key>` pasan a `validate.js` (+2) | −28 |
| FULLSTACK | `unit/media.test.js:64-70` | Va con el recorte 1a. Los casos negativos ya están en `config.test:157-160` | −7 |
| DEVOPS | `config.test.js:113-119,124-130,132,205-208` · `i18n.test.js:231-234` · `_helpers.js:13-17` y los `{ skip }` · `bundle.test.js:269` | Saltos condicionados a la fase, un test vacío y el hook de validate | −30 |
| DEVOPS | `build.test.js:105` (title de la landing distinto del de la home) y `:112-115` (existen ficheros) | Ya lo comprueban `validate.js:220`, `html.test:147` y los tests que leen esos ficheros | −5 |
| DEVOPS | `html.test.js:145-146` (longitudes) | Las valida `validate.js#checkMeta`. Se mantiene la unicidad | −2 |

Unos −72 líneas de test y unos 10 tests menos. Ningún comportamiento queda sin cubrir.

## 4. Propuestos (tocan el contrato: decide el moderador o el cliente)
| # | Rol | Qué | Ahorro | Nota |
|---|---|---|---:|---|
| P-A | DEVOPS | Pasar la analítica (`plausible`/`umami`) a v2: `csp.js#analyticsInfo` y la fusión en la CSP, `renderBodyEnd`, `validate`, `serve#rulesFor` y presets de `headers.json` | −37 | La medición sin cookies ya la da el `Ref` de WhatsApp. Lumbre usa `provider:none` |
| P-B | FULLSTACK + DEVOPS | `variant` en `site.json` y en `ctx.section`: ninguna sección lo lee | −1 | Se reintroduce cuando exista una segunda variante |
| P-C | FULLSTACK | Una sola clave para la URL de las reseñas: `reviews.writeUrl` (DECISIONS §5). Se quita `seo.reviewWriteUrl` | −2 | |
| P-D | FULLSTACK | `pricing.depositPct` y `freeCancellationDays` en `site.json` no tienen lector (la FAQ es texto) | 0 | Evita que alguien crea que cambiarlos cambia la web |

Con P-A el ahorro llega a unas −618 líneas (16,1 %).

**Por qué no forzar el 20 %:** lo que queda es funcionalidad del contrato (SEO/GEO, JSON-LD, llms.txt, landings, la comanda con y sin JS, los 3 idiomas, CSP y 404) y diseño (CSS). Para llegar al 20 % habría que quitar funcionalidades o compactar líneas solo para que cuenten menos, y ninguna de las dos cosas simplifica de verdad.

## 5. Dejar (y por qué)
- `core/html.js` (escape por defecto, 59 líneas): es la base de la seguridad (ADR-0005).
- Las comprobaciones de forma de `bundle.js` (7 prohibiciones, nombres únicos, ciclos): cada una tiene su test y evita bundles rotos en `file://`.
- `validate.js` como esquema único de `site.json` y del contenido: es la robustez que pidió el cliente. Lo que sobra es duplicarlo, no tenerlo.
- `deepFreeze` de `site` y `content`: son 7 líneas y evitan que una sección corrompa las páginas siguientes.
- El fixture `mini-site` con su propio motor: son 266 líneas de test y demuestran que `core` no depende de Lumbre. Además los tests del pipeline no se rompen cuando cambia la copy.
- `serve.js` con 301/403/405/404: está probado y es lo que permite comprobar la CSP real en local.
- `--target file` y las rutas absolutas del 404: los exige el contrato y es el único mecanismo para `file://`.
- `new-site` y `new-locale`: son pequeños y cubren la escalabilidad del contrato.
- El build doble del test de determinismo: es la única prueba de reproducibilidad.
- El CSS: es lenguaje de diseño, sin clases muertas salvo las de la lista cerrada (ADR-0007).

## 6. Orden de aplicación
1. DEVOPS: 3 → 8 → 1b → 2 → 9 → 10 → 11 → 17 → 4 → 5 → 15 → 16 y sus tests. FULLSTACK: 1a → 6 → 7 → 12 → 13 → 14 → 18 y sus tests. Se puede hacer en paralelo: 1a/1b se coordinan en un mismo PR o con 1b primero.
2. Actualizar DECISIONS §3 (contrato de sección, `renderMedia`, cliente en `file://`) y §7 (comandos), y el README.
3. Pasar los ADR marcados «Propuesto» a «Aceptado» cuando su recorte esté fusionado.
