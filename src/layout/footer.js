// src/layout/footer.js — NAP (sin calle si showStreet:false), zonas/landings, redes, idiomas y legal.
import { html } from '../core/html.js';
import { icon } from './icons.js';
import { renderLangs, brandMark } from './header.js';
import { landingLinks, waHref, socialLinks } from './util.js';

export function renderFooter(ctx) {
  const site = ctx.site;
  const c = site.contact;
  const a = c.address;
  const brand = site.site.brand;
  const nap = [a.showStreet && a.street, [a.postalCode, a.locality].filter(Boolean).join(' ')].filter(Boolean);
  const landings = landingLinks(ctx);
  const legal = (site.pages || []).filter((p) => p.type === 'legal');
  return html`<footer class="site-footer">
  <div class="wrap ft">
    <div class="ft-brand">
      <p class="ft-word">${brandMark(ctx)}</p>
      <p class="ft-tag">${ctx.t('footer.tagline')}</p>
      ${site.demo ? html`<p class="badge badge-example">${ctx.t('footer.demo')}</p>` : ''}
    </div>
    <div class="ft-col">
      <h2 class="ft-h">${ctx.t('footer.napTitle')}</h2>
      <address class="nap">
        <strong>${brand}</strong> · ${site.site.chefName}<br>
        ${nap.map((l, i) => html`${i ? html`<br>` : ''}${l}`)}
      </address>
      <ul class="ft-contact">
        ${c.whatsapp ? html`<li><a href="${waHref(ctx, 'default', {}, { source: 'footer' })}" rel="noopener">${icon('whatsapp')}<span>WhatsApp</span></a></li>` : ''}
        ${c.phone ? html`<li><a href="${`tel:${String(c.phone).replace(/[^\d+]/g, '')}`}">${icon('phone')}<span>${c.phone}</span></a></li>` : ''}
        ${c.email ? html`<li><a href="${`mailto:${c.email}`}">${icon('mail')}<span>${c.email}</span></a></li>` : ''}
      </ul>
      <p class="ft-hours">${icon('clock')}<span>${ctx.t('footer.hours')}</span></p>
    </div>
    ${landings.length ? html`<div class="ft-col">
      <h2 class="ft-h">${ctx.t('footer.landingsTitle')}</h2>
      <ul class="ft-links">${landings.map((l) => html`<li><a href="${l.href}">${l.name}</a></li>`)}</ul>
    </div>` : ''}
    <div class="ft-col">
      <h2 class="ft-h">${ctx.t('footer.socialTitle')}</h2>
      ${socialLinks(ctx, 'ft-social', true)}
      <h2 class="ft-h">${ctx.t('footer.langTitle')}</h2>
      ${renderLangs(ctx, 'langs langs-ft')}
    </div>
  </div>
  <div class="wrap ft-bottom">
    <p>© ${ctx.year} ${brand} · ${site.site.chefName}</p>
    <nav aria-label="${ctx.t('footer.legalTitle')}"><ul class="ft-legal">${legal.map((p) => html`<li><a href="${ctx.url({ page: p.slug })}"${ctx.page.slug === p.slug ? html` aria-current="page"` : ''}>${ctx.t(`legalPages.${p.key}.title`)}</a></li>`)}</ul></nav>
    <p class="ft-note">${ctx.t('footer.noCookies')}</p>
  </div>
</footer>`;
}
