# 0011. Páginas legales como datos y web sin cookies (sin banner)

- Estado: Aceptado
- Fecha: 2026-12-21 · Responsable: DEVOPS

## Contexto
La LSSI-CE exige identificar al titular (nombre, NIF, dirección, email) y el RGPD/LOPDGDD, informar del tratamiento
de datos. El cliente no quiere banner de cookies. La web no fija cookies: el tema va en `localStorage` (técnico,
lo pide el usuario), no hay analítica con cookies y las fuentes son propias.

## Decisión
- `site.legalEntity` (obligatorio: `name`, `taxId`, `address`, `email`) y `site.pages[]` con `type:"legal"`.
- Cada página sale en `/{prefijo}{slug}/` por idioma con el mismo mecanismo que las landings (un espacio de slugs,
  `ctx.url({ page })` para ambos), la sección `legal`, `ctx.page = {type:'legal', slug, key}` y el texto en
  `content.legalPages.<key>`. Llevan `noindex, follow`, están en el sitemap, no en `llms.txt` ni en la lista de
  landings, y su JSON-LD no repite `Service`.
- `legalEntity.address` solo se publica en aviso legal y privacidad (test); `contact.address.street` sigue oculta.
- `validate --strict` falla con datos de ejemplo (`EJEMPLO`, NIF `00000000T`).
- `COOKIE_PROVIDERS` (en `validate.js`, hoy vacía) lista proveedores de analítica con cookies; elegir uno es error
  hasta que exista un banner de consentimiento (v2).

## Consecuencias
+ Cumplimiento sin banner, sin JS extra y sin dependencias; una página legal nueva es solo datos.
− Añadir analítica con cookies obliga a implementar antes el banner. El texto legal es responsabilidad del cliente.

## Alternativas descartadas
- Banner «por si acaso»: pide consentimiento para algo que no ocurre y empeora la UX y el CWV.
- Un tipo de página genérico (blog, CMS): no hace falta hoy (ADR-0010).
