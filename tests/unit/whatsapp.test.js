import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMessage, waLink, refCode } from '../../src/lib/whatsapp.js';

test('buildMessage rellena variables y quita líneas con variables vacías', () => {
  const tpl = 'Hola {chef}\n• Extras: {extras}\n• Total: {total}\n\nRef: {ref}';
  assert.equal(buildMessage(tpl, { chef: 'Marcos', extras: '', total: '702 €', ref: 'W-BRASA-6' }), 'Hola Marcos\n• Total: 702 €\n\nRef: W-BRASA-6');
  assert.equal(buildMessage('{a} y {b}', { a: 1, b: 0 }), '1 y 0');
});

test('waLink deja solo dígitos y codifica el texto', () => {
  const url = waLink('+34 600 000 000', 'Hola & adiós\n¿10 € / pers.? #1');
  assert.ok(url.startsWith('https://wa.me/34600000000?text='));
  const text = new URL(url).searchParams.get('text');
  assert.equal(text, 'Hola & adiós\n¿10 € / pers.? #1');
  assert.ok(!url.includes(' '));
  assert.ok(url.includes('%0A'));
  assert.equal(waLink('34600000000'), 'https://wa.me/34600000000');
});

test('refCode: menú, comensales y origen de la landing', () => {
  assert.equal(refCode({ menu: 'brasa', guests: 8 }), 'W-BRASA-8');
  assert.equal(refCode({ menu: 'brasa', guests: 8, origin: 'sitges' }), 'W-BRASA-8-SITGES');
  assert.equal(refCode({ source: 'hero' }), 'W-HERO');
  assert.equal(refCode({ source: 'hero', origin: 'empresas' }), 'W-HERO-EMPRESAS');
  assert.equal(refCode({}), 'W-WEB');
  assert.equal(refCode({ menu: 'menú a médida', guests: 4 }), 'W-MENUAMEDIDA-4');
});
