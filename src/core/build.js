// src/core/build.js — the static build pipeline. Owner: devops.
//
//   build({ root, siteDir, outDir, target:'web'|'file', strict, mode:'prod'|'dev' })
//
// 1. load site + content + engine          5. copy media/, fonts/ → assets/fonts/, static/ → /
// 2. validate (errors abort)               6. render home + landings per locale, and 404.html
// 3. CSS (styles + active sections + tokens)  7. sitemap.xml, robots.txt, _headers, llms(-full).txt
// 4. JS bundle (boot + modules) + theme-init  8. --strict post-checks (placeholders, ⟦…⟧)
// Deterministic: sorted inputs, content hashes, no timestamps (year from SOURCE_DATE_EPOCH if set).
import { existsSync, rmSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSite, loadEngine, engineDir } from './load.js';
import { validateSite } from './validate.js';
import { makeT, deepMerge, deepFreeze } from './i18n.js';
import { pageDir, relHref, absUrl } from './paths.js';
import { buildCss, cssUrls } from './css.js';
import { bundle } from './bundle.js';
import { writeFile, writeHashed, copyTree, gzipSize, readText, walk } from './assets.js';
import { loadHeadersConfig, analyticsInfo, cspString, renderHeadersFile } from './csp.js';
import { renderHead, renderBodyEnd, siteData, sitemapXml, robotsTxt } from './seo.js';
import { llmsFiles } from './llms.js';
import { renderMedia } from './media.js';
import { formatMoney } from '../lib/format.js';
import { html } from './html.js';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

class BuildError extends Error {}

function assertSafeOut(outDir, root, siteDir) {
  const o = resolve(outDir);
  const bad = ['', 'src', 'sites', 'tests', 'scripts', 'docs'].map((d) => resolve(root, d)).concat(resolve(siteDir));
  if (bad.includes(o) || resolve(root).startsWith(o + sep) || o === dirname(o)) throw new BuildError(`--out "${outDir}" no es un directorio de salida seguro`);
  if (resolve(siteDir).startsWith(o + sep)) throw new BuildError(`--out "${outDir}" contiene el sitio de origen`);
}

/**
 * Plan of every page to render. Landings and site.pages[] (type "legal") share the same mechanism:
 * a slug under each locale prefix. Landing sections are ids of site.sections (checked by validate);
 * a legal page renders the single section "legal".
 */
function planPages(site) {
  const def = site.site.defaultLocale;
  const entry = (id) => site.sections.find((s) => s.id === id);
  const pages = [];
  for (const locale of site.site.locales) {
    const at = (slug) => pageDir({ locale, defaultLocale: def, slug });
    pages.push({ type: 'home', slug: null, zone: null, locale, dir: at(null), sections: site.sections.filter((s) => s.enabled) });
    for (const l of site.landings || []) pages.push({ type: 'landing', slug: l.slug, zone: l.zone ?? null, locale, dir: at(l.slug), sections: l.sections.map(entry) });
    for (const p of site.pages || []) pages.push({ type: p.type, slug: p.slug, key: p.key, zone: null, locale, dir: at(p.slug), sections: [{ id: 'legal' }] });
  }
  pages.push({ type: '404', slug: null, zone: null, locale: def, dir: '', file: '404.html', sections: [] });
  return pages;
}

/** Content of a page: landings merge content.landings.<slug>; legal pages take their meta from content.legalPages.<key>. */
function pageContent(contents, locale, page) {
  const c = contents[locale];
  if (page.type === 'landing' && c.landings?.[page.slug]) return deepFreeze(deepMerge(c, c.landings[page.slug]));
  if (page.type === 'legal' && c.legalPages?.[page.key]?.meta) return deepFreeze(deepMerge(c, { meta: c.legalPages[page.key].meta }));
  return c;
}

export async function build(opts = {}) {
  const root = resolve(opts.root || ROOT);
  const siteDir = resolve(root, opts.siteDir || 'sites/mazicheff');
  const outDir = resolve(root, opts.outDir || 'dist');
  const target = opts.target || 'web';
  const strict = !!opts.strict;
  const mode = opts.mode || 'prod';
  if (!['web', 'file'].includes(target)) throw new BuildError(`--target debe ser web|file`);

  // 1. load
  const { site, contents, warnings, fallbackLocales } = loadSite(siteDir, { strict });
  const eng = await loadEngine(engineDir({ root, siteDir, site }));

  // 2. validate
  const v = validateSite(site, contents, eng.registry, { strict });
  if (v.errors.length) throw new BuildError(`site.json/contenido no válido:\n  - ${v.errors.join('\n  - ')}`);

  assertSafeOut(outDir, root, siteDir);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  const pages = planPages(site);
  const used = new Set(pages.flatMap((p) => p.sections.map((s) => s.id)));
  const activeIds = [...new Set([...site.sections.map((s) => s.id), ...used])].filter((id) => used.has(id)); // site.sections order, then "legal"

  // 3. CSS
  const sectionCss = activeIds.map((id) => join(eng.sectionsDir, id, 'style.css')).filter(existsSync);
  const css = buildCss({ stylesDir: eng.stylesDir, sectionCss, theme: site.theme, minify: mode === 'prod' });
  const cssPath = writeHashed(outDir, 'app', '.css', css);

  // 4. JS (bundle() fails with the file name when an entry does not exist)
  const moduleNames = [...new Set([...eng.layout.modules, ...activeIds.flatMap((id) => eng.registry[id].modules || [])])];
  const entries = [join(eng.clientDir, 'boot.js'), ...moduleNames.map((name) => join(eng.clientDir, 'modules', `${name}.js`))];
  const js = bundle(entries, { root }).code;
  const jsPath = writeHashed(outDir, 'app', '.js', js);
  const themeSrc = readText(join(eng.clientDir, 'theme-init.js'));
  const themePath = writeHashed(outDir, 'theme-init', '.js', themeSrc);

  // 5. copies
  copyTree(join(siteDir, 'media'), join(outDir, 'media'));
  const fonts = copyTree(join(siteDir, 'fonts'), join(outDir, 'assets', 'fonts'), (f) => /\.woff2$/.test(f) || f === 'OFL.txt');
  copyTree(join(siteDir, 'static'), outDir);
  for (const u of cssUrls(css)) {
    if (/^((https?:)?\/\/|#|%23)/i.test(u) || existsSync(join(outDir, 'assets', u.split(/[?#]/)[0]))) continue;
    warnings.push(u.startsWith('fonts/') ? `Falta la fuente ${u} (ejecuta "npm run fetch-fonts"); se usará la fuente de respaldo` : `El CSS referencia ${u}, que no existe en dist/assets`);
  }
  for (const img of [site.seo?.ogImage, ...(site.landings || []).map((l) => l.ogImage)]) {
    if (img && !existsSync(join(outDir, img))) throw new BuildError(`La imagen OG ${img} no existe en dist/ (ponla en media/ o static/)`);
  }

  // 6. render
  const config = loadHeadersConfig(root);
  const analytics = analyticsInfo(site, config);
  const csp = cspString(config, { analytics, forMeta: true });
  const def = site.site.defaultLocale;
  const now = process.env.SOURCE_DATE_EPOCH ? new Date(Number(process.env.SOURCE_DATE_EPOCH) * 1000) : new Date();
  const year = now.getUTCFullYear();
  const today = now.toISOString().slice(0, 10); // AAAA-MM-DD: campañas con fecha de fin (site.campaign.until)
  const missing = new Set();
  deepFreeze(site);
  for (const c of Object.values(contents)) deepFreeze(c);
  const urlOf = (locale, slug) => pageDir({ locale, defaultLocale: def, slug });
  const abs = (p = '') => absUrl(site.site.url, p);
  const rendered = [];

  for (const page of pages) {
    const is404 = page.type === '404';
    const rootMode = is404 ? 'absolute' : 'relative';
    let content = pageContent(contents, page.locale, page);
    if (is404) content = deepFreeze(deepMerge(content, { meta: { title: `${content.notFound.title} · ${site.site.brand}` } }));
    const here = page.dir;
    const href = (to) => relHref(here, to, { target, root: rootMode });
    const url = ({ locale = page.locale, hash, page: which } = {}) => {
      const slug = is404 || which === 'home' ? null : which || page.slug;
      const dir = urlOf(locale, slug);
      const h = hash ? `#${String(hash).replace(/^#/, '')}` : '';
      if (!is404 && dir === here) return h || (target === 'file' ? 'index.html' : './');
      return href(dir) + h;
    };
    const ctx = {
      site,
      content,
      locale: page.locale,
      locales: site.site.locales,
      page: { type: page.type, slug: page.slug, key: page.key ?? null, zone: page.zone, sections: page.sections.map((s) => s.id), path: here },
      section: null,
      t: makeT({ content, fallback: page.locale === def ? null : pageContent(contents, def, page), strict, locale: page.locale, onMissing: (k) => missing.add(`${page.locale}:${k}`) }),
      url,
      abs,
      asset: (p) => relHref(here, String(p).replace(/^\/+/, ''), { root: rootMode }),
      money: (cents) => formatMoney(cents, page.locale, site.pricing.currency),
      alternates: site.site.locales.map((l) => ({ locale: l, href: is404 ? href(urlOf(l, null)) : url({ locale: l }) })),
      assets: { css: href(cssPath), js: href(jsPath), theme: href(themePath) },
      year,
      today,
      strict,
      head: '',
      bodyEnd: '',
    };
    ctx.media = (key, o) => renderMedia(ctx, key, o);

    // sections
    const parts = [];
    const data = {};
    if (is404) {
      const nf = content.notFound;
      parts.push(html`<section class="section not-found" id="not-found"><div class="container"><h1>${nf.title}</h1><p>${nf.text}</p><p><a class="btn btn-primary" href="${href(urlOf(page.locale, null))}">${nf.cta}</a></p></div></section>`.toString());
    }
    for (const s of page.sections) {
      const mod = eng.registry[s.id];
      const sctx = { ...ctx, section: { id: s.id, variant: s.variant ?? null, props: s.props || {} } };
      try {
        parts.push(String(mod.render(sctx) ?? ''));
        const d = mod.clientData?.(sctx);
        if (d !== undefined) data[s.id] = d;
      } catch (e) {
        throw new BuildError(`Sección "${s.id}" (${page.locale}, ${page.type}${page.slug ? ' ' + page.slug : ''}): ${e.message}`, { cause: e });
      }
    }

    ctx.head = renderHead(ctx, { csp, base: contents[page.locale] });
    const payload = siteData(ctx, data);
    const { street, showStreet } = site.contact.address;
    if (street && !showStreet && JSON.stringify(payload).includes(street)) throw new BuildError(`#site-data contiene la calle con showStreet:false (${page.locale} ${page.type})`);
    ctx.bodyEnd = renderBodyEnd(ctx, payload, analytics);
    let out;
    try {
      out = String(eng.layout.renderPage(ctx, parts.join('\n')));
    } catch (e) {
      throw new BuildError(`Layout (${page.locale}, ${page.type}): ${e.message}`, { cause: e });
    }
    const file = page.file || `${here}index.html`;
    writeFile(join(outDir, file), out.endsWith('\n') ? out : out + '\n');
    rendered.push({ ...page, file, canonical: abs(here), html: out });
  }
  if (missing.size) warnings.push(`Textos sin traducir (se muestran como ⟦clave⟧): ${[...missing].slice(0, 20).join(', ')}${missing.size > 20 ? ` … (+${missing.size - 20})` : ''}`);

  // 7. SEO files
  const groups = [null, ...(site.landings || []).map((l) => l.slug), ...(site.pages || []).map((p) => p.slug)].map((slug) => ({
    urls: Object.fromEntries(site.site.locales.map((l) => [l, abs(urlOf(l, slug))])),
    xDefault: abs(urlOf(def, slug)),
  }));
  writeFile(join(outDir, 'sitemap.xml'), sitemapXml(groups));
  writeFile(join(outDir, 'robots.txt'), robotsTxt(site, abs('sitemap.xml')));
  writeFile(join(outDir, '_headers'), renderHeadersFile(config, analytics));
  const llms = llmsFiles(site, contents, { url: (l, slug) => abs(urlOf(l, slug)), money: (l) => (cents) => formatMoney(cents, l, site.pricing.currency) });
  writeFile(join(outDir, 'llms.txt'), llms.main);
  writeFile(join(outDir, 'llms-full.txt'), llms.full);

  // 8. strict post-checks (demo/verified/media without src already fail in validate --strict)
  const placeholders = rendered.reduce((n, p) => n + (p.html.match(/data-placeholder=/g) || []).length, 0);
  if (strict) {
    const problems = [];
    if (placeholders) problems.push(`${placeholders} placeholders (data-placeholder) en las páginas`);
    for (const p of rendered) if (p.html.includes('⟦')) problems.push(`${p.file} contiene ⟦…⟧ (texto sin traducir)`);
    if (problems.length) throw new BuildError(`--strict: no está listo para publicar:\n  - ${problems.join('\n  - ')}`);
  }
  const sizes = {
    html: Object.fromEntries(rendered.map((p) => [p.file, gzipSize(p.html)])),
    css: gzipSize(css),
    js: gzipSize(js),
    fonts: fonts.filter((f) => f.endsWith('.woff2')).reduce((n, f) => n + readFileSync(join(outDir, 'assets', 'fonts', f)).length, 0),
  };
  return {
    outDir,
    site,
    pages: rendered.map(({ html: _h, ...p }) => p),
    assets: { css: cssPath, js: jsPath, theme: themePath },
    files: walk(outDir),
    sizes,
    placeholders,
    warnings,
    fallbackLocales,
  };
}
