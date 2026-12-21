import { html } from '../../../../../../src/core/html.js';

// Fixture legal page: proves site.pages[] (type "legal") works with any engine.
export function render(ctx) {
  const vars = { owner: ctx.site.legalEntity.name, address: ctx.site.legalEntity.address, brand: ctx.site.site.brand };
  const k = `legalPages.${ctx.page.key}`;
  return html`<section id="legal" class="legal" aria-labelledby="legal-title">
  <h1 id="legal-title">${ctx.t(`${k}.title`)}</h1>
  <p>${ctx.t(`${k}.intro`, vars)}</p>
</section>`;
}
