// Zona de servicio: mapa esquemático SVG (anillos por suplemento, costa) + lista citable + enlace a Maps.
import { html } from '../../core/html.js';
import { icon } from '../../layout/icons.js';
import { landingLinks, sectionHead } from '../../layout/util.js';

const CX = 200;
const CY = 150;
const RADII = [52, 96, 140];

function feeText(ctx, z) {
  if (z.fee === null) return ctx.t('area.fee.quote');
  if (!z.fee) return ctx.t('area.fee.free');
  return ctx.t('area.fee.plus', { amount: ctx.money(Math.round(z.fee * 100)) });
}

function mapSvg(ctx, zones, current) {
  const rings = zones.filter((z) => z.fee !== null).slice(0, RADII.length);
  const city = ctx.site.contact.address.locality;
  return html`<svg class="area-map" viewBox="0 0 400 300" width="400" height="300" aria-hidden="true" focusable="false">
    <defs>
      <clipPath id="area-land"><polygon points="0,0 400,0 400,40 0,260"/></clipPath>
      <pattern id="area-waves" width="24" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-28.8)"><path class="wave" d="M0 6 Q6 0 12 6 T24 6"/></pattern>
    </defs>
    <polygon class="sea" points="0,260 400,40 400,300 0,300"/>
    <polygon class="sea-lines" points="0,260 400,40 400,300 0,300" fill="url(#area-waves)"/>
    <g clip-path="url(#area-land)">
      ${rings
        .slice()
        .reverse()
        .map((z) => {
          const r = RADII[rings.indexOf(z)];
          return html`<circle class="${`ring ring-${rings.indexOf(z)}${z.id === current ? ' is-current' : ''}`}" cx="${CX}" cy="${CY}" r="${r}"/>`;
        })}
    </g>
    <line class="coast" x1="0" y1="260" x2="400" y2="40"/>
    ${rings.map((z, i) => html`<text class="${`ring-label${z.id === current ? ' is-current' : ''}`}" x="${CX - 18}" y="${CY - RADII[i] + 16}" text-anchor="middle">${ctx.t(`zones.${z.id}.short`)}</text>`)}
    <circle class="city" cx="${CX}" cy="${CY}" r="6"/>
    <circle class="city-pulse" cx="${CX}" cy="${CY}" r="6"/>
    <text class="city-label" x="${CX + 12}" y="${CY + 22}">${city}</text>
    <text class="sea-label" x="300" y="240" text-anchor="middle" transform="rotate(-28.8 300 240)">${ctx.t('area.sea')}</text>
  </svg>`;
}

export function render(ctx) {
  const site = ctx.site;
  const zones = site.zones;
  const current = ctx.page.zone;
  // Landings de zona (las de segmento, como empresas, cuelgan de su ocasión: occasions[].landing).
  const segments = new Set((site.occasions || []).map((o) => o.landing).filter(Boolean));
  return html`<section id="area" class="s s-area" aria-labelledby="area-title">
  <div class="wrap area-grid">
    <div class="area-copy">
      ${sectionHead(ctx, 'area')}
      <ul class="zone-list">${zones.map((z, i) => {
        const links = landingLinks(ctx, (l) => l.zone === z.id && !segments.has(l.slug));
        return html`<li class="${`zone zone-${z.fee === null ? 'quote' : i}${z.id === current ? ' is-current' : ''}`}">
          <span class="zone-dot" aria-hidden="true"></span>
          <div>
            <h3 class="zone-name">${ctx.t(`zones.${z.id}.name`)}</h3>
            <p class="zone-places">${ctx.t(`zones.${z.id}.places`)}</p>
            ${links.length ? html`<p class="zone-links">${links.map((l, k) => html`${k ? ' · ' : ''}<a href="${l.href}"${l.slug === ctx.page.slug ? html` aria-current="page"` : ''}>${l.name}</a>`)}</p>` : ''}
          </div>
          <p class="zone-fee">${feeText(ctx, z)}</p>
        </li>`;
      })}</ul>
      ${site.contact.mapsUrl ? html`<p><a class="link-arrow" href="${site.contact.mapsUrl}" rel="noopener">${icon('pin')}${ctx.t('area.maps')}${icon('arrow')}</a></p>` : ''}
    </div>
    <div class="area-visual">${mapSvg(ctx, zones, current)}</div>
  </div>
</section>`;
}
