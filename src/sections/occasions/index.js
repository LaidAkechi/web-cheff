// Ocasiones: cada tarjeta abre WhatsApp con su propio mensaje y precarga la comanda.
// occasions[].landing (opcional): el título enlaza a esa landing de segmento (p. ej. empresas).
import { html } from '../../core/html.js';
import { icon } from '../../layout/icons.js';
import { sectionHead, sectionHref, waHref } from '../../layout/util.js';

export function render(ctx) {
  const site = ctx.site;
  const calc = sectionHref(ctx, 'configurator');
  return html`<section id="occasions" class="s s-occasions" aria-labelledby="occasions-title">
  <div class="wrap">
    ${sectionHead(ctx, 'occasions')}
    <ul class="occ-grid">${(site.occasions || []).map((o, i) => {
      const title = ctx.t(`occasions.items.${o.id}.title`);
      const menu = ctx.t(`menus.items.${o.menu}.name`);
      const wa =
        o.id === 'gift'
          ? waHref(ctx, 'gift', { menu }, { source: 'gift' })
          : waHref(ctx, 'occasion', { occasion: title, menu, guests: o.guests }, { source: o.id, menu: o.menu, guests: o.guests });
      return html`<li class="${`occ occ-${o.id}${i === 0 ? ' occ-lead' : ''}`}">
        <span class="occ-icon">${icon(o.icon)}</span>
        <h3 class="occ-title">${o.landing && o.landing !== ctx.page.slug ? html`<a href="${ctx.url({ page: o.landing })}">${title}</a>` : title}</h3>
        <p class="occ-text">${ctx.t(`occasions.items.${o.id}.text`)}</p>
        <p class="occ-meta">${ctx.t('occasions.suggest', { menu, guests: o.guests })}</p>
        <p class="occ-actions">
          <a class="link-arrow" href="${wa}" rel="noopener" data-wa="${o.id}">${ctx.t(o.id === 'gift' ? 'occasions.ctaGift' : 'occasions.cta')}${icon('arrow')}</a>
          <a class="link-sub" href="${calc}" data-preset-menu="${o.menu}" data-preset-guests="${o.guests}">${ctx.t('occasions.ctaCalc')}</a>
        </p>
      </li>`;
    })}</ul>
  </div>
</section>`;
}
