#!/usr/bin/env node
// npm run dev [-- --site sites/mazicheff --out dist --port 4321]
// Builds (mode dev, unminified CSS) and serves dist/ with the production headers. package.json runs it with
// `node --watch-path=src --watch-path=sites --watch-path=deploy`: Node restarts the process on every change
// (also after a failed build). Reload the browser manually (F5): no live-reload in v1.
import { resolve } from 'node:path';
import { build } from '../src/core/build.js';
import { createStaticServer, rulesFor } from './serve.js';
import { args, ROOT, fail } from './_cli.js';

try {
  const a = args();
  const t0 = performance.now();
  const r = await build({ root: ROOT, siteDir: a.site, outDir: a.out, target: a.target, strict: a.strict, mode: 'dev' });
  for (const w of r.warnings) console.warn(`  ⚠ ${w}`);
  createStaticServer({ dir: r.outDir, rules: rulesFor(ROOT, resolve(ROOT, a.site)) }).listen(Number(a.port), a.host, () =>
    console.log(`✔ build ${Math.round(performance.now() - t0)} ms · http://${a.host}:${a.port}/ · se reconstruye al guardar en src/, sites/ o deploy/ (F5 para recargar)`),
  );
} catch (e) {
  fail(e);
}
