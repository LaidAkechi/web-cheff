// Reseñas: vídeo 9:16 + carrusel scroll-snap (módulo carousel para prev/next).
// Mientras verified:false las tarjetas son placeholders «RESEÑA · Ejemplo» (data-placeholder="review").
import { html } from '../../core/html.js';
import { formatNumber } from '../../lib/format.js';
import { icon } from '../../layout/icons.js';
import { list, sectionHead, exampleBadge } from '../../layout/util.js';

export const modules = ['carousel'];

export function render(ctx) {
  const site = ctx.site;
  const r = site.reviews || {};
  if (ctx.strict && !site.verified) return '';
  const items = list(ctx, 'reviews.items').slice(0, r.items || 6);
  const source = (r.sources || [])[0] || {};
  const writeUrl = (site.seo && site.seo.reviewWriteUrl) || r.writeUrl || '';
  const demo = !site.verified;
  return html`<section id="reviews" class="s s-reviews" aria-labelledby="reviews-title">
  <div class="wrap">
    ${sectionHead(ctx, 'reviews')}
    <p class="rv-summary">${icon('star')}<strong>${formatNumber(r.rating, ctx.locale, 1)}</strong> <span>${ctx.t('reviews.summary', { count: r.count, source: source.name || 'Google' })}</span>${exampleBadge(ctx, 'ui.exampleData')}</p>
    <div class="rv-layout" data-module="carousel">
      <figure class="rv-video">
        ${ctx.media('reviews.video')}
        <figcaption>${ctx.t('reviews.videoCaption')}</figcaption>
      </figure>
      <div class="rv-carousel">
        <ul class="rv-track" data-track tabindex="0" aria-label="${ctx.t('reviews.trackLabel')}">${items.map(
          (it) => html`<li class="rv-card"${demo ? html` data-placeholder="review"` : ''}>
            ${demo ? html`<p class="rv-tape">${ctx.t('ui.ph.review')} · ${ctx.t('reviews.exampleNote')}</p>` : ''}
            <blockquote class="rv-text"><p>${it.text}</p></blockquote>
            <p class="rv-meta">${it.meta}</p>
          </li>`
        )}</ul>
        <div class="rv-nav js-only">
          <button type="button" class="round-btn" data-dir="-1">${icon('prev')}<span class="vh">${ctx.t('reviews.prev')}</span></button>
          <button type="button" class="round-btn" data-dir="1">${icon('next')}<span class="vh">${ctx.t('reviews.next')}</span></button>
        </div>
      </div>
    </div>
    <p class="rv-actions">
      ${source.url ? html`<a class="link-arrow" href="${source.url}" rel="noopener">${ctx.t('reviews.seeAll', { source: source.name })}${icon('arrow')}</a>` : ''}
      ${writeUrl ? html`<a class="btn btn-ghost" href="${writeUrl}" rel="noopener">${icon('star')}<span>${ctx.t('reviews.write')}</span></a>` : ''}
      <span class="rv-origin">${ctx.t('reviews.origin', { source: source.name || 'Google' })}</span>
    </p>
  </div>
</section>`;
}
