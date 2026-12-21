// Sobre el chef: un retrato, historia, credencial verificable opcional (about.credential, solo si existe; EJEMPLO mientras verified:false), cifras integradas y ficha rápida citable (about.facts[], texto plano para GEO)
// plegada en <details> para no alargar la página (el texto sigue en el HTML).
import { html } from '../../core/html.js';
import { formatStat } from '../../lib/format.js';
import { list, sectionHead, exampleBadge } from '../../layout/util.js';

export function render(ctx) {
  const site = ctx.site;
  const facts = list(ctx, 'about.facts');
  const stats = (site.stats || []).length && (site.verified || !ctx.strict) ? site.stats : [];
  const value = (s) => (s.key === 'years' && site.site.foundedYear ? Math.max(1, ctx.year - site.site.foundedYear) : s.value);
  return html`<section id="about" class="s s-about" aria-labelledby="about-title">
  <div class="wrap ab-grid">
    <div class="ab-media">${ctx.media('about.portrait', { class: 'ab-portrait' })}</div>
    <div class="ab-copy">
      ${sectionHead(ctx, 'about')}
      ${list(ctx, 'about.body').map((p) => html`<p>${p}</p>`)}
      ${typeof ctx.content.about.credential === 'string' ? html`<p class="ab-cred">${ctx.t('about.credential')} ${exampleBadge(ctx)}</p>` : ''}
      <blockquote class="ab-quote"><p>${ctx.t('about.quote')}</p><footer class="ab-sign">${ctx.t('about.sign')}</footer></blockquote>
      ${stats.length ? html`<dl class="ab-stats">${stats.map(
        (s) => html`<div><dt>${ctx.t(`proof.stats.${s.key}`)}</dt><dd>${formatStat(value(s), s.suffix, ctx.locale)}</dd></div>`
      )}</dl>${exampleBadge(ctx, 'ui.exampleData')}` : ''}
      <details class="facts">
        <summary class="facts-title">${ctx.t('about.factsTitle')}</summary>
        <dl class="facts-list">${facts.map((f) => {
          const i = f.indexOf(': '); // «Zona: Barcelona…» → <dt>Zona</dt><dd>Barcelona…</dd>
          return html`<div><dt>${i > 0 ? f.slice(0, i) : ''}</dt><dd>${i > 0 ? f.slice(i + 2) : f}</dd></div>`;
        })}</dl>
      </details>
    </div>
  </div>
</section>`;
}
