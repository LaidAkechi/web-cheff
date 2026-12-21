// Galería bento: claves de media en section.props.items (span-tall/wide/big desde site.media).
import { html } from '../../core/html.js';
import { sectionHead } from '../../layout/util.js';

export function render(ctx) {
  return html`<section id="gallery" class="s s-gallery" aria-labelledby="gallery-title">
  <div class="wrap">
    ${sectionHead(ctx, 'gallery')}
    <ul class="bento">${ctx.section.props.items.map((k) => {
      const { span } = ctx.site.media[k];
      return html`<li class="${`bento-item${span ? ` span-${span}` : ''}`}">${ctx.media(k, { class: 'bento-media' })}</li>`;
    })}</ul>
  </div>
</section>`;
}
