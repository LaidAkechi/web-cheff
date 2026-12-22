import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { notExpired } from '../../src/lib/format.js';
import { render as renderHero } from '../../src/sections/hero/index.js';
import { SITE } from '../_helpers.js';

const site = JSON.parse(readFileSync(join(SITE, 'site.json'), 'utf8'));
const contents = Object.fromEntries(site.site.locales.map((l) => [l, JSON.parse(readFileSync(join(SITE, 'content', `${l}.json`), 'utf8'))]));

test('notExpired: vigente hasta el día `until` incluido', () => {
  assert.equal(notExpired('2027-01-06', '2026-12-21'), true);
  assert.equal(notExpired('2027-01-06', '2027-01-06'), true);
  assert.equal(notExpired('2027-01-06', '2027-01-07'), false);
  assert.equal(notExpired(undefined, '2030-01-01'), true);
});

/** ctx mínimo para renderizar el hero fuera del build. */
function heroCtx(today, campaign = site.campaign) {
  return {
    site: { ...site, campaign },
    content: contents.es,
    locale: 'es',
    page: { type: 'home', sections: ['hero', 'reviews'] },
    strict: false,
    today,
    t: (k) => k,
    url: () => '#',
    media: () => '',
    money: (c) => String(c),
  };
}

test('hero: la campaña sale con data-until mientras está vigente y desaparece al caducar', () => {
  // Prueba el mecanismo aunque la campaña real del sitio esté apagada.
  const active = { ...site.campaign, enabled: true };
  const on = String(renderHero(heroCtx('2026-12-21', active)));
  assert.match(on, /class="hero-campaign" data-until="2027-01-06"/);
  assert.match(on, /data-wa="campaign"/);
  assert.doesNotMatch(String(renderHero(heroCtx('2027-01-07', active))), /hero-campaign/);
  assert.doesNotMatch(String(renderHero(heroCtx('2026-12-21', { ...site.campaign, enabled: false }))), /hero-campaign/);
});

test('hero: nota de reseñas enlazada a #reviews con EJEMPLO mientras verified:false', () => {
  const out = String(renderHero(heroCtx('2026-12-21')));
  assert.match(out, /class="hero-rating"><a href="#reviews">/);
  assert.match(out, /badge-example/);
});

test('menús: el número de pases coincide con los platos listados en cada idioma', () => {
  for (const [l, c] of Object.entries(contents)) {
    for (const m of site.menus.filter((x) => x.courses)) {
      assert.equal(c.menus.items[m.id].dishes.length, m.courses, `${l}: ${m.id}`);
    }
  }
});
