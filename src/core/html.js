// src/core/html.js — HTML templating with escape-by-default.
// Owner: devops (bootstrapped by the moderator so both teams can start in parallel).
// Contract (frozen): esc, raw, isRaw, html``, attrs({}), jsonScript(data).

const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape any value for safe use in HTML text or a quoted attribute. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => MAP[c]);
}

class Raw {
  constructor(s) { this.s = String(s); }
  toString() { return this.s; }
}

/** Mark a string as trusted HTML (never pass user/content strings here). */
export function raw(s) {
  return s instanceof Raw ? s : new Raw(s ?? '');
}

export function isRaw(v) {
  return v instanceof Raw;
}

function part(v) {
  if (v == null || v === false || v === true) return '';
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(part).join('');
  return esc(v);
}

/** Tagged template: interpolations are escaped unless they are Raw (or arrays of Raw). */
export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) out += part(values[i]) + strings[i + 1];
  return new Raw(out);
}

/**
 * Attribute list with a leading space: `<div${attrs({ id: 'x', hidden: true, title: null })}>`
 * null/undefined/false are omitted; true renders a boolean attribute.
 */
export function attrs(obj) {
  return new Raw(
    Object.entries(obj || {})
      .filter(([, v]) => v != null && v !== false)
      .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`))
      .join('')
  );
}

/** Serialize data for a non-executable <script type="application/json|ld+json"> block. */
export function jsonScript(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
