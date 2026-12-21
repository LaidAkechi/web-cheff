#!/usr/bin/env node
// npm run new-locale -- <code> [--site sites/mazicheff] [--name "Français"]
// Copies the default-locale content to content/<code>.json with every string prefixed "⟦TODO⟧ "
// and adds <code> to site.locales. The i18n test fails while any ⟦TODO⟧ remains.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { prefixStrings, TODO_MARK } from '../src/core/i18n.js';
import { args, ROOT, fail, rel } from './_cli.js';

try {
  const a = args({ name: { type: 'string' } });
  const code = a.positionals[0];
  if (!code || !/^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(code)) throw new Error('Uso: npm run new-locale -- <código>   (p. ej. fr, de, pt-BR)');
  const siteDir = resolve(ROOT, a.site);
  const siteFile = join(siteDir, 'site.json');
  const site = JSON.parse(readFileSync(siteFile, 'utf8'));
  const def = site.site.defaultLocale;
  const target = join(siteDir, 'content', `${code}.json`);
  if (site.site.locales.includes(code) && existsSync(target)) throw new Error(`"${code}" ya existe en ${rel(a.site)}`);
  if (!existsSync(target)) {
    const base = JSON.parse(readFileSync(join(siteDir, 'content', `${def}.json`), 'utf8'));
    writeFileSync(target, JSON.stringify(prefixStrings(base, `${TODO_MARK} `), null, 2) + '\n');
  }
  if (!site.site.locales.includes(code)) site.site.locales.push(code);
  site.site.localeNames = { ...(site.site.localeNames || {}), [code]: a.name || site.site.localeNames?.[code] || code.toUpperCase() };
  writeFileSync(siteFile, JSON.stringify(site, null, 2) + '\n');
  console.log(`✔ ${rel(a.site)}/content/${code}.json creado con los textos de "${def}" marcados ${TODO_MARK}`);
  console.log(`  ${code} añadido a site.locales. Traduce cada "${TODO_MARK} …" (npm test falla mientras quede alguno).`);
} catch (e) {
  fail(e);
}
