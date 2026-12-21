import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatMoney, formatNumber, formatDateShort, isoPlusDays } from '../../src/lib/format.js';

const norm = (s) => s.replace(/[\u00A0\u202F]/g, ' ');

test('formatMoney sin decimales si son euros redondos', () => {
  assert.equal(norm(formatMoney(24000, 'es', 'EUR')), '240 €');
  assert.equal(norm(formatMoney(6550, 'es', 'EUR')), '65,50 €');
  assert.equal(formatMoney(24000, 'en', 'EUR'), '€240');
  assert.match(norm(formatMoney(123400, 'ca', 'EUR')), /1\.?234 €/);
});

test('formatNumber con separador del idioma', () => {
  assert.equal(formatNumber(4.9, 'es', 1), '4,9');
  assert.equal(formatNumber(850, 'en'), '850');
});

test('formatDateShort valida y formatea', () => {
  assert.equal(formatDateShort('2026-02-30', 'es'), '');
  assert.equal(formatDateShort('', 'es'), '');
  assert.match(formatDateShort('2026-03-14', 'es'), /14\/3/);
});

test('isoPlusDays suma días en hora local', () => {
  assert.equal(isoPlusDays(new Date(2026, 11, 30), 3), '2027-01-02');
  assert.equal(isoPlusDays(new Date(2026, 0, 5), 0), '2026-01-05');
});
