#!/usr/bin/env node
// npm run serve [-- --out dist --port 4321 --host 127.0.0.1]
// Static server for dist/ with the production headers from deploy/headers.json (same rules as dist/_headers).
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { join, resolve, extname, sep } from 'node:path';
import { loadHeadersConfig, resolvedRules, headersForPath, analyticsInfo } from '../src/core/csp.js';
import { readJson } from '../src/core/load.js';
import { args, ROOT, fail, isMain, rel } from './_cli.js';

export const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
};

/** Rules (with analytics origins if the site enables them). */
export function rulesFor(root = ROOT, siteDir = null) {
  const config = loadHeadersConfig(root);
  let analytics = null;
  if (siteDir && existsSync(join(siteDir, 'site.json'))) analytics = analyticsInfo(readJson(join(siteDir, 'site.json')), config);
  return resolvedRules(config, analytics);
}

/** http.Server serving `dir`. Never lists directories; unknown paths → 404.html with status 404. */
export function createStaticServer({ dir, rules, log = false }) {
  const base = resolve(dir);
  return createServer((req, res) => {
    let status = 200;
    let urlPath;
    try {
      urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    } catch {
      res.writeHead(400).end('Bad Request');
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    let file = resolve(base, '.' + urlPath);
    if (file !== base && !file.startsWith(base + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) {
      if (!urlPath.endsWith('/')) {
        res.writeHead(301, { Location: urlPath + '/' }).end();
        return;
      }
      file = join(file, 'index.html');
    }
    if (!existsSync(file) || !statSync(file).isFile() || /(^|[\\/])\.[^\\/]/.test(file.slice(base.length)) || file.endsWith(`${sep}_headers`)) {
      status = 404;
      file = join(base, '404.html');
      urlPath = '/404.html';
      if (!existsSync(file)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404');
        return;
      }
    }
    const headers = {
      ...headersForPath(rules, urlPath),
      'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': statSync(file).size,
    };
    if (log) console.log(`${status} ${req.method} ${urlPath}`);
    res.writeHead(status, headers);
    if (req.method === 'HEAD') res.end();
    else createReadStream(file).pipe(res);
  });
}

if (isMain(import.meta.url)) {
  try {
    const a = args({ log: { type: 'boolean', default: false } });
    const dir = resolve(ROOT, a.out);
    if (!existsSync(join(dir, 'index.html'))) throw new Error(`No hay build en ${rel(a.out)}: ejecuta primero "npm run build"`);
    const server = createStaticServer({ dir, rules: rulesFor(ROOT, resolve(ROOT, a.site)), log: a.log });
    server.listen(Number(a.port), a.host, () => console.log(`Sirviendo ${rel(a.out)} en http://${a.host}:${a.port}/  (Ctrl+C para salir)`));
  } catch (e) {
    fail(e);
  }
}
