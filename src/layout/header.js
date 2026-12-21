// src/layout/header.js — marca, nav, idiomas, tema, CTA «Reservar» y menú móvil en <dialog>.
import { html } from '../core/html.js';
import { icon } from './icons.js';
import { waHref, socialLinks, microCopy } from './util.js';

export function renderLangs(ctx, cls = 'langs') {
  const names = ctx.site.site.localeNames || {};
  return html`<ul class="${cls}">${ctx.alternates.map(
    (l) => html`<li><a href="${l.href}" hreflang="${l.locale}" lang="${l.locale}"${l.locale === ctx.locale ? html` aria-current="true"` : ''} title="${names[l.locale] || l.locale}"><span aria-hidden="true">${l.locale.toUpperCase()}</span><span class="vh">${names[l.locale] || l.locale}</span></a></li>`
  )}</ul>`;
}

export function brandMark(ctx) {
  return html`<span class="brand-mark">${icon('cloche', 'brand-flame')}<span class="brand-word">${ctx.site.site.brand}</span></span>`;
}

export function renderHeader(ctx) {
  const items = ctx.site.sections.filter((s) => s.nav && ctx.page.sections.includes(s.id));
  const home = ctx.url({ page: 'home' });
  const book = waHref(ctx, 'default', {}, { source: 'header' });
  const c = ctx.site.contact;
  const navList = (cls) => html`<ul class="${cls}">${items.map((s) => html`<li><a href="${`#${s.id}`}">${ctx.t(`nav.${s.id}`)}</a></li>`)}</ul>`;
  return html`<header class="site-header" data-module="header">
  <div class="wrap hdr">
    <a class="brand" href="${home}">${brandMark(ctx)}<span class="vh"> — ${ctx.t('ui.home')}</span></a>
    <nav class="nav-main" aria-label="${ctx.t('ui.nav.label')}">${navList('nav-list')}</nav>
    <div class="hdr-tools">
      ${socialLinks(ctx, 'social-hdr')}
      <nav class="nav-langs" aria-label="${ctx.t('ui.lang.label')}">${renderLangs(ctx)}</nav>
      <button class="theme-toggle js-only" type="button" data-module="theme" aria-pressed="false" title="${ctx.t('ui.theme.light')}"><span class="vh">${ctx.t('ui.theme.light')}</span>${icon('sun', 'i-sun')}${icon('moon', 'i-moon')}</button>
      <a class="btn btn-sm btn-primary hdr-cta" href="${book}" rel="noopener" data-wa="header">${icon('whatsapp')}<span>${ctx.t('ui.cta.book')}</span></a>
      <button class="menu-btn js-only" type="button" aria-haspopup="dialog" aria-controls="nav-dialog" commandfor="nav-dialog" command="show-modal">${icon('menu')}<span class="vh">${ctx.t('ui.nav.open')}</span></button>
    </div>
  </div>
  <dialog id="nav-dialog" class="nav-dialog" aria-labelledby="nav-dialog-title">
    <div class="nd-top">
      <p id="nav-dialog-title" class="nd-title">${brandMark(ctx)}</p>
      <button class="nd-close" type="button" commandfor="nav-dialog" command="close" data-close>${icon('close')}<span class="vh">${ctx.t('ui.nav.close')}</span></button>
    </div>
    <nav aria-label="${ctx.t('ui.nav.label')}">${navList('nd-list')}</nav>
    <div class="nd-foot">
      <a class="btn btn-primary" href="${book}" rel="noopener">${icon('whatsapp')}<span>${ctx.t('ui.cta.bookLong')}</span></a>
      <p class="micro">${microCopy(ctx)}</p>
      ${c.phone || c.email ? html`<ul class="nd-contact">
        ${c.phone ? html`<li><a href="${`tel:${String(c.phone).replace(/[^\d+]/g, '')}`}">${icon('phone')}<span>${c.phone}</span></a></li>` : ''}
        ${c.email ? html`<li><a href="${`mailto:${c.email}`}">${icon('mail')}<span>${c.email}</span></a></li>` : ''}
      </ul>` : ''}
      ${renderLangs(ctx, 'langs langs-lg')}
      ${socialLinks(ctx, 'social-lg')}
    </div>
  </dialog>
</header>`;
}
