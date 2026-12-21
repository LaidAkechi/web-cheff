// FAQ: <details name="faq"> (acordeón exclusivo nativo). Preguntas en lenguaje natural (GEO).
import { html } from '../../core/html.js';
import { icon } from '../../layout/icons.js';
import { list, sectionHead, waHref } from '../../layout/util.js';

export function render(ctx) {
  const items = list(ctx, 'faq.items');
  return html`<section id="faq" class="s s-faq" aria-labelledby="faq-title">
  <div class="wrap faq-grid">
    <div class="faq-aside">
      ${sectionHead(ctx, 'faq')}
      <p class="faq-more">${ctx.t('faq.more')}</p>
      <a class="btn btn-ghost" href="${waHref(ctx, 'default', {}, { source: 'faq' })}" rel="noopener" data-wa="faq">${icon('whatsapp')}<span>${ctx.t('faq.ask')}</span></a>
    </div>
    <div class="faq-list">${items.map(
      (it, i) => html`<details class="faq-item" name="faq"${i === 0 ? html` open` : ''}>
        <summary><span class="faq-q">${it.q}</span><span class="faq-sign" aria-hidden="true"></span></summary>
        <div class="faq-a"><p>${it.a}</p></div>
      </details>`
    )}</div>
  </div>
</section>`;
}
