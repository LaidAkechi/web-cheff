// src/core/load.js — read a site instance and the rendering engine. Owner: devops.
//
// Site instance: sites/<slug>/{site.json, content/<locale>.json, media/, fonts/, static/}
// Engine (default <root>/src): sections/index.js (registry), layout/page.js (renderPage, modules),
//   styles/*.css, client/{boot.js, theme-init.js, modules/*.js}. media.js and lib/format.js are always src/.
// site.json may set "engine": "<dir relative to the site>" (only tests/fixtures/mini-site uses it, to prove
// the core does not depend on Mazicheff).
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new Error(`${file}: JSON inválido (${e.message})`);
  }
}

/**
 * Load site.json and the content of every locale.
 * Missing locale file → fallback to the default locale with a warning (strict: error).
 */
export function loadSite(siteDir, { strict = false } = {}) {
  const dir = resolve(siteDir);
  const siteFile = join(dir, 'site.json');
  if (!existsSync(siteFile)) throw new Error(`No existe ${siteFile}`);
  const site = readJson(siteFile);
  const def = site.site?.defaultLocale;
  const defFile = join(dir, 'content', `${def}.json`);
  if (!existsSync(defFile)) throw new Error(`Falta el contenido del idioma por defecto: ${defFile}`);
  const contents = { [def]: readJson(defFile) };
  const warnings = [];
  const fallbackLocales = [];
  for (const l of site.site.locales.filter((x) => x !== def)) {
    const f = join(dir, 'content', `${l}.json`);
    if (existsSync(f)) contents[l] = readJson(f);
    else {
      const msg = `Falta content/${l}.json: se usa el contenido de "${def}" como respaldo`;
      if (strict) throw new Error(msg);
      warnings.push(msg);
      contents[l] = structuredClone(contents[def]);
      fallbackLocales.push(l);
    }
  }
  return { site, contents, warnings, fallbackLocales };
}

export function engineDir({ root, siteDir, site }) {
  return site.engine ? resolve(siteDir, site.engine) : resolve(root, 'src');
}

/** Import the engine entry points (sections registry + page layout). */
export async function loadEngine(dir) {
  const { registry } = await import(pathToFileURL(join(dir, 'sections', 'index.js')).href);
  const layout = await import(pathToFileURL(join(dir, 'layout', 'page.js')).href);
  return {
    registry,
    layout,
    stylesDir: join(dir, 'styles'),
    clientDir: join(dir, 'client'),
    sectionsDir: join(dir, 'sections'),
  };
}
