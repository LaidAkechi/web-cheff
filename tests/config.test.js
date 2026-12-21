// tests/config.test.js — site.json + content schema (validate.js) for every instance + one negative case per rule. Owner: devops.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadSite, loadEngine, engineDir } from '../src/core/load.js';
import { validateSite, COOKIE_PROVIDERS } from '../src/core/validate.js';
import { ROOT, FIXTURE } from './_helpers.js';

const instances = [
  ...readdirSync(join(ROOT, 'sites'), { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(ROOT, 'sites', d.name, 'site.json')))
    .map((d) => join(ROOT, 'sites', d.name)),
  FIXTURE,
];

for (const dir of instances) {
  test(`${dir.slice(ROOT.length + 1).replace(/\\/g, '/')}: site.json y contenido válidos`, async () => {
    const loaded = loadSite(dir);
    const { registry } = await loadEngine(engineDir({ root: ROOT, siteDir: dir, site: loaded.site }));
    assert.deepEqual(validateSite(loaded.site, loaded.contents, registry).errors, []);
  });
}

// ---- negative cases on the fixture (deterministic, independent of Mazicheff)
const base = loadSite(FIXTURE);
const { registry: reg } = await loadEngine(engineDir({ root: ROOT, siteDir: FIXTURE, site: base.site }));
const check = (mutate, { strict = false } = {}) => {
  const site = structuredClone(base.site);
  const contents = structuredClone(base.contents);
  mutate(site, contents);
  return validateSite(site, contents, reg, { strict }).errors.join('\n');
};

test('fixture válido sin errores', () => assert.equal(check(() => {}), ''));

const cases = [
  ['whatsapp con +', (s) => (s.contact.whatsapp = '+44 1234 567890'), /whatsapp/],
  ['whatsapp con letras', (s) => (s.contact.whatsapp = '4412345abc'), /whatsapp/],
  ['locales sin default', (s) => (s.site.locales = ['fr']), /defaultLocale/],
  ['url con barra final', (s) => (s.site.url = 'https://mini.example/'), /site\.url/],
  ['url http', (s) => (s.site.url = 'http://mini.example'), /site\.url/],
  ['openingHours con otro formato', (s) => (s.contact.openingHours = ['9-18h']), /openingHours/],
  ['sección inexistente', (s) => s.sections.push({ id: 'nope', enabled: true }), /"nope" no existe en el registro/],
  ['sección duplicada', (s) => s.sections.push({ id: 'faq', enabled: true }), /duplicado/],
  ['ratio fuera de lista', (s) => (s.media['intro.photo'].ratio = '5/4'), /ratio/],
  ['focal fuera de lista', (s) => (s.media['intro.photo'].focal = 'left'), /focal/],
  ['span fuera de lista', (s) => (s.media['intro.photo'].span = 'huge'), /span/],
  ['tipo de media', (s) => (s.media['intro.photo'].type = 'gif'), /type/],
  ['landing con zona inexistente', (s) => (s.landings[0].zone = 'mars'), /zone "mars"/],
  ['landing con sección fuera de sections', (s) => s.landings[0].sections.push('ghost'), /ghost/],
  ['landing slug inválido', (s) => (s.landings[0].slug = 'Down Town'), /slug/],
  ['landing slug = idioma', (s) => (s.landings[0].slug = 'fr'), /reservada/],
  ['landing ogImage absoluta', (s) => (s.landings[0].ogImage = '/og.jpg'), /ogImage/],
  ['defaultMenu inexistente', (s) => (s.pricing.defaultMenu = 'pizza'), /defaultMenu/],
  ['defaultGuests fuera de rango', (s) => (s.pricing.defaultGuests = 99), /defaultGuests/],
  ['extra con dos precios', (s) => (s.extras[0].flat = 10), /uno solo/],
  ['zona con fee negativo', (s) => (s.zones[0].fee = -1), /fee/],
  ['zona con areaServed no lista', (s) => (s.zones[0].areaServed = 'Islington, Camden'), /areaServed/],
  ['ocasión con menú inexistente', (s) => (s.occasions = [{ id: 'x', menu: 'pizza' }]), /pizza/],
  ['rating con demo', (s) => (s.seo.includeRatingSchema = true), /includeRatingSchema/],
  ['aiCrawlers inválido', (s) => (s.seo.aiCrawlers = 'maybe'), /aiCrawlers/],
  ['analytics desconocido', (s) => (s.analytics.provider = 'ga'), /analytics\.provider/],
  ['tokens dark/light distintos', (s) => (s.theme.tokens.dark['--c-extra'] = '#000'), /mismos tokens/],
  ['token con ;', (s) => (s.theme.tokens.dark['--c-bg'] = 'red;}body{x:1'), /valor inválido/],
  ['src absoluto', (s) => Object.assign(s.media['intro.photo'], { src: '/etc/x.jpg', width: 1, height: 1 }), /ruta relativa/],
  ['foto con src sin dimensiones', (s) => (s.media['intro.photo'].src = 'media/x.jpg'), /width y height/],
  ['ninguna sección activa', (s) => s.sections.forEach((x) => (x.enabled = false)), /ninguna sección activa/],
  ['contenido: title fuera de longitud', (s, c) => (c.en.meta.title = 'x'.repeat(61)), /en\.json: meta\.title tiene 61/],
  ['contenido: description fuera de longitud', (s, c) => (c.fr.meta.description = 'corta'), /fr\.json: meta\.description tiene 5/],
  ['contenido: landing con title repetido', (s, c) => (c.en.landings.downtown.meta.title = c.en.meta.title), /repite otro título/],
  ['contenido: faq.items sin respuesta', (s, c) => delete c.en.faq.items[0].a, /faq\.items\[0\] necesita q y a/],
  ['contenido: menú sin nombre', (s, c) => delete c.fr.menus.items.cake.name, /fr\.json: falta menus\.items\.cake\.name/],
  ['contenido: falta la pista de un medio', (s, c) => delete c.en.media['intro.photo'], /falta media\["intro\.photo"\]/],
  ['contenido: falta una plantilla de WhatsApp', (s, c) => delete c.en.client.whatsapp.comanda, /client\.whatsapp\.comanda/],
  ['contenido: about.facts con objetos', (s, c) => (c.en.about.facts = [{ label: 'a', value: 'b' }]), /about\.facts/],
  ['sin legalEntity', (s) => delete s.legalEntity, /falta el bloque "legalEntity"/],
  ['legalEntity sin taxId', (s) => delete s.legalEntity.taxId, /legalEntity\.taxId/],
  ['legalEntity con email inválido', (s) => (s.legalEntity.email = 'nope'), /legalEntity\.email/],
  ['page slug = landing', (s) => (s.pages[0].slug = 'downtown'), /choca con una landing/],
  ['page slug duplicado', (s) => s.pages.push({ ...s.pages[0] }), /repetido/],
  ['page slug = idioma', (s) => (s.pages[0].slug = 'fr'), /reservada/],
  ['page de tipo desconocido', (s) => (s.pages[0].type = 'blog'), /type debe ser legal/],
  ['contenido: falta legalPages.<key>', (s, c) => delete c.fr.legalPages, /fr\.json: falta legalPages\.legalNotice\.title/],
  ['contenido: legal meta.title repetido', (s, c) => (c.en.legalPages.legalNotice.meta.title = c.en.meta.title), /legalPages\.legalNotice\.meta\.title repite/],
];
for (const [name, mutate, re] of cases) {
  test(`rechaza: ${name}`, () => assert.match(check(mutate), re));
}

test('--strict: demo, verified:false, medios sin src y legalEntity de ejemplo son errores', () => {
  const e = check((s) => Object.assign(s.legalEntity, { name: 'Ada Baker (EJEMPLO)', taxId: '00000000T' }), { strict: true });
  for (const re of [/demo:true/, /verified:false/, /sin src \(placeholder\)/, /legalEntity contiene datos de ejemplo/]) assert.match(e, re);
  assert.match(check((s) => (s.legalEntity.taxId = '00000000T'), { strict: true }), /legalEntity contiene datos de ejemplo/);
  assert.doesNotMatch(check((s) => (s.legalEntity.taxId = '00000000T')), /legalEntity/, 'sin --strict no es error');
});

test('menú con pricePerGuest null (a medida) es válido; exige menus.onRequest en el contenido', () => {
  const e = check((s) => s.menus.push({ id: 'custom', pricePerGuest: null }));
  assert.doesNotMatch(e, /pricePerGuest/);
  assert.match(e, /falta menus\.onRequest/);
});

test('analítica con cookies exige banner (v2): error explicativo', () => {
  COOKIE_PROVIDERS.push('plausible');
  try {
    assert.match(check((s) => (s.analytics = { provider: 'plausible', domain: 'mini.example' })), /usa cookies: exige un banner/);
  } finally {
    COOKIE_PROVIDERS.pop();
  }
  assert.equal(check((s) => (s.analytics = { provider: 'plausible', domain: 'mini.example' })), '', 'plausible no usa cookies');
});
