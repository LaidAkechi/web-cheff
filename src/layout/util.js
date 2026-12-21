// src/layout/util.js — ayudas compartidas por layout y secciones (Node, build).
import { html, raw, esc } from '../core/html.js';
import { lookup } from '../lib/i18n.js';
import { icon } from './icons.js';
import { buildMessage, waLink, refCode } from '../lib/whatsapp.js';
import { formatStat } from '../lib/format.js';

/** Enlace a una sección: ancla local si está en esta página; si no, la home del idioma. */
export function sectionHref(ctx, id) {
  return ctx.page.sections.includes(id) ? `#${id}` : ctx.url({ hash: id, page: 'home' });
}

/** Slug de la landing actual ('' en la home), para el Ref de WhatsApp. */
export function pageOrigin(ctx) {
  return ctx.page.type === 'landing' ? ctx.page.slug : '';
}

/** Array de content (faq.items, journey.steps…). */
export function list(ctx, path) {
  const v = lookup(ctx.content, path);
  return Array.isArray(v) ? v : [];
}

/**
 * Enlace wa.me con plantilla client.whatsapp.<tpl> (ctx.t deja intactas las {vars} que rellena buildMessage).
 * ref: { source, menu, guests } (el origin de la landing se añade solo).
 */
export function waHref(ctx, tpl, vars = {}, ref = {}) {
  const { site } = ctx;
  const text = buildMessage(ctx.t(`client.whatsapp.${tpl}`), {
    chef: site.site.chefName,
    brand: site.site.brand,
    ref: refCode({ ...ref, origin: pageOrigin(ctx) }),
    ...vars,
  });
  return waLink(site.contact.whatsapp, text);
}

/** Microcopy de los CTA (ui.cta.micro) con las condiciones de site.pricing: {deposit} {days}. */
export function microCopy(ctx) {
  const p = ctx.site.pricing;
  return ctx.t('ui.cta.micro', { deposit: formatStat(p.depositPct, '%', ctx.locale), days: p.freeCancellationDays });
}

/** Escapa y convierte *texto* en <em>texto</em> (énfasis tipográfico en titulares). */
export function emph(text) {
  return raw(esc(text).replace(/\*([^*]+)\*/g, '<em>$1</em>'));
}

/** Cabecera estándar de sección: kicker + h2 + lead. */
export function sectionHead(ctx, id, opts = {}) {
  const has = (k) => typeof lookup(ctx.content, `${id}.${k}`) === 'string';
  return html`<header class="${`s-head${opts.class ? ' ' + opts.class : ''}`}">
    ${has('kicker') ? html`<p class="kicker">${ctx.t(`${id}.kicker`)}</p>` : ''}
    <h2 id="${id}-title" class="s-title">${emph(ctx.t(`${id}.title`))}</h2>
    ${has('lead') ? html`<p class="lead">${ctx.t(`${id}.lead`, opts.vars || {})}</p>` : ''}
  </header>`;
}

/** Sello «EJEMPLO» mientras verified:false. */
export function exampleBadge(ctx, key = 'ui.example') {
  if (ctx.site.verified) return '';
  return html`<span class="badge badge-example">${ctx.t(key)}</span>`;
}

const NETWORKS = { instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', youtube: 'YouTube', linkedin: 'LinkedIn', x: 'X' };

/** Redes de site.social (solo las que tienen url). Iconos con nombre accesible; `labels` muestra el texto. */
export function socialLinks(ctx, cls = '', labels = false) {
  const items = (ctx.site.social || []).filter((s) => s.url && NETWORKS[s.network]);
  if (!items.length) return '';
  return html`<ul class="social ${cls}">${items.map((s) => html`<li><a href="${s.url}" rel="noopener me"${labels ? '' : html` aria-label="${NETWORKS[s.network]}" title="${NETWORKS[s.network]}"`}>${icon(s.network)}${labels ? html`<span>${NETWORKS[s.network]}</span>` : ''}</a></li>`)}</ul>`;
}

/** Enlaces a las landings: [{ slug, href, name }]. La etiqueta es landings.<slug>.landing.name. */
export function landingLinks(ctx, filter = () => true) {
  return (ctx.site.landings || []).filter(filter).map((l) => ({ slug: l.slug, href: ctx.url({ page: l.slug }), name: ctx.t(`landings.${l.slug}.landing.name`) }));
}
