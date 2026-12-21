// tests/_helpers.js — shared helpers for the devops integration tests (not a test file itself).
import { mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../src/core/build.js';
import { walk } from '../src/core/assets.js';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const FIXTURE = join(ROOT, 'tests', 'fixtures', 'mini-site');
export const SITE = join(ROOT, 'sites', 'mazicheff');

export function tmp(prefix = 'web-test-') {
  return mkdtempSync(join(tmpdir(), prefix));
}

/** Build a site into a fresh temp dir. */
export async function buildTo(siteDir, opts = {}) {
  const outDir = opts.outDir || join(tmp(), 'dist');
  const r = await build({ root: ROOT, siteDir, outDir, ...opts });
  return { ...r, outDir };
}

/** Copy the fixture to a temp dir with a patched site.json (engine path made absolute). */
export function fixtureVariant(patch = (s) => s, { removeLocale = null } = {}) {
  const dir = join(tmp('web-fixture-'), 'mini-site');
  cpSync(FIXTURE, dir, { recursive: true });
  const site = JSON.parse(readFileSync(join(dir, 'site.json'), 'utf8'));
  site.engine = join(FIXTURE, 'engine');
  const out = patch(site) || site;
  writeFileSync(join(dir, 'site.json'), JSON.stringify(out, null, 2));
  if (removeLocale) rmSync(join(dir, 'content', `${removeLocale}.json`));
  return dir;
}

export function readDist(outDir) {
  const files = walk(outDir);
  const pages = files.filter((f) => f.endsWith('.html')).map((f) => ({ file: f, html: readFileSync(join(outDir, f), 'utf8') }));
  return { files, pages };
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: '\u00a0' };
export function decode(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENT[e] ?? m;
  });
}

/** Strip <script>…</script> bodies (keeps the tags) so attribute scans only see markup. */
export function stripScripts(html) {
  return html.replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi, '$1$2');
}

/** All start tags → [{name, attrs:{}, raw}] (attribute values decoded). */
export function tags(html, name = '[a-z][a-z0-9-]*') {
  const out = [];
  const re = new RegExp(`<(${name})\\b((?:[^>"']|"[^"]*"|'[^']*')*)>`, 'gi');
  for (const m of stripScripts(html).matchAll(re)) {
    const attrs = {};
    for (const a of m[2].matchAll(/([^\s=/"'>]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      attrs[a[1].toLowerCase()] = a[2] === undefined ? true : decode(a[3] ?? a[4] ?? a[5] ?? '');
    }
    out.push({ name: m[1].toLowerCase(), attrs, raw: m[0] });
  }
  return out;
}

export function scripts(html) {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].map((m) => {
    const attrs = {};
    for (const a of m[1].matchAll(/([^\s=]+)(?:="([^"]*)")?/g)) attrs[a[1].toLowerCase()] = a[2] === undefined ? true : decode(a[2]);
    return { attrs, body: m[2] };
  });
}

/** Custom properties used without fallback but never defined → [name]. */
export function undefinedVars(css) {
  const defined = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
  const used = [...css.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)].map((m) => m[1]);
  return [...new Set(used)].filter((v) => !defined.has(v)).sort();
}

/** Text content without tags/scripts (rough, for "undefined"/"⟦" checks). */
export function textOf(html) {
  return decode(html.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' '));
}

/** Resolve a relative href from a page file to a dist file path (dir links → index.html). */
export function resolveHref(pageFile, href) {
  const clean = href.split('#')[0].split('?')[0];
  if (clean === '') return pageFile;
  let p = clean.startsWith('/') ? clean.slice(1) : posix.normalize(posix.join(posix.dirname(pageFile), clean));
  if (p === '.' || p === '') p = 'index.html';
  else if (clean.endsWith('/') || p.endsWith('/')) p = posix.join(p, 'index.html');
  return p;
}
