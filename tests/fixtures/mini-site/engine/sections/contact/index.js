import { html } from '../../../../../../src/core/html.js';
import { waLink } from '../../lib/wa.js';

export const modules = ['wa'];

export function render(ctx) {
  const href = waLink(ctx.site.contact.whatsapp, ctx.t('contact.message'));
  return html`<section id="contact" class="contact" aria-labelledby="contact-title">
  <h2 id="contact-title">${ctx.t('contact.title')}</h2>
  <p>${ctx.site.contact.address.showStreet ? ctx.site.contact.address.street + ', ' : ''}${ctx.site.contact.address.locality}</p>
  <a class="btn" data-module="wa" href="${href}" rel="noopener" target="_blank">${ctx.t('contact.cta')}</a>
</section>`;
}
