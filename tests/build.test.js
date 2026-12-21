// tests/build.test.js — determinism, budgets, SEO files, landings, variants (strict, fallback, analytics, target file). Owner: devops.
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { sha256, gzipSize } from '../src/core/assets.js';
import { AI_CRAWLERS } from '../src/core/seo.js';
import { buildTo, readDist, fixtureVariant, tags, scripts, undefinedVars, FIXTURE, SITE } from './_helpers.js';

const targets = [
  ['fixture mini-site', FIXTURE],
  ['sites/mazicheff', SITE],
];

for (const [name, siteDir] of targets) {
  describe(`build · ${name}`, () => {
    let a, b, site;
    const read = (f) => readFileSync(join(a.outDir, f), 'utf8');
    before(async () => {
      a = await buildTo(siteDir);
      b = await buildTo(siteDir);
      site = a.site;
    });

    it('determinista: dos builds producen los mismos ficheros y hashes', () => {
      assert.deepEqual(a.files, b.files);
      assert.deepEqual(a.assets, b.assets);
      for (const f of a.files) assert.equal(sha256(readFileSync(join(a.outDir, f))), sha256(readFileSync(join(b.outDir, f))), f);
    });

    it('assets con hash de contenido de 8 caracteres', () => {
      assert.match(a.assets.css, /^assets\/app\.[0-9a-f]{8}\.css$/);
      assert.match(a.assets.js, /^assets\/app\.[0-9a-f]{8}\.js$/);
      assert.match(a.assets.theme, /^assets\/theme-init\.[0-9a-f]{8}\.js$/);
      assert.equal(a.assets.css.slice(11, 19), sha256(read(a.assets.css)).slice(0, 8));
    });

    it('presupuestos gzip de site.budgets', () => {
      const bud = site.budgets || {};
      const over = [];
      for (const p of a.pages) {
        const gz = gzipSize(read(p.file));
        if (bud.htmlKb && gz > bud.htmlKb * 1024) over.push(`${p.file} ${gz} B > ${bud.htmlKb} KB`);
      }
      if (bud.cssKb && gzipSize(read(a.assets.css)) > bud.cssKb * 1024) over.push(`CSS ${gzipSize(read(a.assets.css))} B > ${bud.cssKb} KB`);
      if (bud.jsKb && gzipSize(read(a.assets.js)) > bud.jsKb * 1024) over.push(`JS ${gzipSize(read(a.assets.js))} B > ${bud.jsKb} KB`);
      if (bud.fontsKb && a.sizes.fonts > bud.fontsKb * 1024) over.push(`fuentes ${a.sizes.fonts} B > ${bud.fontsKb} KB`);
      assert.ok(Buffer.byteLength(read(a.assets.theme)) <= 400, 'theme-init.js ≤ 400 B');
      assert.deepEqual(over, []);
    });

    it('variables CSS usadas (sin fallback) están definidas', () => {
      assert.deepEqual(undefinedVars(read(a.assets.css)), []);
    });

    it('CSS: tokens en @layer tokens al final, fuentes referenciadas existen', () => {
      const css = read(a.assets.css);
      assert.match(css, /@layer tokens\{:root,\[data-theme=(dark|light)\]\{/);
      for (const m of css.matchAll(/url\(\s*["']?(fonts\/[^"')]+)/g)) {
        if (!existsSync(join(a.outDir, 'assets', m[1]))) assert.ok(a.warnings.some((w) => w.includes(m[1])), `falta ${m[1]} sin aviso`);
      }
    });

    it('sitemap.xml: todas las páginas con xhtml:link alternates', () => {
      const xml = read('sitemap.xml');
      const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
      const expected = a.pages.filter((p) => p.type !== '404').map((p) => p.canonical);
      assert.deepEqual([...locs].sort(), [...expected].sort());
      const perUrl = site.site.locales.length + 1;
      assert.equal((xml.match(/<xhtml:link /g) || []).length, locs.length * perUrl);
      assert.match(xml, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/);
    });

    it('robots.txt según demo / aiCrawlers', () => {
      const txt = read('robots.txt');
      if (site.demo) assert.match(txt, /User-agent: \*\nDisallow: \/\n/);
      else {
        assert.match(txt, /Sitemap: https:\/\//);
        for (const bot of AI_CRAWLERS) assert.match(txt, new RegExp(`User-agent: ${bot}\\n${site.seo?.aiCrawlers === 'block' ? 'Disallow' : 'Allow'}: /`));
      }
    });

    it('llms.txt y llms-full.txt generados desde el contenido', () => {
      const llms = read('llms.txt');
      const full = read('llms-full.txt');
      assert.match(llms, new RegExp(`^# ${site.site.brand}`));
      assert.match(llms, /^> .+/m);
      for (const m of site.menus.filter((x) => x.pricePerGuest != null)) assert.ok(llms.includes(String(m.pricePerGuest)), `precio de ${m.id} en llms.txt`);
      for (const pg of site.pages || []) assert.ok(!full.includes(`/${pg.slug}/`), `la página legal ${pg.slug} no entra en llms`);
      assert.match(llms, new RegExp(`wa\\.me/${site.contact.whatsapp}`));
      assert.ok(full.split('\n').filter((l) => l.startsWith('## ')).length >= site.site.locales.length);
      for (const txt of [llms, full]) {
        assert.ok(!/undefined|\[object Object\]|⟦|NaN|null/.test(txt), 'texto roto en llms');
        assert.ok(!/\*[^*\n]+\*/.test(txt.replace(/\*\*/g, '')), '*énfasis* sin quitar en llms');
        for (const z of site.zones) for (const place of z.areaServed || []) assert.ok(txt.includes(place), `${place} (zones.${z.id}.areaServed) no está en llms`);
        if (!site.contact.address.showStreet && site.contact.address.street) assert.ok(!txt.includes(site.contact.address.street), 'calle en llms');
      }
    });

    it('landings en /<slug>/ y /<locale>/<slug>/ con ctx.page de la landing', () => {
      for (const l of site.landings || []) {
        for (const loc of site.site.locales) {
          const land = read(`${loc === site.site.defaultLocale ? '' : loc + '/'}${l.slug}/index.html`);
          const data = JSON.parse(/<script type="application\/json" id="site-data">([\s\S]*?)<\/script>/.exec(land)[1]);
          assert.deepEqual(data.page, { type: 'landing', slug: l.slug, zone: l.zone ?? null });
        }
      }
    });

    it('_headers, 404.html, favicon y fuentes copiados', () => {
      for (const f of ['_headers', '404.html', 'robots.txt', 'sitemap.xml']) assert.ok(existsSync(join(a.outDir, f)), f);
      assert.match(read('_headers'), /Content-Security-Policy: default-src 'none'/);
    });
  });
}

describe('variantes del fixture', () => {
  it('--strict falla con demo:true y placeholders', async () => {
    await assert.rejects(buildTo(FIXTURE, { strict: true }), /demo:true|placeholder/);
  });

  it('falta un content/<locale>.json → respaldo con aviso; en --strict, error', async () => {
    const dir = fixtureVariant((s) => s, { removeLocale: 'fr' });
    const r = await buildTo(dir);
    assert.ok(r.warnings.some((w) => /content\/fr\.json/.test(w)));
    assert.ok(existsSync(join(r.outDir, 'fr', 'index.html')));
    await assert.rejects(buildTo(dir, { strict: true }), /fr\.json/);
  });

  it('demo:false + aiCrawlers:block → robots con bots bloqueados, sitemap e index', async () => {
    const dir = fixtureVariant((s) => ({ ...s, demo: false, seo: { ...s.seo, aiCrawlers: 'block' } }));
    const r = await buildTo(dir);
    const robots = readFileSync(join(r.outDir, 'robots.txt'), 'utf8');
    for (const bot of AI_CRAWLERS) assert.match(robots, new RegExp(`User-agent: ${bot}\\nDisallow: /`));
    assert.match(robots, /User-agent: \*\nAllow: \//);
    assert.match(robots, /Sitemap: https:\/\/mini\.example\/sitemap\.xml/);
    const html = readFileSync(join(r.outDir, 'index.html'), 'utf8');
    assert.match(html, /<meta name="robots" content="index, follow/);
  });

  it('aiCrawlers:allow → Allow explícito para cada bot', async () => {
    const dir = fixtureVariant((s) => ({ ...s, demo: false, seo: { ...s.seo, aiCrawlers: 'allow' } }));
    const robots = readFileSync(join((await buildTo(dir)).outDir, 'robots.txt'), 'utf8');
    for (const bot of AI_CRAWLERS) assert.match(robots, new RegExp(`User-agent: ${bot}\\nAllow: /`));
  });

  it('AggregateRating solo con demo:false + verified:true + includeRatingSchema', async () => {
    const dir = fixtureVariant((s) => ({ ...s, demo: false, verified: true, seo: { ...s.seo, includeRatingSchema: true }, reviews: { rating: 4.8, count: 20 } }));
    const html = readFileSync(join((await buildTo(dir)).outDir, 'index.html'), 'utf8');
    assert.match(html, /"aggregateRating":\{"@type":"AggregateRating"/);
  });

  it('analytics plausible → script externo + dominio en CSP (meta y _headers)', async () => {
    const dir = fixtureVariant((s) => ({ ...s, analytics: { provider: 'plausible', domain: 'mini.example' } }));
    const r = await buildTo(dir);
    const html = readFileSync(join(r.outDir, 'index.html'), 'utf8');
    assert.match(html, /<script defer src="https:\/\/plausible\.io\/js\/script\.js" data-domain="mini\.example"><\/script>/);
    const csp = tags(html, 'meta').find((m) => m.attrs['http-equiv'] === 'Content-Security-Policy').attrs.content;
    assert.match(csp, /script-src 'self' https:\/\/plausible\.io/);
    assert.match(csp, /connect-src https:\/\/plausible\.io/);
    assert.match(readFileSync(join(r.outDir, '_headers'), 'utf8'), /script-src 'self' https:\/\/plausible\.io/);
  });

  it('analytics none → ningún script de terceros', async () => {
    const r = await buildTo(FIXTURE);
    for (const p of readDist(r.outDir).pages) assert.ok(!/<script[^>]+src="https?:/.test(p.html), p.file);
  });

  it('--target file: enlaces a carpetas terminan en index.html', async () => {
    const r = await buildTo(FIXTURE, { target: 'file' });
    const html = readFileSync(join(r.outDir, 'fr', 'index.html'), 'utf8');
    const langs = tags(html, 'a').filter((x) => x.attrs.hreflang).map((x) => x.attrs.href);
    assert.deepEqual(langs.sort(), ['../index.html', 'index.html'].sort());
  });

  it('og:image (seo.ogImage y landings[].ogImage) con medidas y alt; el 404 sin og:url', async () => {
    const dir = fixtureVariant((s) => {
      s.seo.ogImage = 'favicon.svg';
      s.landings[0].ogImage = 'favicon.svg?landing';
      return s;
    });
    await assert.rejects(buildTo(dir), /landings\.downtown\.ogImage/); // validate: ruta dentro de dist
    const ok = fixtureVariant((s) => ((s.seo.ogImage = 'favicon.svg'), s));
    const r = await buildTo(ok);
    const meta = (f) => Object.fromEntries(tags(readFileSync(join(r.outDir, f), 'utf8'), 'meta').filter((m) => m.attrs.property).map((m) => [m.attrs.property, m.attrs.content]));
    const home = meta('index.html');
    assert.equal(home['og:image'], 'https://mini.example/favicon.svg');
    assert.deepEqual([home['og:image:width'], home['og:image:height'], home['og:image:alt']], ['1200', '630', home['og:title']]);
    assert.ok(!('og:url' in meta('404.html')));
    await assert.rejects(buildTo(fixtureVariant((s) => ((s.seo.ogImage = 'media/missing.jpg'), s))), /imagen OG/);
  });

  it('landing con zona: Service.areaServed solo de esa zona, una City por municipio', async () => {
    const r = await buildTo(FIXTURE);
    const ld = JSON.parse(scripts(readFileSync(join(r.outDir, 'downtown', 'index.html'), 'utf8')).find((s) => s.attrs.type === 'application/ld+json').body)['@graph'];
    assert.deepEqual(ld.find((n) => n['@type'] === 'Service').areaServed, [{ '@type': 'City', name: 'Islington' }, { '@type': 'City', name: 'Camden' }]);
    const hours = ld.find((n) => n['@id'].endsWith('#business')).contactPoint.hoursAvailable[0];
    assert.deepEqual(hours.dayOfWeek, ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
  });

  it('calle visible solo con showStreet:true', async () => {
    const dir = fixtureVariant((s) => ({ ...s, contact: { ...s.contact, address: { ...s.contact.address, showStreet: true } } }));
    const html = readFileSync(join((await buildTo(dir)).outDir, 'index.html'), 'utf8');
    assert.match(html, /"streetAddress":"Fixture Street 99"/);
  });

  it('--out peligroso se rechaza', async () => {
    await assert.rejects(buildTo(FIXTURE, { outDir: join(FIXTURE, '..', '..', '..') }), /no es un directorio de salida seguro/);
  });
});
