// Contraste WCAG 2.x de los tokens de site.json (dark y light) y de los colores fijos del CSS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const site = JSON.parse(readFileSync(new URL('../../sites/mazicheff/site.json', import.meta.url), 'utf8'));

export function luminance(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

const PAIRS = [
  ['--c-text', '--c-bg'],
  ['--c-text', '--c-surface'],
  ['--c-muted', '--c-bg'],
  ['--c-muted', '--c-surface'],
  ['--c-accent', '--c-bg'],
  ['--c-accent', '--c-surface'],
  ['--c-accent-ink', '--c-accent'],
  ['--c-accent-2', '--c-bg'],
  ['--c-accent-2', '--c-surface'],
  ['--c-olive', '--c-bg'],
  ['--c-olive', '--c-surface'],
];

test('fórmula WCAG: casos conocidos', () => {
  assert.equal(contrast('#000000', '#FFFFFF').toFixed(1), '21.0');
  assert.equal(contrast('#777777', '#FFFFFF').toFixed(2), '4.48');
  assert.equal(contrast('#fff', '#fff'), 1);
});

for (const mode of ['dark', 'light']) {
  test(`tokens ${mode}: pares de texto ≥ 4.5:1`, () => {
    const t = site.theme.tokens[mode];
    for (const [fg, bg] of PAIRS) {
      const r = contrast(t[fg], t[bg]);
      assert.ok(r >= 4.5, `${mode} ${fg} ${t[fg]} sobre ${bg} ${t[bg]} = ${r.toFixed(2)}`);
    }
  });
}

/** color-mix(in oklab, fg a%, transparent) compuesto sobre bg = mezcla alfa en sRGB. */
const over = (fg, a, bg) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(fg.slice(i, i + 2), 16) * a + parseInt(bg.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, '0')).join('');
const CONTROL = Number(/--c-control: color-mix\(in oklab, var\(--c-text\) (\d+)%/.exec(readFileSync(new URL('../../src/styles/02-tokens.css', import.meta.url), 'utf8'))[1]) / 100;

for (const mode of ['dark', 'light']) {
  test(`tokens ${mode}: borde de controles (--c-control) ≥ 3:1 junto a bg y surface (WCAG 1.4.11)`, () => {
    const t = site.theme.tokens[mode];
    for (const under of ['--c-bg', '--c-surface']) {
      const border = over(t['--c-text'], CONTROL, t[under]);
      for (const next of ['--c-bg', '--c-surface']) {
        const r = contrast(border, t[next]);
        assert.ok(r >= 3, `${mode} borde sobre ${under} junto a ${next} = ${r.toFixed(2)}`);
      }
    }
  });
}

test('colores fijos del CSS (ticket y cinta) ≥ 4.5:1', () => {
  assert.ok(contrast('#1E1A16', '#F4EEE3') >= 4.5); // tinta del ticket sobre papel (oscuro)
  assert.ok(contrast('#1E1A16', '#FFFDF8') >= 4.5); // papel (claro)
  assert.ok(contrast('#B4441A', '#F4EEE3') >= 3); // icono de acento en el ticket (no texto)
  assert.ok(contrast('#2A231C', '#E7D7B4') >= 4.5); // cinta de carrocero
});
