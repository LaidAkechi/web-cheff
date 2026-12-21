// scripts/_cli.js — shared CLI helpers (argument parsing, output). Owner: devops.
import { parseArgs } from 'node:util';
import { resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from '../src/core/build.js';

export { ROOT };

if (Number(process.versions.node.split('.')[0]) < 22) fail(`Hace falta Node 22 o superior (tienes ${process.version})`);

export const COMMON = {
  site: { type: 'string', default: 'sites/mazicheff' },
  out: { type: 'string', default: 'dist' },
  target: { type: 'string', default: 'web' },
  strict: { type: 'boolean', default: false },
  port: { type: 'string', default: '4321' },
  host: { type: 'string', default: '127.0.0.1' },
  help: { type: 'boolean', short: 'h', default: false },
};

export function args(extra = {}, { allowPositionals = true } = {}) {
  const { values, positionals } = parseArgs({ options: { ...COMMON, ...extra }, allowPositionals, strict: true });
  return { ...values, positionals };
}

export const rel = (p) => relative(ROOT, resolve(ROOT, p)) || '.';

export function fail(err) {
  const msg = err?.message || String(err);
  console.error(`\n✖ ${msg}`);
  if (process.env.DEBUG && err?.stack) console.error(err.stack);
  process.exit(1);
}

export function kb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function isMain(importMetaUrl) {
  return !!process.argv[1] && importMetaUrl === pathToFileURL(resolve(process.argv[1])).href;
}
