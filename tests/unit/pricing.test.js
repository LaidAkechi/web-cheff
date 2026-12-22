import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { estimate, findMenu, fromPriceCents, priceTable, ticketLines } from '../../src/lib/pricing.js';

const site = JSON.parse(readFileSync(new URL('../../sites/mazixeff/site.json', import.meta.url), 'utf8'));

test('trabaja en céntimos enteros a partir de euros', () => {
  const e = estimate(site, { menu: 'gastronomico', guests: 6, zone: 'bcn', extras: [] });
  assert.equal(e.status, 'ok');
  assert.equal(e.perGuestCents, 14000);
  assert.equal(e.menuCents, 84000);
  assert.equal(e.totalCents, 84000);
  assert.equal(e.perPersonCents, 14000);
  assert.ok(Number.isInteger(e.totalCents));
});

test('mínimo por servicio de 240 €', () => {
  const e = estimate(site, { menu: 'temporada', guests: 2, zone: 'bcn' });
  assert.equal(e.subtotalCents, 20000);
  assert.equal(e.minimumApplied, true);
  assert.equal(e.totalCents, 24000);
  assert.ok(e.warnings.includes('minimum'));
  const gastro = estimate(site, { menu: 'gastronomico', guests: 2, zone: 'bcn' });
  assert.equal(gastro.totalCents, 28000);
  assert.equal(gastro.minimumApplied, false);
});

test('el mínimo no absorbe el desplazamiento', () => {
  const e = estimate(site, { menu: 'temporada', guests: 2, zone: 'coast' });
  assert.equal(e.zoneCents, 6000);
  assert.equal(e.totalCents, 24000 + 6000);
});

test('minGuests por menú: se factura el mínimo del menú', () => {
  const e = estimate(site, { menu: 'estrella', guests: 2, zone: 'bcn' });
  assert.equal(e.guests, 2);
  assert.equal(e.billedGuests, 4);
  assert.equal(e.menuCents, 72000);
  assert.ok(e.warnings.includes('minGuests'));
});

test('por debajo del mínimo global, 0 o vacío se ajusta a pricing.minGuests con aviso', () => {
  for (const guests of [1, 0, '']) {
    const e = estimate(site, { menu: 'gastronomico', guests, zone: 'bcn' });
    assert.equal(e.guests, 2, String(guests));
    assert.ok(e.warnings.includes('belowMin'), String(guests));
  }
});

test('más de 16 comensales → evento a medida', () => {
  assert.equal(estimate(site, { menu: 'gastronomico', guests: 16, zone: 'bcn' }).status, 'ok');
  const e = estimate(site, { menu: 'gastronomico', guests: 17, zone: 'bcn' });
  assert.equal(e.status, 'custom');
  assert.ok(e.warnings.includes('custom'));
});

test('zona con fee null → a consultar', () => {
  const e = estimate(site, { menu: 'gastronomico', guests: 6, zone: 'other' });
  assert.equal(e.status, 'quote');
  assert.equal(e.zoneCents, null);
  assert.equal(e.totalCents, 84000);
  assert.ok(e.warnings.includes('zoneQuote'));
});

test('suplementos de zona en céntimos', () => {
  assert.equal(estimate(site, { menu: 'gastronomico', guests: 6, zone: 'metro' }).zoneCents, 3000);
  assert.equal(estimate(site, { menu: 'gastronomico', guests: 6, zone: 'bcn' }).zoneCents, 0);
});

test('extras: pricePerGuest × comensales reales y flat fijo', () => {
  const e = estimate(site, { menu: 'gastronomico', guests: 6, zone: 'bcn', extras: ['wine', 'class', 'nope'] });
  assert.deepEqual(e.extras, [{ id: 'wine', cents: 3200 * 6 }, { id: 'class', cents: 9000 }]);
  assert.equal(e.totalCents, 84000 + 19200 + 9000);
});

test('extras se cuentan antes de aplicar el mínimo', () => {
  const e = estimate(site, { menu: 'temporada', guests: 2, zone: 'bcn', extras: ['wine'] });
  assert.equal(e.subtotalCents, 20000 + 6400);
  assert.equal(e.totalCents, 26400);
  assert.equal(e.minimumApplied, false);
});

test('aviso de camarero desde 10 comensales salvo que ya esté elegido', () => {
  assert.ok(!estimate(site, { menu: 'gastronomico', guests: 9, zone: 'bcn' }).warnings.includes('waiter'));
  assert.ok(estimate(site, { menu: 'gastronomico', guests: 10, zone: 'bcn' }).warnings.includes('waiter'));
  const w = estimate(site, { menu: 'gastronomico', guests: 10, zone: 'bcn', extras: ['waiter'] });
  assert.ok(!w.warnings.includes('waiter'));
  assert.deepEqual(w.extras, [{ id: 'waiter', cents: 14000 }]);
});

test('menú desconocido o entrada vacía usa los valores por defecto', () => {
  assert.equal(findMenu(site, 'nope').id, 'gastronomico');
  const e = estimate(site, {});
  assert.equal(e.menu, 'gastronomico');
  assert.equal(e.guests, 4);
  assert.equal(e.zone, 'bcn');
});

test('fromPriceCents y priceTable', () => {
  assert.equal(fromPriceCents(site), 10000);
  const t = priceTable(site, [2, 4], 'bcn');
  assert.equal(t.length, site.menus.length);
  const estrella = t.find((r) => r.menu === 'estrella');
  assert.equal(estrella.cells[0].billedGuests, 4);
  assert.equal(estrella.cells[0].totalCents, 72000);
  const medida = t.find((r) => r.menu === 'medida');
  assert.deepEqual(medida.cells.map((c) => [c.status, c.totalCents]), [['quote', null], ['quote', null]]);
});

test('menú a medida (pricePerGuest null) → quote sin total; los extras se siguen listando', () => {
  const e = estimate(site, { menu: 'medida', guests: 6, zone: 'metro', extras: ['wine'] });
  assert.equal(e.status, 'quote');
  assert.equal(e.menu, 'medida');
  assert.equal(e.perGuestCents, null);
  assert.equal(e.menuCents, null);
  assert.equal(e.totalCents, null);
  assert.equal(e.perPersonCents, null);
  assert.equal(e.minimumApplied, false);
  assert.equal(e.zoneCents, 3000);
  assert.deepEqual(e.extras, [{ id: 'wine', cents: 3200 * 6 }]);
  assert.ok(!e.warnings.includes('minimum'));
  const lines = ticketLines(e, { names: {}, t: (k) => k, money: String });
  assert.equal(lines[0].amount, 'quote');
  assert.deepEqual(lines.map((l) => l.id), ['menu', 'x-wine', 'zone']);
  assert.equal(estimate(site, { menu: 'medida', guests: 20, zone: 'bcn' }).status, 'custom');
});

test('ticketLines: menú, extras, ajuste al mínimo y zona', () => {
  const e = estimate(site, { menu: 'temporada', guests: 2, zone: 'other', extras: ['cocktails'] });
  const lines = ticketLines(e, { names: { menus: { temporada: 'Temporada' } }, t: (k, v) => `${k}${v ? JSON.stringify(v) : ''}`, money: (c) => String(c) });
  assert.deepEqual(lines.map((l) => l.id), ['menu', 'x-cocktails', 'min', 'zone']);
  assert.equal(lines[2].amount, String(24000 - 23600));
  assert.equal(lines[3].amount, 'quote');
});
