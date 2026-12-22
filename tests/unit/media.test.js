import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderMedia, RATIOS } from '../../src/core/media.js';

const site = JSON.parse(readFileSync(new URL('../../sites/mazixeff/site.json', import.meta.url), 'utf8'));
// Independiente de los medios de demo del sitio: todo sin src y los huecos de vídeo como vídeo.
for (const m of Object.values(site.media)) { m.src = ''; delete m.width; delete m.height; }
site.media.hero.type = 'video';
site.media['reviews.video'].type = 'video';
const content = { media: Object.fromEntries(Object.keys(site.media).map((k) => [k, `pista ${k}`])) };
content.media['menu.gastronomico'] = 'Pescado <entero> & brasas';
const UI = { 'ui.ph.photo': 'FOTO', 'ui.ph.video': 'VÍDEO', 'ui.ph.pending': 'Pendiente' };
const ctx = (s = site) => ({ site: s, content, locale: 'es', t: (k) => UI[k], asset: (p) => `../${p}` });
const withSrc = (key, m) => { const s = structuredClone(site); Object.assign(s.media[key], m); return s; };

const ALLOWED = new Set(['ph', 'media', ...RATIOS.map((r) => 'r-' + r.replace('/', '-')), 'f-top', 'f-center', 'f-bottom', 'span-tall', 'span-wide', 'span-big']);
const classes = (html) => [...String(html).matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/));

test('placeholder visible: FOTO, pista escapada, clave solo en data-key, aria-label', () => {
  const out = String(renderMedia(ctx(), 'menu.gastronomico'));
  assert.match(out, /^<figure class="ph r-4-3 f-center"/);
  assert.match(out, /data-placeholder="photo"/);
  assert.match(out, /role="img"/);
  assert.match(out, /aria-label="Pendiente: foto — Pescado &lt;entero&gt; &amp; brasas"/);
  assert.match(out, /<b>FOTO<\/b>/);
  assert.match(out, /data-key="menu\.gastronomico"/);
  assert.ok(!out.includes('<code'), 'la clave técnica no se muestra al visitante');
  assert.ok(!out.includes('style='));
});

test('placeholder decorativo: aria-hidden, sin role ni aria-label', () => {
  const out = String(renderMedia(ctx(), 'hero', { decorative: true }));
  assert.match(out, /aria-hidden="true"/);
  assert.ok(!/role=|aria-label=/.test(out));
});

test('placeholder de vídeo y span', () => {
  const out = String(renderMedia(ctx(), 'gallery.2'));
  assert.match(out, /data-placeholder="video"/);
  assert.match(out, /class="ph r-16-9 f-center span-wide"/);
  assert.match(out, /VÍDEO/);
});

test('con src: <img> lazy con width/height y alt; priority → eager + fetchpriority', () => {
  const s = withSrc('menu.gastronomico', { src: 'media/brasa.jpg', width: 1600, height: 1200 });
  const out = String(renderMedia(ctx(s), 'menu.gastronomico'));
  assert.match(out, /^<img /);
  assert.match(out, /src="\.\.\/media\/brasa\.jpg"/);
  assert.match(out, /loading="lazy"/);
  assert.match(out, /decoding="async"/);
  assert.match(out, /width="1600" height="1200"/);
  assert.match(out, /alt="Pescado &lt;entero&gt; &amp; brasas"/);
  const pri = String(renderMedia(ctx(s), 'menu.gastronomico', { priority: true }));
  assert.match(pri, /loading="eager"/);
  assert.match(pri, /fetchpriority="high"/);
});

test('vídeo autoplay: sin atributo autoplay (lo arranca el cliente según reduced-motion), loop y sin controls', () => {
  const s = withSrc('hero', { src: 'media/hero.mp4', poster: 'media/hero.jpg' });
  const out = String(renderMedia(ctx(s), 'hero', { autoplay: true }));
  assert.match(out, /^<video /);
  for (const a of [' muted', ' playsinline', 'preload="none"', 'poster="../media/hero.jpg"', ' data-autoplay', ' loop']) assert.ok(out.includes(a), a);
  assert.ok(!/ autoplay| controls/.test(out));
  assert.match(out, /<source src="\.\.\/media\/hero\.mp4" type="video\/mp4">/);
});

test('vídeo con captions → <track kind="captions">; sin autoplay lleva controls', () => {
  const s = withSrc('reviews.video', { src: 'media/r.mp4', captions: 'media/r.es.vtt' });
  const out = String(renderMedia(ctx(s), 'reviews.video'));
  assert.match(out, / controls/);
  assert.match(out, /<track kind="captions" src="\.\.\/media\/r\.es\.vtt" srclang="es" default>/);
});

test('solo se usan clases de la lista cerrada', () => {
  for (const key of Object.keys(site.media)) {
    for (const c of classes(renderMedia(ctx(), key))) {
      if (c.startsWith('ph-')) continue;
      assert.ok(ALLOWED.has(c), `${key}: clase ${c}`);
    }
  }
});
