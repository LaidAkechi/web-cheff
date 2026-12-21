// tests/html.test.js — structural/a11y/SEO/CSP checks over a dist built in a temp dir. Owner: devops.
// Runs on the fixture and on Mazicheff.
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { buildTo, readDist, tags, scripts, textOf, decode, stripScripts, resolveHref, FIXTURE, SITE, ROOT } from './_helpers.js';
import { loadHeadersConfig, cspString, analyticsInfo } from '../src/core/csp.js';

const targets = [
  ['fixture mini-site', FIXTURE],
  ['sites/mazicheff', SITE],
];
const EMPH = /\*[^*\n]+\*/; // *énfasis* of headlines must never reach plain-text outputs
const ldOf = (html) => JSON.parse(scripts(html).find((s) => s.attrs.type === 'application/ld+json').body)['@graph'];

for (const [name, siteDir] of targets) {
  describe(`HTML · ${name}`, () => {
    let r, dist, site, contentPages, all;
    const byFile = new Map();
    before(async () => {
      r = await buildTo(siteDir);
      dist = readDist(r.outDir);
      site = r.site;
      all = dist.pages;
      for (const p of all) byFile.set(p.file, p);
      contentPages = all.filter((p) => p.file !== '404.html');
    });

    const each = (fn) => {
      const errors = [];
      for (const p of all) {
        try {
          fn(p);
        } catch (e) {
          errors.push(`${p.file}: ${e.message}`);
        }
      }
      assert.deepEqual(errors, []);
    };

    it('genera home + landings + pages[] por idioma y 404.html', () => {
      const expected = site.site.locales.length * (1 + (site.landings || []).length + (site.pages || []).length) + 1;
      assert.equal(all.length, expected);
      assert.ok(byFile.has('index.html') && byFile.has('404.html'));
    });

    it('<html lang> = idioma de la página, con class="no-js" y data-theme', () => {
      for (const p of r.pages) {
        const h = tags(byFile.get(p.file).html, 'html')[0];
        assert.equal(h.attrs.lang, p.locale, p.file);
        assert.match(h.attrs.class, /\bno-js\b/, p.file);
        assert.ok(['dark', 'light'].includes(h.attrs['data-theme']), p.file);
      }
    });

    it('orden del <head>: charset y viewport primero, CSP antes de cualquier recurso', () =>
      each((p) => {
        const head = p.html.slice(0, p.html.indexOf('</head>'));
        const iCharset = head.search(/<meta charset=/i);
        const iCsp = head.indexOf('http-equiv="Content-Security-Policy"');
        const iCss = head.search(/<link rel="stylesheet"/);
        assert.ok(iCharset > -1 && iCharset < iCsp, 'charset antes de la CSP');
        assert.ok(iCsp > -1 && (iCss === -1 || iCsp < iCss), 'CSP antes del CSS');
        assert.ok(/<meta name="viewport"/.test(head), 'viewport');
      }));

    it('exactamente un <h1> por página', () => each((p) => assert.equal(tags(p.html, 'h1').length, 1)));

    it('toda <img> tiene alt (y width/height)', () =>
      each((p) => {
        for (const img of tags(p.html, 'img')) {
          assert.ok(typeof img.attrs.alt === 'string', `img sin alt: ${img.raw}`);
          assert.ok(img.attrs.width && img.attrs.height, `img sin width/height: ${img.raw}`);
        }
      }));

    it('ids únicos', () =>
      each((p) => {
        const ids = tags(p.html).map((t) => t.attrs.id).filter((x) => typeof x === 'string');
        const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
        assert.deepEqual([...new Set(dup)], []);
      }));

    it('anclas #x, aria-controls/labelledby/describedby y label[for] apuntan a ids existentes', () =>
      each((p) => {
        const all = tags(p.html);
        const ids = new Set(all.map((t) => t.attrs.id).filter(Boolean));
        const missing = [];
        for (const t of all) {
          const href = t.attrs.href;
          if (typeof href === 'string' && href.startsWith('#') && href.length > 1 && !ids.has(decodeURIComponent(href.slice(1)))) missing.push(`href ${href}`);
          for (const a of ['aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-owns']) {
            if (typeof t.attrs[a] === 'string') for (const id of t.attrs[a].split(/\s+/).filter(Boolean)) if (!ids.has(id)) missing.push(`${a}=${id}`);
          }
          if (t.name === 'label' && typeof t.attrs.for === 'string' && !ids.has(t.attrs.for)) missing.push(`label for=${t.attrs.for}`);
        }
        assert.deepEqual(missing, []);
      }));

    it('enlaces y recursos relativos existen en dist', () =>
      each((p) => {
        const broken = [];
        for (const t of tags(p.html)) {
          for (const a of ['href', 'src', 'poster']) {
            const v = t.attrs[a];
            if (typeof v !== 'string' || !v || /^(https?:|mailto:|tel:|data:|#|javascript:)/i.test(v)) continue;
            if (t.name === 'link' && /alternate|canonical/.test(t.attrs.rel || '')) continue;
            const f = resolveHref(p.file, v);
            if (!existsSync(join(r.outDir, f))) broken.push(`${a}=${v} → ${f}`);
          }
        }
        assert.deepEqual(broken, []);
      }));

    it('canonical propio y hreflang recíprocos con x-default', () => {
      const pageUrl = (file) => site.site.url + '/' + file.replace(/index\.html$/, '');
      for (const p of contentPages) {
        const links = tags(p.html, 'link');
        const canonical = links.find((l) => l.attrs.rel === 'canonical')?.attrs.href;
        assert.equal(canonical, pageUrl(p.file), `${p.file} canonical`);
        const alts = links.filter((l) => l.attrs.rel === 'alternate' && l.attrs.hreflang);
        const langs = alts.map((a) => a.attrs.hreflang).sort();
        assert.deepEqual(langs, [...site.site.locales, 'x-default'].sort(), `${p.file} hreflang`);
        assert.ok(alts.some((a) => a.attrs.href === canonical && a.attrs.hreflang !== 'x-default'), `${p.file} se incluye a sí misma`);
        for (const a of alts) {
          const target = a.attrs.href.slice(site.site.url.length + 1) + 'index.html';
          const other = byFile.get(target);
          assert.ok(other, `${p.file}: hreflang ${a.attrs.hreflang} → ${target} no existe`);
          const back = tags(other.html, 'link').filter((l) => l.attrs.rel === 'alternate').map((l) => l.attrs.href);
          assert.ok(back.includes(canonical), `${target} no enlaza de vuelta a ${canonical}`);
        }
      }
    });

    it('title y description distintos entre páginas (las longitudes las valida validate.js)', (t) => {
      const titles = new Map();
      const descs = new Map();
      const fb = new Set(r.fallbackLocales || []);
      if (fb.size) t.diagnostic(`idiomas con contenido de respaldo (sin su content/<l>.json): ${[...fb].join(', ')} — se excluyen de la comprobación de unicidad`);
      for (const p of contentPages) {
        const loc = r.pages.find((x) => x.file === p.file).locale;
        if (fb.has(loc)) continue;
        const title = decode(/<title>([^<]*)<\/title>/.exec(p.html)?.[1] || '');
        const desc = tags(p.html, 'meta').find((m) => m.attrs.name === 'description')?.attrs.content || '';
        assert.ok(!titles.has(title), `${p.file}: title repetido con ${titles.get(title)}`);
        assert.ok(!descs.has(desc), `${p.file}: description repetida con ${descs.get(desc)}`);
        titles.set(title, p.file);
        descs.set(desc, p.file);
      }
    });

    it('OG/Twitter y theme-color presentes', () =>
      each((p) => {
        const meta = tags(p.html, 'meta');
        for (const prop of ['og:title', 'og:description', 'og:locale', 'og:type']) assert.ok(meta.some((m) => m.attrs.property === prop), prop);
        assert.equal(meta.some((m) => m.attrs.property === 'og:url'), p.file !== '404.html', 'og:url (salvo en el 404)');
        assert.ok(meta.some((m) => m.attrs.name === 'twitter:card'), 'twitter:card');
        assert.ok(meta.some((m) => m.attrs.name === 'theme-color'), 'theme-color');
      }));

    it('robots: noindex con demo:true (y siempre en 404 y páginas legales)', () =>
      each((p) => {
        const robots = tags(p.html, 'meta').find((m) => m.attrs.name === 'robots')?.attrs.content || '';
        const type = r.pages.find((x) => x.file === p.file).type;
        if (site.demo || type === '404') assert.match(robots, /noindex/);
        else if (type === 'legal') assert.equal(robots, 'noindex, follow');
        else assert.match(robots, /^index/);
      }));

    it('páginas legales: una por idioma en /<prefijo>/<slug>/, con noindex y enlazadas desde el pie de cada home', () => {
      assert.ok((site.pages || []).length > 0, 'el sitio de prueba tiene site.pages');
      for (const loc of site.site.locales) {
        const prefix = loc === site.site.defaultLocale ? '' : `${loc}/`;
        const home = byFile.get(`${prefix}index.html`).html;
        const footer = home.slice(home.lastIndexOf('<footer'));
        const linked = new Set(tags(footer, 'a').map((a) => typeof a.attrs.href === 'string' && resolveHref(`${prefix}index.html`, a.attrs.href)));
        for (const pg of site.pages) {
          const file = `${prefix}${pg.slug}/index.html`;
          const page = byFile.get(file);
          assert.ok(page, `falta ${file}`);
          assert.match(tags(page.html, 'meta').find((m) => m.attrs.name === 'robots').attrs.content, /noindex/, file);
          assert.ok(linked.has(file), `el pie de ${prefix}index.html no enlaza ${file}`);
          const data = JSON.parse(scripts(page.html).find((x) => x.attrs.id === 'site-data').body);
          assert.equal(data.page.type, 'legal', file);
        }
      }
    });

    it('JSON-LD parsea, usa @graph y no emite AggregateRating con demo/!verified', () => {
      for (const p of contentPages) {
        const blocks = scripts(p.html).filter((s) => s.attrs.type === 'application/ld+json');
        assert.equal(blocks.length, 1, p.file);
        const ld = JSON.parse(blocks[0].body);
        const types = ld['@graph'].flatMap((n) => [].concat(n['@type']));
        const legal = r.pages.find((x) => x.file === p.file).type === 'legal';
        for (const tp of ['WebSite', 'LocalBusiness', ...(legal ? [] : ['Service'])]) assert.ok(types.includes(tp), `${p.file}: falta ${tp}`);
        if (site.site.chefName) assert.ok(types.includes('Person'), `${p.file}: falta Person`);
        const pageSections = r.pages.find((x) => x.file === p.file).sections.map((s) => s.id);
        if (pageSections.includes('faq')) assert.ok(types.includes('FAQPage'), `${p.file}: falta FAQPage`);
        const service = ld['@graph'].find((n) => n['@type'] === 'Service');
        if (legal) continue;
        assert.equal(service.offers.length, site.menus.length, 'un Offer por menú');
        site.menus.forEach((m, i) => {
          const o = service.offers[i];
          if (m.pricePerGuest == null) assert.ok(!('price' in o) && !('priceSpecification' in o), `Offer ${m.id} (a medida) sin price`);
          else assert.ok(o.price === m.pricePerGuest && o.priceCurrency, `Offer ${m.id} con precio y moneda`);
        });
        const biz = ld['@graph'].find((n) => n['@id'].endsWith('#business'));
        assert.ok(!/null|NaN/.test(biz.priceRange || ''), `priceRange roto: ${biz.priceRange}`);
      }
      if (site.demo || !site.verified) {
        for (const f of dist.files.filter((f) => /\.(html|txt|xml|js|json)$/.test(f))) {
          assert.ok(!readFileSync(join(r.outDir, f), 'utf8').includes('AggregateRating'), `${f} contiene AggregateRating`);
        }
      }
    });

    it('landings: BreadcrumbList', () => {
      for (const p of r.pages.filter((x) => x.type === 'landing')) assert.ok(ldOf(byFile.get(p.file).html).some((n) => n['@type'] === 'BreadcrumbList'), `${p.file}: sin BreadcrumbList`);
    });

    it('JSON-LD: #business y Person iguales en todas las páginas del idioma, areaServed sin duplicados, reserva en el schema', () => {
      const ref = new Map();
      for (const p of r.pages.filter((x) => x.type !== '404')) {
        const html = byFile.get(p.file).html;
        const ld = ldOf(html);
        const biz = ld.find((n) => n['@id'].endsWith('#business'));
        if (p.type === 'home') {
          ref.set(p.locale, JSON.stringify([biz, ld.find((n) => n['@type'] === 'Person')]));
          assert.equal(biz.description, tags(html, 'meta').find((m) => m.attrs.name === 'description').attrs.content, `${p.file}: descripción del negocio ≠ la de la home`);
        }
        assert.equal(JSON.stringify([biz, ld.find((n) => n['@type'] === 'Person')]), ref.get(p.locale), `${p.file}: #business o Person cambian respecto a la home`);
        for (const n of [biz, ld.find((x) => x['@type'] === 'Service')].filter(Boolean)) {
          const names = n.areaServed.map((x) => x.name);
          assert.ok(names.length && new Set(names).size === names.length, `${p.file}: areaServed vacío o duplicado (${names})`);
        }
        assert.equal(biz.contactPoint.contactType, 'reservations');
        assert.deepEqual(biz.contactPoint.availableLanguage, site.site.locales);
        assert.equal(biz.potentialAction.target.urlTemplate, `https://wa.me/${site.contact.whatsapp}`);
      }
    });

    it('enlaces y botones con nombre accesible (texto visible, aria-label o alt)', () =>
      each((p) => {
        const unnamed = [];
        for (const m of stripScripts(p.html).matchAll(/<(a|button)\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/\1>/gi)) {
          const [el] = tags(`<${m[1]}${m[2]}>`);
          if (el.attrs['aria-label'] || el.attrs['aria-labelledby']) continue;
          const inner = m[3].replace(/<svg\b[\s\S]*?<\/svg>/gi, '').replace(/<(\w+)\b[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/\1>/gi, '');
          if (!textOf(inner).trim() && !tags(inner, 'img').some((i) => i.attrs.alt)) unnamed.push(el.raw);
        }
        assert.deepEqual(unnamed, []);
      }));

    it('enlaces wa.me: solo dígitos y text codificado', () => {
      let count = 0;
      each((p) => {
        for (const a of tags(p.html, 'a')) {
          const href = a.attrs.href;
          if (typeof href !== 'string' || !/wa\.me|api\.whatsapp\.com/.test(href)) continue;
          count++;
          assert.match(href, /^https:\/\/wa\.me\/\d{8,15}(\?text=[^\s"<>]*)?$/, href);
          const text = new URL(href).searchParams.get('text');
          if (text !== null) assert.doesNotThrow(() => decodeURIComponent(href.split('?text=')[1]), href);
          if (text !== null) assert.ok(!/undefined|NaN|⟦/.test(text), `texto de WhatsApp roto: ${text}`);
        }
      });
      assert.ok(count > 0, 'no hay ningún enlace de WhatsApp');
    });

    it('sin «undefined», «[object Object]», «NaN» ni «⟦» en las páginas', () =>
      each((p) => {
        const markup = p.html.replace(/<script type="application\/(ld\+)?json"[\s\S]*?<\/script>/g, '');
        for (const bad of ['undefined', '[object Object]', '⟦']) assert.ok(!markup.includes(bad), `contiene «${bad}»`);
        assert.ok(!/\bNaN\b/.test(textOf(p.html)), 'contiene NaN');
        for (const s of scripts(p.html).filter((x) => /json/.test(x.attrs.type || ''))) assert.ok(!s.body.includes('⟦') && !s.body.includes('[object Object]'), 'JSON con ⟦ o [object Object]');
        const plainOut = [tags(p.html, 'title').length && /<title>([^<]*)/.exec(p.html)[1], ...tags(p.html, 'meta').filter((m) => /^(og|twitter):/.test(m.attrs.property || m.attrs.name || '')).map((m) => m.attrs.content)];
        const ld = scripts(p.html).find((s) => s.attrs.type === 'application/ld+json');
        for (const s of [...plainOut, ld?.body || '']) assert.ok(!EMPH.test(s), `*énfasis* sin quitar en «${String(s).slice(0, 80)}»`);
      }));

    it('CSP: sin style=, sin on*=, sin <style>, sin <script> ejecutable inline', () =>
      each((p) => {
        const markup = stripScripts(p.html);
        const tagList = tags(markup);
        const styleAttr = tagList.filter((t) => 'style' in t.attrs).map((t) => t.raw);
        const handlers = tagList.flatMap((t) => Object.keys(t.attrs).filter((k) => /^on[a-z]+$/.test(k)).map((k) => `${k} en <${t.name}>`));
        assert.deepEqual(styleAttr, [], 'atributos style=');
        assert.deepEqual(handlers, [], 'manejadores on*=');
        assert.ok(!/<style[\s>]/i.test(markup), '<style> inline');
        assert.ok(!/javascript:/i.test(markup), 'javascript: URL');
        for (const s of scripts(p.html)) {
          if (s.attrs.src) continue;
          assert.ok(['application/ld+json', 'application/json'].includes(s.attrs.type), `script inline ejecutable: type=${s.attrs.type}`);
          assert.ok(!/<\/?script/i.test(s.body) && !s.body.includes('<'), 'bloque JSON sin escapar «<»');
        }
      }));

    it('meta CSP = deploy/headers.json (sin frame-ancestors)', () => {
      const config = loadHeadersConfig(ROOT);
      const expected = cspString(config, { analytics: analyticsInfo(site, config), forMeta: true });
      each((p) => {
        const csp = tags(p.html, 'meta').find((m) => m.attrs['http-equiv'] === 'Content-Security-Policy')?.attrs.content;
        assert.equal(csp, expected);
      });
    });

    it('scripts: theme-init síncrono en <head>, app con defer, #site-data válido', () =>
      each((p) => {
        const head = p.html.slice(0, p.html.indexOf('</head>'));
        const body = p.html.slice(p.html.indexOf('<body'));
        assert.match(head, /<script src="[^"]*assets\/theme-init\.[0-9a-f]{8}\.js"><\/script>/);
        assert.match(body, /<script defer src="[^"]*assets\/app\.[0-9a-f]{8}\.js"><\/script>/);
        const data = scripts(p.html).find((s) => s.attrs.id === 'site-data');
        assert.ok(data && data.attrs.type === 'application/json', '#site-data');
        const d = JSON.parse(data.body);
        for (const k of ['locale', 'defaultLocale', 'currency', 'whatsapp', 't', 'site', 'sections']) assert.ok(k in d, `#site-data.${k}`);
        assert.match(d.whatsapp, /^\d+$/);
      }));

    it('la calle no aparece en dist/ con showStreet:false', () => {
      const a = site.contact.address;
      assert.ok(!a.showStreet && a.street, 'los dos sitios de prueba tienen calle oculta');
      const leaks = dist.files.filter((f) => /\.(html|txt|xml|js|json|css|_headers)$/.test(f) || f === '_headers').filter((f) => readFileSync(join(r.outDir, f), 'utf8').includes(a.street));
      assert.deepEqual(leaks, []);
    });

    it('la dirección fiscal (legalEntity.address) solo aparece en aviso legal y privacidad', () => {
      const addr = site.legalEntity.address;
      const allowed = new Set(r.pages.filter((p) => p.type === 'legal' && ['legalNotice', 'privacy'].includes(p.key)).map((p) => p.file));
      const leaks = dist.files.filter((f) => /\.(html|txt|xml|js|json|css)$/.test(f) && !allowed.has(f)).filter((f) => readFileSync(join(r.outDir, f), 'utf8').includes(addr));
      assert.deepEqual(leaks, []);
    });

    it('404.html usa rutas absolutas desde la raíz', () => {
      const html = byFile.get('404.html').html;
      assert.match(html, /href="\/assets\/app\.[0-9a-f]{8}\.css"/);
      assert.match(html, /src="\/assets\/app\.[0-9a-f]{8}\.js"/);
    });
  });
}
