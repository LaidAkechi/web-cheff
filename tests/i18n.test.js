// tests/i18n.test.js — locale parity (key shape), no ⟦TODO⟧/empty strings, t() semantics, new-locale. Owner: devops.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { readJson } from '../src/core/load.js';
import { makeT, deepMerge, shapeDiff, findUntranslated, prefixStrings, keyShape, TODO_MARK } from '../src/core/i18n.js';
import { ROOT, FIXTURE, fixtureVariant } from './_helpers.js';

const instances = [
  ...readdirSync(join(ROOT, 'sites'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => join(ROOT, 'sites', d.name)),
  FIXTURE,
].filter((d) => existsSync(join(d, 'site.json')));

for (const dir of instances) {
  const name = dir.slice(ROOT.length + 1).replace(/\\/g, '/');
  const site = readJson(join(dir, 'site.json'));
  const def = site.site.defaultLocale;
  const file = (l) => join(dir, 'content', `${l}.json`);
  const existing = site.site.locales.filter((l) => existsSync(file(l)));

  for (const l of existing) {
    test(`${name}/${l}.json: sin «${TODO_MARK}», «⟦» ni strings vacíos`, () => {
      const bad = findUntranslated(readJson(file(l)));
      assert.deepEqual(bad.map((b) => b.path), [], `pendientes en ${l}.json:\n${bad.slice(0, 15).map((b) => `  ${b.path} = ${JSON.stringify(b.value)}`).join('\n')}`);
    });
    test(`${name}/${l}.json: las cifras de site.json escritas a mano en about.facts siguen al día`, () => {
      const facts = readJson(file(l)).about.facts.join(' ');
      const prices = site.menus.map((m) => m.pricePerGuest).filter((n) => n != null);
      const figures = [Math.min(...prices), Math.max(...prices), site.pricing.minimumSpend, ...site.zones.map((z) => z.fee).filter((f) => f > 0)];
      assert.deepEqual(figures.filter((n) => !new RegExp(`(^|\\D)${n}(\\D|$)`).test(facts)), [], 'cifras de site.json que no aparecen en about.facts');
    });
    if (l === def) continue;
    test(`${name}/${l}.json: misma forma de claves que ${def}.json`, () => {
      const { missing, extra } = shapeDiff(readJson(file(def)), readJson(file(l)));
      assert.deepEqual({ missing: missing.slice(0, 25), extra: extra.slice(0, 25) }, { missing: [], extra: [] });
    });
  }
}

test('t(): ruta con puntos, fallback al idioma por defecto, interpolación', () => {
  const t = makeT({ content: { a: { b: 'Hola {name}' }, n: 3 }, fallback: { only: 'def' } });
  assert.equal(t('a.b', { name: 'Ana' }), 'Hola Ana');
  assert.equal(t('only'), 'def');
  assert.equal(t('n'), '3');
  assert.equal(t('nope.x'), '⟦nope.x⟧');
});

test('t(): en strict lanza error si falta la clave', () => {
  const t = makeT({ content: {}, fallback: {}, strict: true, locale: 'xx' });
  assert.throws(() => t('missing.key'), /missing key "missing\.key"/);
});

test('deepMerge: objetos en profundidad, arrays reemplazan, sin mutar', () => {
  const base = { meta: { title: 'A', description: 'D' }, list: [1, 2], hero: { title: 'H', lead: 'L' } };
  const out = deepMerge(base, { meta: { title: 'B' }, list: [3], hero: { lead: 'L2' } });
  assert.deepEqual(out, { meta: { title: 'B', description: 'D' }, list: [3], hero: { title: 'H', lead: 'L2' } });
  assert.equal(base.meta.title, 'A');
});

test('keyShape/shapeDiff detectan claves que faltan o sobran', () => {
  assert.deepEqual(keyShape({ a: { b: 1 }, c: [{ d: 1 }] }), ['a.b', 'c.0.d']);
  assert.deepEqual(shapeDiff({ a: 1, b: { c: 1 } }, { a: 1, b: {}, x: 2 }), { missing: ['b.c'], extra: ['b{}', 'x'] });
});

test('prefixStrings marca cada string y es idempotente', () => {
  const once = prefixStrings({ a: 'x', b: ['y', { c: 'z' }], n: 1 });
  assert.deepEqual(once, { a: `${TODO_MARK} x`, b: [`${TODO_MARK} y`, { c: `${TODO_MARK} z` }], n: 1 });
  assert.deepEqual(prefixStrings(once), once);
  assert.equal(findUntranslated(once).length, 3);
});

test('new-locale: crea <code>.json con ⟦TODO⟧ y lo añade a site.locales', () => {
  const dir = fixtureVariant();
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts', 'new-locale.js'), 'de', '--site', dir, '--name', 'Deutsch'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const site = JSON.parse(readFileSync(join(dir, 'site.json'), 'utf8'));
  assert.ok(site.site.locales.includes('de'));
  assert.equal(site.site.localeNames.de, 'Deutsch');
  const de = readJson(join(dir, 'content', 'de.json'));
  assert.ok(de.meta.title.startsWith(TODO_MARK));
  assert.deepEqual(shapeDiff(readJson(join(dir, 'content', 'en.json')), de), { missing: [], extra: [] });
  assert.ok(findUntranslated(de).length > 10);
});
