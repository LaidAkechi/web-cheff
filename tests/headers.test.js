// tests/headers.test.js — CSP coherence (headers.json → meta, _headers, serve.js) and the static server. Owner: devops.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { request } from 'node:http';
import { loadHeadersConfig, cspString, resolvedRules, renderHeadersFile, headersForPath } from '../src/core/csp.js';
import { createStaticServer, rulesFor } from '../scripts/serve.js';
import { buildTo, FIXTURE, ROOT } from './_helpers.js';

const config = loadHeadersConfig(ROOT);

describe('CSP en deploy/headers.json', () => {
  const csp = cspString(config);
  it('estricta: default-src none, sin unsafe-inline/unsafe-eval ni comodines', () => {
    assert.match(csp, /^default-src 'none'/);
    assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|unsafe-hashes|\*/);
    for (const d of ['script-src', 'style-src']) assert.equal(config.csp[d].join(' '), "'self'", d);
    for (const d of ['object-src', 'base-uri', 'frame-src', 'form-action', 'frame-ancestors']) assert.deepEqual(config.csp[d], ["'none'"], d);
  });
  it('la versión <meta> quita frame-ancestors y nada más', () => {
    const meta = cspString(config, { forMeta: true });
    assert.doesNotMatch(meta, /frame-ancestors/);
    assert.equal(meta, csp.replace(/; frame-ancestors 'none'/, ''));
  });
  it('_headers lleva la CSP completa y caché immutable en /assets/*', () => {
    const txt = renderHeadersFile(config);
    assert.ok(txt.includes(`Content-Security-Policy: ${csp}`));
    assert.match(txt, /\/assets\/\*\n {2}Cache-Control: public, max-age=31536000, immutable/);
  });
  it('ninguna cabecera se repite en reglas que casan con la misma ruta', () => {
    const rules = resolvedRules(config);
    for (const path of ['/', '/index.html', '/assets/app.12345678.css', '/media/x.jpg', '/ca/sitges/']) {
      const seen = new Map();
      for (const r of rules) {
        if (!new RegExp('^' + r.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(path)) continue;
        for (const h of Object.keys(r.headers)) {
          assert.ok(!seen.has(h), `${h} repetida en ${seen.get(h)} y ${r.path} para ${path} (Cloudflare/Netlify concatenan)`);
          seen.set(h, r.path);
        }
      }
    }
  });
  it('headersForPath: reglas posteriores mandan', () => {
    const h = headersForPath(resolvedRules(config), '/assets/app.css');
    assert.equal(h['Cache-Control'], 'public, max-age=31536000, immutable');
    assert.equal(h['X-Content-Type-Options'], 'nosniff');
  });
});

describe('serve.js sirve dist/ con las cabeceras de headers.json', () => {
  let server, base, outDir, r;
  before(async () => {
    r = await buildTo(FIXTURE);
    outDir = r.outDir;
    server = createStaticServer({ dir: outDir, rules: rulesFor(ROOT, FIXTURE) });
    await new Promise((res) => server.listen(0, '127.0.0.1', res));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => server?.close());

  const get = (path) =>
    new Promise((resolve, reject) => {
      const req = request(base + path, { method: 'GET' }, (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (c) => (body += c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
      });
      req.on('error', reject);
      req.end();
    });

  it('GET / → 200, html y CSP completa', async () => {
    const res = await get('/');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /text\/html/);
    assert.equal(res.headers['content-security-policy'], cspString(config));
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['x-frame-options'], 'DENY');
    assert.ok(res.headers['referrer-policy']);
    assert.ok(res.headers['permissions-policy']);
  });

  it('las mismas cabeceras que dist/_headers', async () => {
    const res = await get('/fr/');
    const file = readFileSync(join(outDir, '_headers'), 'utf8');
    for (const [k, v] of Object.entries(headersForPath(resolvedRules(config), '/fr/'))) {
      assert.equal(res.headers[k.toLowerCase()], v, k);
      assert.ok(file.includes(`${k}: ${v}`), `${k} en _headers`);
    }
  });

  it('assets con hash → Cache-Control immutable y MIME correcto', async () => {
    const css = await get('/' + r.assets.css);
    assert.equal(css.status, 200);
    assert.match(css.headers['content-type'], /text\/css/);
    assert.match(css.headers['cache-control'], /immutable/);
    const js = await get('/' + r.assets.js);
    assert.match(js.headers['content-type'], /text\/javascript/);
  });

  it('ruta desconocida → 404 con 404.html y cabeceras', async () => {
    const res = await get('/no/existe/');
    assert.equal(res.status, 404);
    assert.match(res.body, /<h1>/);
    assert.ok(res.headers['content-security-policy']);
  });

  it('carpeta sin barra → 301 a la barra', async () => {
    const res = await get('/fr');
    assert.equal(res.status, 301);
    assert.equal(res.headers.location, '/fr/');
  });

  it('no escapa de dist/ ni sirve _headers', async () => {
    assert.notEqual((await get('/../package.json')).status, 200);
    assert.notEqual((await get('/%2e%2e/package.json')).status, 200);
    assert.equal((await get('/_headers')).status, 404);
  });
});
