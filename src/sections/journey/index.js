// «La velada»: <ol> de pasos con hora, reloj sticky (módulo velada) y progreso con view() en CSS.
import { html, raw } from '../../core/html.js';
import { list, sectionHead } from '../../layout/util.js';

export const modules = ['velada'];

function ticks() {
  const out = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const r1 = i % 3 === 0 ? 44 : 48;
    const x1 = (60 + r1 * Math.sin(a)).toFixed(2);
    const y1 = (60 - r1 * Math.cos(a)).toFixed(2);
    const x2 = (60 + 53 * Math.sin(a)).toFixed(2);
    const y2 = (60 - 53 * Math.cos(a)).toFixed(2);
    out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);
  }
  return out.join('');
}

export function render(ctx) {
  const steps = list(ctx, 'journey.steps');
  const first = (steps[0] && steps[0].time) || '18:30';
  const last = (steps[steps.length - 1] && steps[steps.length - 1].time) || '';
  return html`<section id="journey" class="s s-journey" aria-labelledby="journey-title" data-module="velada">
  <div class="wrap j-grid">
    <div class="j-aside">
      ${sectionHead(ctx, 'journey')}
      <div class="j-clock" aria-hidden="true">
        <svg class="clock" viewBox="0 0 120 120" width="120" height="120" focusable="false">
          <circle class="clock-face" cx="60" cy="60" r="56"/>
          <g class="clock-ticks">${raw(ticks())}</g>
          <line class="hand hand-h" x1="60" y1="60" x2="60" y2="32"/>
          <line class="hand hand-m" x1="60" y1="60" x2="60" y2="16"/>
          <circle class="clock-pin" cx="60" cy="60" r="3.5"/>
        </svg>
        <p class="j-time" data-clock>${first}</p>
        <p class="j-span">${first} → ${last}</p>
      </div>
    </div>
    <ol class="j-steps">${steps.map(
      (s, i) => html`<li class="j-step" data-time="${s.time}"${i === 0 ? html` data-active` : ''}>
        <time class="j-step-time" datetime="${s.time}">${s.time}</time>
        <h3 class="j-step-title">${s.title}</h3>
        <p class="j-step-text">${s.text}</p>
      </li>`
    )}</ol>
  </div>
</section>`;
}
