// src/core/csp.js — security headers from deploy/headers.json (single source of truth).
// Owner: devops. Consumers: seo.js (<meta> CSP), build.js (dist/_headers), scripts/serve.js.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function loadHeadersConfig(root) {
  return JSON.parse(readFileSync(join(root, 'deploy', 'headers.json'), 'utf8'));
}

/** Resolve the analytics script for a site, or null when disabled. */
export function analyticsInfo(site, config) {
  const a = site.analytics || {};
  if (!a.provider || a.provider === 'none') return null;
  const preset = (config.analytics || {})[a.provider];
  if (!preset) throw new Error(`analytics.provider "${a.provider}" desconocido (none|${Object.keys(config.analytics || {}).join('|')})`);
  const src = a.src || preset.src;
  return { provider: a.provider, src, origin: new URL(src).origin, directives: preset.directives, domain: a.domain || '', websiteId: a.websiteId || '' };
}

/** CSP string (analytics origins merged in). forMeta drops directives that <meta> ignores (frame-ancestors…). */
export function cspString(config, { analytics = null, forMeta = false } = {}) {
  const d = { ...config.csp };
  for (const name of analytics?.directives || []) d[name] = [...(d[name] || []).filter((v) => v !== "'none'"), analytics.origin];
  const skip = new Set(forMeta ? config.metaExclude || [] : []);
  return Object.entries(d)
    .filter(([k]) => !skip.has(k))
    .map(([k, v]) => `${k} ${v.join(' ')}`)
    .join('; ');
}

/** Rules with '@csp' resolved → [{path, headers}] */
export function resolvedRules(config, analytics = null) {
  const csp = cspString(config, { analytics });
  return config.rules.map((r) => ({
    path: r.path,
    headers: Object.fromEntries(Object.entries(r.headers).map(([k, v]) => [k, v === '@csp' ? csp : v])),
  }));
}

/** Text of dist/_headers (Cloudflare Pages / Netlify format). */
export function renderHeadersFile(config, analytics = null) {
  const lines = ['# Generado por el build desde deploy/headers.json. No editar a mano.'];
  for (const r of resolvedRules(config, analytics)) {
    lines.push(r.path);
    for (const [k, v] of Object.entries(r.headers)) lines.push(`  ${k}: ${v}`);
  }
  return lines.join('\n') + '\n';
}

function globToRegExp(glob) {
  return new RegExp('^' + glob.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$');
}

/** Headers for a URL path, later rules overriding earlier ones (same semantics serve.js uses). */
export function headersForPath(rules, urlPath) {
  const out = {};
  for (const r of rules) if (globToRegExp(r.path).test(urlPath)) Object.assign(out, r.headers);
  return out;
}
