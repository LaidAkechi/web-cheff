import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { estimate, findMenu, fromPriceCents, priceTable, ticketLines } from '../../src/lib/pricing.js';

const site = JSON.parse(readFileSync(new URL('../../sites/mazicheff/site.json', import.meta.url), 'utf8'));

test('trabaja en céntimos enteros a partir de euros', () => {
  const e = estimate(site, { menu: 'brasa', guests: 6, zone: 'bcn', extras: [] });
  assert.equal(e.status, 'ok');
  assert.equal(e.perGuestCents, 8500);
  assert.equal(e.menuCents, 51000);
  assert.equal(e.totalCents, 51000);
  assert.equal(e.perPersonCents, 8500);
  assert.ok(Number.isInteger(e.totalCents));
});

test('mínimo por servicio de 240 €', () => {
  const e = estimate(site, { menu: 'mercado', guests: 2, zone: 'bcn' });
  assert.equal(e.subtotalCents, 13000);
  assert.equal(e.minimumApplied, true);
  assert.equal(e.totalCents, 24000);
  assert.ok(e.warnings.includes('minimum'));
  const autor = estimate(site, { menu: 'autor', guests: 2, zone: 'bcn' });
  assert.equal(autor.totalCents, 24000);
  assert.equal(autor.minimumApplied, false);
});

test('el mínimo no absorbe el desplazamiento', () => {
  const e = estimate(site, { menu: 'mercado', guests: 2, zone: 'coast' });
  assert.equal(e.zoneCents, 6000);
  assert.equal(e.totalCents, 24000 + 6000);
});

test('minGuests por menú: se factura el mínimo del menú', () => {
  const e = estimate(site, { menu: 'brasa', guests: 2, zone: 'bcn' });
  assert.equal(e.guests, 2);
  assert.equal(e.billedGuests, 4);
  assert.equal(e.menuCents, 34000);
  assert.ok(e.warnings.includes('minGuests'));
});

test('por debajo del mínimo global, 0 o vacío se ajusta a pricing.minGuests con aviso', () => {
  for (const guests of [1, 0, '']) {
    const e = estimate(site, { menu: 'autor', guests, zone: 'bcn' });
    assert.equal(e.guests, 2, String(guests));
    assert.ok(e.warnings.includes('belowMin'), String(guests));
  }
});

test('más de 16 comensales → evento a medida', () => {
  assert.equal(estimate(site, { menu: 'brasa', guests: 16, zone: 'bcn' }).status, 'ok');
  const e = estimate(site, { menu: 'brasa', guests: 17, zone: 'bcn' });
  assert.equal(e.status, 'custom');
  assert.ok(e.warnings.includes('custom'));
});

test('zona con fee null → a consultar', () => {
  const e = estimate(site, { menu: 'brasa', guests: 6, zone: 'other' });
  assert.equal(e.status, 'quote');
  assert.equal(e.zoneCents, null);
  assert.equal(e.totalCents, 51000);
  assert.ok(e.warnings.includes('zoneQuote'));
});

test('suplementos de zona en céntimos', () => {
  assert.equal(estimate(site, { menu: 'brasa', guests: 6, zone: 'metro' }).zoneCents, 3000);
  assert.equal(estimate(site, { menu: 'brasa', guests: 6, zone: 'bcn' }).zoneCents, 0);
});

test('extras: pricePerGuest × comensales reales y flat fijo', () => {
  const e = estimate(site, { menu: 'brasa', guests: 6, zone: 'bcn', extras: ['wine', 'class', 'nope'] });
  assert.deepEqual(e.extras, [{ id: 'wine', cents: 3200 * 6 }, { id: 'class', cents: 9000 }]);
  assert.equal(e.totalCents, 51000 + 19200 + 9000);
});

test('extras se cuentan antes de aplicar el mínimo', () => {
  const e = estimate(site, { menu: 'mercado', guests: 2, zone: 'bcn', extras: ['wine'] });
  assert.equal(e.subtotalCents, 13000 + 6400);
  assert.equal(e.totalCents, 24000);
});

test('aviso de camarero desde 10 comensales salvo que ya esté elegido', () => {
  assert.ok(!estimate(site, { menu: 'brasa', guests: 9, zone: 'bcn' }).warnings.includes('waiter'));
  assert.ok(estimate(site, { menu: 'brasa', guests: 10, zone: 'bcn' }).warnings.includes('waiter'));
  const w = estimate(site, { menu: 'brasa', guests: 10, zone: 'bcn', extras: ['waiter'] });
  assert.ok(!w.warnings.includes('waiter'));
  assert.deepEqual(w.extras, [{ id: 'waiter', cents: 14000 }]);
});

test('menú desconocido o entrada vacía usa los valores por defecto', () => {
  assert.equal(findMenu(site, 'nope').id, 'brasa');
  const e = estimate(site, {});
  assert.equal(e.menu, 'brasa');
  assert.equal(e.guests, 4);
  assert.equal(e.zone, 'bcn');
});

test('fromPriceCents y priceTable', () => {
  assert.equal(fromPriceCents(site), 6500);
  const t = priceTable(site, [2, 4], 'bcn');
  assert.equal(t.length, site.menus.length);
  const brasa = t.find((r) => r.menu === 'brasa');
  assert.equal(brasa.cells[0].billedGuests, 4);
  assert.equal(brasa.cells[0].totalCents, 34000);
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
  const e = estimate(site, { menu: 'mercado', guests: 2, zone: 'other', extras: ['cocktails'] });
  const lines = ticketLines(e, { names: { menus: { mercado: 'Mercado' } }, t: (k, v) => `${k}${v ? JSON.stringify(v) : ''}`, money: (c) => String(c) });
  assert.deepEqual(lines.map((l) => l.id), ['menu', 'x-cocktails', 'min', 'zone']);
  assert.equal(lines[2].amount, String(24000 - 16600));
  assert.equal(lines[3].amount, 'quote');
});
