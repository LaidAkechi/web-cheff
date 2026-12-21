#!/usr/bin/env node
// npm run fetch-fonts [-- --site sites/mazicheff --force]
// Downloads ONCE the self-hosted fonts (woff2) from jsDelivr (Fontsource, pinned versions) into sites/<slug>/fonts/, writes fonts.lock.json (sha256)
// and OFL.txt. The fonts are versioned with the site: this only runs again to change families or versions.
// Behind a corporate proxy on Node 22: set NODE_USE_ENV_PROXY=1 together with HTTPS_PROXY.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { sha256 } from '../src/core/assets.js';
import { args, ROOT, fail, rel, kb } from './_cli.js';

// Spectral: estática (400/500/600 + cursiva real 400), serif sobria sin remates en gota.
// Manrope: variable de peso.
const FONTS = [
  { family: 'Spectral', pkg: '@fontsource/spectral', version: '5.3.1', files: [
    ['spectral-latin-400-normal.woff2', 'spectral-latin-400.woff2'],
    ['spectral-latin-500-normal.woff2', 'spectral-latin-500.woff2'],
    ['spectral-latin-600-normal.woff2', 'spectral-latin-600.woff2'],
    ['spectral-latin-400-italic.woff2', 'spectral-latin-400-italic.woff2'],
  ] },
  { family: 'Manrope', pkg: '@fontsource-variable/manrope', version: '5.2.8', files: [
    ['manrope-latin-wght-normal.woff2', 'manrope-latin.woff2'],
    ['manrope-latin-ext-wght-normal.woff2', 'manrope-latin-ext.woff2'],
  ] },
];

const cdn = (f, path) => `https://cdn.jsdelivr.net/npm/${f.pkg}@${f.version}/${path}`;

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'site-builder-fetch-fonts' } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function fetchFamily(f) {
  const files = {};
  for (const [src] of f.files) files[src] = await get(cdn(f, `files/${src}`));
  return { files, license: (await get(cdn(f, 'LICENSE'))).toString('utf8'), source: cdn(f, 'files/') };
}

try {
  const a = args({ force: { type: 'boolean', default: false } });
  const dir = join(resolve(ROOT, a.site), 'fonts');
  const lockFile = join(dir, 'fonts.lock.json');
  if (!a.force && existsSync(lockFile)) {
    const lock = JSON.parse(readFileSync(lockFile, 'utf8'));
    const ok = lock.files?.length && lock.files.every((x) => existsSync(join(dir, x.file)) && sha256(readFileSync(join(dir, x.file))) === x.sha256);
    if (ok) {
      console.log(`✔ Fuentes ya presentes y verificadas en ${rel(dir)} (usa --force para volver a descargar)`);
      process.exit(0);
    }
  }
  mkdirSync(dir, { recursive: true });
  const lock = { generatedBy: 'scripts/fetch-fonts.js', files: [] };
  const licenses = [];
  for (const f of FONTS) {
    const got = await fetchFamily(f);
    for (const [src, name] of f.files) {
      const buf = got.files[src];
      if (buf.subarray(0, 4).toString('latin1') !== 'wOF2') throw new Error(`${name}: no es un woff2 válido`);
      writeFileSync(join(dir, name), buf);
      lock.files.push({ file: name, family: f.family, package: `${f.pkg}@${f.version}`, source: got.source, bytes: buf.length, sha256: sha256(buf) });
      console.log(`  ${name}  ${kb(buf.length)}`);
    }
    licenses.push(`==== ${f.family} (${f.pkg}@${f.version}) ====\n\n${got.license.trim()}\n`);
  }
  writeFileSync(join(dir, 'OFL.txt'), licenses.join('\n'));
  writeFileSync(lockFile, JSON.stringify(lock, null, 2) + '\n');
  const total = lock.files.reduce((n, x) => n + x.bytes, 0);
  console.log(`✔ ${lock.files.length} fuentes en ${rel(dir)} (${kb(total)}) · fonts.lock.json y OFL.txt escritos`);
} catch (e) {
  fail(e);
}
