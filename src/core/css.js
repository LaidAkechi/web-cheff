// src/core/css.js — CSS concatenation, theme tokens and a conservative minifier.
// Owner: devops. Order (DECISIONS §3): src/styles/*.css by name → active sections' style.css → tokens.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** CSS for site.theme.tokens (names/values checked by validate.js) inside @layer tokens. The default mode also applies to :root. */
function tokensCss(theme = {}) {
  const tokens = theme.tokens || {};
  const def = theme.defaultMode || 'dark';
  const modes = Object.keys(tokens).sort((a, b) => (a === def ? -1 : b === def ? 1 : a.localeCompare(b)));
  const blocks = modes.map((mode) => {
    const decls = Object.entries(tokens[mode]).map(([k, v]) => `${k}:${v}`);
    const scheme = mode === 'dark' || mode === 'light' ? `color-scheme:${mode};` : '';
    const sel = mode === def ? `:root,[data-theme=${mode}]` : `[data-theme=${mode}]`;
    return `${sel}{${scheme}${decls.join(';')}}`;
  });
  return `/* tokens: generado desde site.theme.tokens */\n@layer tokens{${blocks.join('')}}\n`;
}

/** Remove comments, collapse whitespace. Leaves ':' and selector combinators alone. */
function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim() + '\n';
}

/**
 * Build the single stylesheet.
 * @param {{stylesDir:string, sectionCss:string[], theme:object, minify?:boolean}} o
 */
export function buildCss({ stylesDir, sectionCss = [], theme, minify = true }) {
  const parts = [];
  const styles = readdirSync(stylesDir).filter((f) => f.endsWith('.css')).sort().map((f) => join(stylesDir, f));
  for (const f of [...styles, ...sectionCss]) parts.push(readFileSync(f, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n'));
  parts.push(tokensCss(theme));
  const css = parts.join('\n');
  return minify ? minifyCss(css) : css;
}

/** url(...) references inside CSS (for checking that fonts/images exist). */
export function cssUrls(css) {
  return [...css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)].map((m) => m[2]).filter((u) => !u.startsWith('data:'));
}
