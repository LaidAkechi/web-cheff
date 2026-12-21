// Menús en tarjetas (variant "cards") + filtro de dieta solo CSS (:has()).
// Escritorio: grid de 4 columnas. Móvil: carril horizontal con scroll-snap.
// Menú a medida (pricePerGuest null): «A consultar» + CTA directo a WhatsApp; sin media si no hay clave.
// Carta: los primeros SHOW platos a la vista y el resto en <details> nativo. Con precio: línea «con maridaje» de extras.wine.
import { html } from '../../core/html.js';
import { icon } from '../../layout/icons.js';
import { list, sectionHead, sectionHref, waHref } from '../../layout/util.js';

/** Etiquetas de dieta de site.json → tokens cerrados del filtro (veg | vegan | gf). */
function dietTokens(diet) {
  const out = new Set();
  for (const d of diet || []) {
    if (/^vegetarian/.test(d)) out.add('veg');
    if (/^vegan/.test(d)) out.add('vegan').add('veg');
    if (/^glutenFree/.test(d)) out.add('gf');
  }
  return [...out];
}

const SHOW = 3;

export function render(ctx) {
  const site = ctx.site;
  const calc = sectionHref(ctx, 'configurator');
  const filters = ['all', 'veg', 'vegan', 'gf'];
  const wine = (site.extras || []).find((x) => x.id === 'wine' && x.pricePerGuest != null);
  const dish = (d) => html`<li>${d}</li>`;
  return html`<section id="menus" class="s s-menus" aria-labelledby="menus-title">
  <div class="wrap">
    ${sectionHead(ctx, 'menus')}
    <fieldset class="diet-filter">
      <legend>${ctx.t('menus.filter.label')}</legend>
      ${filters.map(
        (f) => html`<input class="chip-input" type="radio" name="diet" id="${`diet-${f}`}" value="${f}"${f === 'all' ? html` checked` : ''}><label class="chip" for="${`diet-${f}`}">${f === 'all' ? '' : icon('leaf')}${ctx.t(`menus.filter.${f}`)}</label>`
      )}
    </fieldset>
    <ul class="menu-grid">${site.menus.map((m) => {
      const tokens = dietTokens(m.diet);
      const k = `menus.items.${m.id}`;
      const note = ctx.content.menus.items[m.id].note;
      const name = ctx.t(`${k}.name`);
      const quote = m.pricePerGuest == null;
      const hasMedia = !!ctx.site.media[`menu.${m.id}`];
      const dishes = list(ctx, `${k}.dishes`);
      const cta = quote
        ? html`<a class="btn btn-primary btn-block" href="${waHref(ctx, 'menu', { menu: name, guests: site.pricing.defaultGuests }, { source: 'menus', menu: m.id })}" rel="noopener">${icon('whatsapp')}<span>${ctx.t('menus.cta')}</span><span class="vh"> — ${name}</span></a>`
        : html`<a class="btn btn-ghost btn-block" href="${calc}" data-preset-menu="${m.id}">${ctx.t('menus.cta')}<span class="vh"> — ${name}</span>${icon('arrow')}</a>`;
      return html`<li class="${`menu-card${m.featured ? ' is-featured' : ''}${quote ? ' is-quote' : ''}`}" data-menu="${m.id}" data-diet="${tokens.join(' ')}">
        ${hasMedia || m.featured ? html`<div class="mc-media">${hasMedia ? ctx.media(`menu.${m.id}`) : ''}${m.featured ? html`<span class="mc-flag">${icon('flame')}${ctx.t('menus.featured')}</span>` : ''}</div>` : ''}
        <div class="mc-body">
          ${m.courses ? html`<p class="mc-courses">${ctx.t('menus.courses', { n: m.courses })}</p>` : ''}
          <h3 class="mc-name">${name}</h3>
          <p class="mc-tag">${ctx.t(`${k}.tagline`)}</p>
          ${dishes.length ? html`<ul class="mc-dishes">${dishes.slice(0, SHOW).map(dish)}</ul>` : ''}
          ${dishes.length > SHOW ? html`<details class="mc-carta"><summary>${ctx.t('menus.fullMenu')}</summary><ul class="mc-dishes">${dishes.slice(SHOW).map(dish)}</ul></details>` : ''}
          ${(m.diet || []).length ? html`<ul class="mc-diet" aria-label="${ctx.t('menus.dietLabel')}">${m.diet.map((d) => html`<li>${ctx.t(`menus.diet.${d}`)}</li>`)}</ul>` : ''}
          ${note ? html`<p class="mc-note">${note}</p>` : ''}
          <p class="mc-price">${quote
            ? html`<strong>${ctx.t('menus.onRequest')}</strong>`
            : html`<strong>${ctx.money(Math.round(m.pricePerGuest * 100))}</strong> <span>${ctx.t('menus.perGuest')}</span>`} <span class="mc-min">${ctx.t('menus.min', { n: m.minGuests })}</span></p>
          ${!quote && wine ? html`<p class="mc-wine">${ctx.t('menus.withWine', { amount: ctx.money(Math.round(wine.pricePerGuest * 100)) })}</p>` : ''}
          ${cta}
        </div>
      </li>`;
    })}</ul>
    <div class="includes">
      <h3 class="includes-title">${ctx.t('menus.includesTitle')}</h3>
      <ul class="includes-list">${list(ctx, 'menus.includes').map((x) => html`<li>${icon('check')}<span>${x}</span></li>`)}</ul>
      <p class="includes-note">${ctx.t('menus.allergens')}</p>
    </div>
  </div>
</section>`;
}
