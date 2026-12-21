#!/usr/bin/env node
// npm run validate [-- --site sites/mazicheff --strict]
// Schema of site.json + content (src/core/validate.js). Lists the media still without src (placeholders).
import { resolve } from 'node:path';
import { loadSite, loadEngine, engineDir } from '../src/core/load.js';
import { validateSite } from '../src/core/validate.js';
import { args, ROOT, fail, rel } from './_cli.js';

try {
  const a = args();
  const siteDir = resolve(ROOT, a.site);
  const loaded = loadSite(siteDir, { strict: a.strict });
  const { registry } = await loadEngine(engineDir({ root: ROOT, siteDir, site: loaded.site }));
  const { errors, warnings } = validateSite(loaded.site, loaded.contents, registry, { strict: a.strict });
  for (const w of [...loaded.warnings, ...warnings]) console.warn(`  ⚠ ${w}`);
  if (errors.length) {
    console.error(`✖ ${rel(a.site)}: ${errors.length} error(es)${a.strict ? ' (--strict)' : ''}`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`✔ ${rel(a.site)} válido${a.strict ? ' (--strict)' : ''} · ${warnings.length} aviso(s)`);
} catch (e) {
  fail(e);
}
