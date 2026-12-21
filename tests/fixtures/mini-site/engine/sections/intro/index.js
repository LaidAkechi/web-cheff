import { html } from '../../../../../../src/core/html.js';

export const modules = ['reveal'];

export function render(ctx) {
  return html`<section id="intro" class="intro" aria-labelledby="intro-title" data-module="reveal">
  <h1 id="intro-title">${ctx.t('intro.title')}</h1>
  <p>${ctx.t('intro.lead')}</p>
  ${ctx.media('intro.photo', { priority: true })}
  <p class="from">${ctx.money(ctx.site.menus[0].pricePerGuest * 100)}</p>
</section>`;
}

export function clientData(ctx) {
  return { zone: ctx.page.zone };
}
