import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tr, lookup, interpolate } from '../../src/lib/i18n.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const site = JSON.parse(read('sites/mazicheff/site.json'));

test('tr busca por ruta e interpola', () => {
  const d = { a: { b: 'Hola {name}', n: 3 }, list: [{ q: 'x' }] };
  assert.equal(tr(d, 'a.b', { name: 'Marcos' }), 'Hola Marcos');
  assert.equal(tr(d, 'a.n'), '3');
  assert.equal(tr(d, 'list.0.q'), 'x');
  assert.equal(tr(d, 'a.zz'), '⟦a.zz⟧');
  assert.equal(tr(d, 'a'), '⟦a⟧');
  assert.equal(interpolate('{x} {y}', { x: 1 }), '1 {y}');
  assert.equal(lookup(d, 'a.b.c'), undefined);
});

// El cliente pinta textos de content.client en el navegador: el «sin ⟦» del build no los ve.
test('cada clave client.comanda.* / whatsapp.* que usa el cliente existe en todos los idiomas', () => {
  const conf = read('src/client/modules/configurator.js');
  const pricing = read('src/lib/pricing.js');
  const keys = new Set([
    ...[...conf.matchAll(/tc\('([\w.]+)'/g)].map((m) => `comanda.${m[1]}`),
    ...[...pricing.matchAll(/\bt\('(\w+)'/g)].map((m) => `comanda.${m[1]}`),
    ...[...pricing.matchAll(/warnings\.push\('(\w+)'\)/g)].map((m) => m[1]).filter((w) => w !== 'custom').map((w) => `comanda.warn.${w}`),
    'comanda.warn.leadTime',
    'whatsapp.comanda',
    'whatsapp.custom',
  ]);
  assert.ok(keys.size > 15, [...keys].join(' '));
  for (const locale of site.site.locales) {
    const client = JSON.parse(read(`sites/mazicheff/content/${locale}.json`)).client;
    for (const k of keys) assert.equal(typeof lookup(client, k), 'string', `${locale}: client.${k}`);
  }
});
