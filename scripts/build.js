#!/usr/bin/env node
// npm run build [-- --site sites/mazicheff --out dist --target web|file --strict]
import { build } from '../src/core/build.js';
import { args, ROOT, fail, kb, rel } from './_cli.js';

const a = args({ mode: { type: 'string', default: 'prod' } });
if (a.help) {
  console.log('Uso: npm run build -- [--site sites/<slug>] [--out dist] [--target web|file] [--strict]');
  process.exit(0);
}

try {
  const t0 = performance.now();
  const r = await build({ root: ROOT, siteDir: a.site, outDir: a.out, target: a.target, strict: a.strict, mode: a.mode });
  const b = r.site.budgets || {};
  const over = (v, limitKb) => (limitKb && v > limitKb * 1024 ? '  ⚠ supera el presupuesto' : '');
  const maxHtml = Math.max(...Object.values(r.sizes.html));
  console.log(`✔ ${rel(a.site)} → ${rel(r.outDir)}  (${r.pages.length} páginas, target ${a.target}${a.strict ? ', strict' : ''}, ${Math.round(performance.now() - t0)} ms)`);
  console.log(`  CSS ${r.assets.css}  ${kb(r.sizes.css)} gz${over(r.sizes.css, b.cssKb)}`);
  console.log(`  JS  ${r.assets.js}  ${kb(r.sizes.js)} gz${over(r.sizes.js, b.jsKb)}`);
  console.log(`  HTML máx. ${kb(maxHtml)} gz${over(maxHtml, b.htmlKb)} · fuentes ${kb(r.sizes.fonts)}${over(r.sizes.fonts, b.fontsKb)} · placeholders ${r.placeholders}`);
  for (const w of r.warnings) console.warn(`  ⚠ ${w}`);
  if (r.site.demo) console.log('  ℹ demo:true → noindex y robots.txt Disallow: / (desactívalo antes de publicar)');
} catch (e) {
  fail(e);
}
