// Hero: H1 estático (único), brillo de brasa en CSS, sello giratorio en CSS, CTAs, nota de reseñas
// y campaña de temporada opcional (site.campaign; se oculta al pasar `until`, en build y en cliente).
import { html } from '../../core/html.js';
import { fromPriceCents } from '../../lib/pricing.js';
import { formatNumber, notExpired } from '../../lib/format.js';
import { icon } from '../../layout/icons.js';
import { emph, sectionHref, waHref, microCopy, exampleBadge } from '../../layout/util.js';

export const modules = ['video'];

function seal(ctx) {
  const site = ctx.site;
  const text = ctx.t('hero.seal', { city: site.contact.address.locality });
  const year = site.site.foundedYear ? ctx.t('hero.since', { year: site.site.foundedYear }) : '';
  return html`<div class="hero-seal" aria-hidden="true">
    <svg class="seal" viewBox="0 0 200 200" width="200" height="200" focusable="false">
      <defs><path id="seal-path" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0"/></defs>
      <circle class="seal-ring" cx="100" cy="100" r="96"/>
      <circle class="seal-ring seal-ring-in" cx="100" cy="100" r="60"/>
      <g class="seal-spin"><text class="seal-text"><textPath href="#seal-path" textLength="486" lengthAdjust="spacing">${text}</textPath></text></g>
    </svg>
    <span class="seal-core">${icon('cloche')}${year ? html`<span class="seal-year">${year}</span>` : ''}</span>
  </div>`;
}

/** Línea fina de campaña (site.campaign + content.campaign.{text,cta}) o ''. */
function campaign(ctx) {
  const c = ctx.site.campaign;
  if (!c || !c.enabled || !notExpired(c.until, ctx.today)) return '';
  const href = waHref(ctx, c.template || 'default', {}, { source: 'camp' });
  return html`<p class="hero-campaign"${c.until ? html` data-until="${c.until}"` : ''}><a href="${href}" rel="noopener" data-wa="campaign"><span>${ctx.t('campaign.text')}</span> <strong>${ctx.t('campaign.cta')}${icon('arrow')}</strong></a></p>`;
}

/** «★ 4,9 · 127 reseñas en Google» enlazado a las reseñas (EJEMPLO mientras verified:false; fuera en --strict). */
function rating(ctx) {
  const r = ctx.site.reviews;
  if (!r || !r.rating || !r.count || (ctx.strict && !ctx.site.verified)) return '';
  const source = (r.sources || [])[0]?.name || 'Google';
  const text = ctx.t('hero.rating', { rating: formatNumber(r.rating, ctx.locale, 1), count: r.count, source });
  const link = ctx.page.sections.includes('reviews') ? html`<a href="#reviews">${icon('star')}<span>${text}</span></a>` : html`${icon('star')}<span>${text}</span>`;
  return html`<p class="hero-rating">${link}${exampleBadge(ctx)}</p>`;
}

export function render(ctx) {
  const from = ctx.money(fromPriceCents(ctx.site));
  return html`<section id="hero" class="s s-hero" aria-labelledby="hero-title">
  <div class="hero-media">${ctx.media('hero', { priority: true, autoplay: true, decorative: true, class: 'hero-bg' })}</div>
  ${ctx.site.media.hero.src && ctx.site.media.hero.type === 'video' ? html`<button class="video-toggle js-only" type="button" data-module="video" aria-pressed="false">${icon('pause', 'i-pause')}${icon('play', 'i-play')}<span class="vh">${ctx.t('ui.video.pause')}</span></button>` : ''}
  <div class="hero-ember" aria-hidden="true"><span></span><span></span><span></span></div>
  <div class="wrap hero-grid">
    <div class="hero-copy">
      ${campaign(ctx)}
      <p class="kicker hero-kicker">${icon('pin')}<span>${ctx.t('hero.kicker')}</span></p>
      <h1 id="hero-title" class="hero-title">${emph(ctx.t('hero.title'))}</h1>
      <p class="hero-lead">${ctx.t('hero.lead')}</p>
      <p class="hero-from"><span>${ctx.t('hero.fromLabel')}</span> <strong>${from}</strong> <span>${ctx.t('hero.fromUnit')}</span></p>
      <div class="cta-row">
        <a class="btn btn-primary btn-lg" href="${waHref(ctx, 'default', {}, { source: 'hero' })}" rel="noopener" data-wa="hero">${icon('whatsapp')}<span>${ctx.t('ui.cta.bookLong')}</span></a>
        <a class="btn btn-ghost btn-lg" href="${sectionHref(ctx, 'configurator')}">${ctx.t('ui.cta.calc')}${icon('arrow')}</a>
      </div>
      <p class="micro">${microCopy(ctx)}</p>
      ${rating(ctx)}
    </div>
    ${seal(ctx)}
  </div>
</section>`;
}
