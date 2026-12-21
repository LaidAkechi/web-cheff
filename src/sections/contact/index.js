// Contacto: último CTA, regalar una velada (client.whatsapp.gift), email/teléfono/horario.
import { html } from '../../core/html.js';
import { icon } from '../../layout/icons.js';
import { sectionHead, sectionHref, waHref, socialLinks, microCopy } from '../../layout/util.js';

export function render(ctx) {
  const c = ctx.site.contact;
  const giftMenu = ((ctx.site.occasions || []).find((o) => o.id === 'gift') || {}).menu || ctx.site.pricing.defaultMenu;
  return html`<section id="contact" class="s s-contact" aria-labelledby="contact-title">
  <div class="ct-bg">${ctx.media('contact.bg', { decorative: true, class: 'ct-media' })}</div>
  <div class="wrap ct-inner">
    ${sectionHead(ctx, 'contact', { class: 's-head-center' })}
    <div class="cta-row cta-center">
      <a class="btn btn-primary btn-lg" href="${waHref(ctx, 'default', {}, { source: 'contact' })}" rel="noopener" data-wa="contact">${icon('whatsapp')}<span>${ctx.t('ui.cta.bookLong')}</span></a>
      <a class="btn btn-ghost btn-lg" href="${sectionHref(ctx, 'configurator')}">${ctx.t('ui.cta.calc')}${icon('arrow')}</a>
    </div>
    <p class="micro micro-center">${microCopy(ctx)}</p>
    <div class="ct-cards">
      <article class="ct-gift">
        <span class="occ-icon">${icon('gift')}</span>
        <h3>${ctx.t('contact.gift.title')}</h3>
        <p>${ctx.t('contact.gift.text')}</p>
        <a class="link-arrow" href="${waHref(ctx, 'gift', { menu: ctx.t(`menus.items.${giftMenu}.name`) }, { source: 'gift' })}" rel="noopener" data-wa="gift">${ctx.t('contact.gift.cta')}${icon('arrow')}</a>
      </article>
      <ul class="ct-ways">
        ${c.email ? html`<li>${icon('mail')}<span><b>${ctx.t('contact.email')}</b><a href="${`mailto:${c.email}`}">${c.email}</a></span></li>` : ''}
        ${c.phone ? html`<li>${icon('phone')}<span><b>${ctx.t('contact.phone')}</b><a href="${`tel:${String(c.phone).replace(/[^\d+]/g, '')}`}">${c.phone}</a></span></li>` : ''}
        <li>${icon('clock')}<span><b>${ctx.t('contact.hoursTitle')}</b>${ctx.t('contact.hours')}</span></li>
        ${(ctx.site.social || []).some((s) => s.url) ? html`<li class="ct-follow">${icon('heart')}<span><b>${ctx.t('contact.follow')}</b>${socialLinks(ctx, 'social-lg')}</span></li>` : ''}
      </ul>
    </div>
  </div>
</section>`;
}
