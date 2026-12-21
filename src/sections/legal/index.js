// Página legal (aviso legal, privacidad, cookies): content.legalPages[key] = { title, intro, blocks:[{ h, p:[…] }] }.
// Variables {owner} {taxId} {address} {email} {brand} {site} {updated} desde site.legalEntity y site.site.
import { html } from '../../core/html.js';
import { lookup } from '../../lib/i18n.js';

function legalVars(ctx) {
  const e = ctx.site.legalEntity || {};
  const d = /^\d{4}-\d{2}-\d{2}$/.test(e.updated || '') ? new Date(`${e.updated}T12:00:00Z`) : null;
  return {
    owner: e.name,
    taxId: e.taxId,
    address: e.address,
    email: e.email,
    brand: ctx.site.site.brand,
    site: ctx.site.site.url,
    updated: d ? new Intl.DateTimeFormat(ctx.locale, { dateStyle: 'long', timeZone: 'UTC' }).format(d) : e.updated || '',
  };
}

/** Textos de una ruta que puede ser string o array de strings, ya interpolados. */
function paras(ctx, path, vars) {
  const v = lookup(ctx.content, path);
  const n = Array.isArray(v) ? v.length : v == null ? 0 : 1;
  return Array.from({ length: n }, (_, i) => ctx.t(Array.isArray(v) ? `${path}.${i}` : path, vars));
}

export function render(ctx) {
  const base = `legalPages.${ctx.page.key}`;
  const vars = legalVars(ctx);
  const blocks = lookup(ctx.content, `${base}.blocks`) || [];
  return html`<section id="legal" class="s s-legal" aria-labelledby="legal-title">
  <div class="wrap legal">
    <h1 id="legal-title" class="legal-title">${ctx.t(`${base}.title`, vars)}</h1>
    ${paras(ctx, `${base}.intro`, vars).map((p) => html`<p class="legal-intro">${p}</p>`)}
    ${blocks.map((_, i) => html`<h2>${ctx.t(`${base}.blocks.${i}.h`, vars)}</h2>
    ${paras(ctx, `${base}.blocks.${i}.p`, vars).map((p) => html`<p>${p}</p>`)}`)}
  </div>
</section>`;
}
