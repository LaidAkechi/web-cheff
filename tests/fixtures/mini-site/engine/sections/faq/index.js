import { html } from '../../../../../../src/core/html.js';


export function render(ctx) {
  const items = ctx.t('faq.items');
  return html`<section id="faq" class="faq" aria-labelledby="faq-title">
  <h2 id="faq-title">${ctx.t('faq.title')}</h2>
  ${items.map((it) => html`<details name="faq"><summary>${it.q}</summary><p>${it.a}</p></details>`)}
</section>`;
}
