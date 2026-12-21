// Barra de confianza: promesas de servicio (texto citable) + cifras marcadas como EJEMPLO.
import { html } from '../../core/html.js';
import { formatStat } from '../../lib/format.js';
import { icon } from '../../layout/icons.js';
import { list, exampleBadge } from '../../layout/util.js';

export function render(ctx) {
  const site = ctx.site;
  const showStats = (site.stats || []).length && (site.verified || !ctx.strict);
  return html`<section id="proof" class="s s-proof" aria-labelledby="proof-title">
  <div class="wrap">
    <h2 id="proof-title" class="vh">${ctx.t('proof.title')}</h2>
    <ul class="proof-list">${list(ctx, 'proof.items').map((p) => html`<li>${icon('check')}<span>${p}</span></li>`)}</ul>
    ${showStats
      ? html`<div class="stats-wrap">
      <dl class="stats">${site.stats.map(
        (s) => html`<div class="stat"><dt>${ctx.t(`proof.stats.${s.key}`)}</dt><dd>${formatStat(s.key === 'years' && site.site.foundedYear ? Math.max(1, ctx.year - site.site.foundedYear) : s.value, s.suffix, ctx.locale)}</dd></div>`
      )}</dl>
      ${exampleBadge(ctx, 'ui.exampleData')}
    </div>`
      : ''}
  </div>
</section>`;
}
