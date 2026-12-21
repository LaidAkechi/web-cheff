#!/usr/bin/env node
// npm run clean [-- --out dist]  → removes the build output and reports/ (never sources).
import { rmSync, existsSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { args, ROOT, fail, rel } from './_cli.js';

try {
  const a = args();
  const targets = [resolve(ROOT, a.out), join(ROOT, 'reports')];
  for (const d of readdirSync(ROOT)) if (/^dist-[\w-]+$/.test(d)) targets.push(join(ROOT, d));
  for (const t of targets) {
    if (!t.startsWith(ROOT) || t === ROOT || ['src', 'sites', 'tests', 'scripts', 'docs', 'deploy'].some((d) => t === join(ROOT, d))) throw new Error(`Me niego a borrar ${t}`);
    if (existsSync(t)) {
      rmSync(t, { recursive: true, force: true });
      console.log(`  borrado ${rel(t)}`);
    }
  }
  console.log('✔ limpio');
} catch (e) {
  fail(e);
}
