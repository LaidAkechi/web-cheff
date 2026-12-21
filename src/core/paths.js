// src/core/paths.js — page locations in dist/ and relative/absolute URL helpers. Pure, no I/O.
// Owner: devops.
//
// A "page dir" is a POSIX path relative to dist/, '' for the root, always ending in '/' otherwise:
//   home es (default) → ''          home ca → 'ca/'
//   landing es        → 'sitges/'   landing ca → 'ca/sitges/'

/** Directory (relative to dist/) of a page. */
export function pageDir({ locale, defaultLocale, slug = null }) {
  const prefix = locale === defaultLocale ? '' : `${locale}/`;
  return slug ? `${prefix}${slug}/` : prefix;
}

/**
 * Relative href from page dir `fromDir` to dist path `to` ('ca/', 'assets/app.css', '' = root).
 * target 'file' appends index.html to directory links so file:// navigation works.
 * root 'absolute' (404 page) returns '/'-rooted paths because 404.html is served at any depth.
 */
export function relHref(fromDir, to, { target = 'web', root = 'relative' } = {}) {
  let path = to;
  if (target === 'file' && (path === '' || path.endsWith('/'))) path += 'index.html';
  if (root === 'absolute') return '/' + path;
  const out = '../'.repeat(fromDir.split('/').filter(Boolean).length) + path;
  return out === '' ? './' : out;
}

/** Absolute URL from site.url and a dist path. */
export function absUrl(siteUrl, path = '') {
  const base = String(siteUrl || '').replace(/\/+$/, '');
  return `${base}/${String(path).replace(/^\/+/, '')}`;
}

/** Map a site locale to an Open Graph locale (es → es_ES). */
export function ogLocale(locale, country = 'ES') {
  if (/^[a-z]{2}[_-][A-Za-z]{2}$/.test(locale)) return locale.replace('-', '_');
  const known = { es: 'es_ES', ca: 'ca_ES', en: 'en_GB', fr: 'fr_FR', de: 'de_DE', it: 'it_IT', pt: 'pt_PT', eu: 'eu_ES', gl: 'gl_ES', nl: 'nl_NL' };
  return known[locale] || `${locale}_${country}`;
}
