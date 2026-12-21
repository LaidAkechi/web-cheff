#!/usr/bin/env node
// npm run new-site -- <slug> [--from sites/mazicheff]
// Copies an instance to sites/<slug> (site.json, content, static, fonts; media empty) with demo:true.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { copyTree } from '../src/core/assets.js';
import { args, ROOT, fail, rel } from './_cli.js';

try {
  const a = args({ from: { type: 'string', default: 'sites/mazicheff' } });
  const slug = a.positionals[0];
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Uso: npm run new-site -- <slug>   (minúsculas, dígitos y guiones)');
  const from = resolve(ROOT, a.from);
  const to = resolve(ROOT, 'sites', slug);
  if (!existsSync(join(from, 'site.json'))) throw new Error(`No existe ${rel(a.from)}/site.json`);
  if (existsSync(to)) throw new Error(`Ya existe sites/${slug}`);
  copyTree(from, to, (f) => !f.startsWith('media/'));
  mkdirSync(join(to, 'media'), { recursive: true });
  const file = join(to, 'site.json');
  const site = JSON.parse(readFileSync(file, 'utf8'));
  site.demo = true;
  site.verified = false;
  if (site.seo) site.seo.includeRatingSchema = false;
  for (const m of Object.values(site.media || {})) {
    m.src = '';
    if ('poster' in m) m.poster = '';
  }
  writeFileSync(file, JSON.stringify(site, null, 2) + '\n');
  console.log(`✔ sites/${slug} creado desde ${rel(a.from)} (demo:true, medios vacíos)`);
  console.log(`  Siguiente: edita sites/${slug}/site.json y content/*.json, y luego:`);
  console.log(`  npm run build -- --site sites/${slug} --out dist-${slug}`);
} catch (e) {
  fail(e);
}
