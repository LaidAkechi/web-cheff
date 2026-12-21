// src/core/i18n.js — build-time translation helpers. Pure, no I/O. Owner: devops.
// Lookup and {var} interpolation come from src/lib/i18n.js (shared with the browser).
import { lookup, interpolate } from '../lib/i18n.js';

export const TODO_MARK = '⟦TODO⟧';

function isPlainObject(v) {
  return v != null && typeof v === 'object' && !Array.isArray(v);
}

/** Deep merge: objects merge recursively, arrays and scalars from `over` replace. Never mutates. */
export function deepMerge(base, over) {
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = isPlainObject(v) && isPlainObject(out[k]) ? deepMerge(out[k], v) : v;
  return out;
}

/** Recursively freeze an object (site and content are read-only for sections). */
export function deepFreeze(v) {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) {
    Object.freeze(v);
    for (const x of Object.values(v)) deepFreeze(x);
  }
  return v;
}

/**
 * Build t(key, vars): look up `key` in `content`, then in `fallback` (default locale).
 * Missing → strict: throws; otherwise returns ⟦key⟧ and calls onMissing(key).
 * Numbers are stringified; objects/arrays are returned as-is.
 */
export function makeT({ content, fallback, strict = false, locale = '', onMissing = () => {} }) {
  return function t(key, vars) {
    let v = lookup(content, key) ?? (fallback ? lookup(fallback, key) : undefined);
    if (v == null) {
      if (strict) throw new Error(`i18n: missing key "${key}" (locale ${locale})`);
      onMissing(key);
      return `⟦${key}⟧`;
    }
    if (typeof v === 'number' || typeof v === 'boolean') v = String(v);
    return typeof v === 'string' ? interpolate(v, vars) : v;
  };
}

/** Shape of an object as a sorted list of leaf paths (arrays indexed: faq.items.0.q). */
export function keyShape(obj, prefix = '', out = []) {
  if (Array.isArray(obj)) {
    if (!obj.length) out.push(`${prefix}[]`);
    obj.forEach((v, i) => keyShape(v, prefix ? `${prefix}.${i}` : String(i), out));
  } else if (isPlainObject(obj)) {
    const keys = Object.keys(obj);
    if (!keys.length && prefix) out.push(`${prefix}{}`);
    for (const k of keys) keyShape(obj[k], prefix ? `${prefix}.${k}` : k, out);
  } else {
    out.push(prefix);
  }
  return prefix ? out : out.sort();
}

/** Compare two shapes → { missing: in a not in b, extra: in b not in a }. */
export function shapeDiff(a, b) {
  const A = new Set(keyShape(a));
  const B = new Set(keyShape(b));
  return { missing: [...A].filter((k) => !B.has(k)), extra: [...B].filter((k) => !A.has(k)) };
}

/** Leaf strings that are empty or still carry the TODO mark → [{path, value}]. */
export function findUntranslated(obj, prefix = '', out = []) {
  if (Array.isArray(obj)) obj.forEach((v, i) => findUntranslated(v, prefix ? `${prefix}.${i}` : String(i), out));
  else if (isPlainObject(obj)) for (const [k, v] of Object.entries(obj)) findUntranslated(v, prefix ? `${prefix}.${k}` : k, out);
  else if (typeof obj === 'string' && (obj.trim() === '' || obj.includes(TODO_MARK) || obj.includes('⟦'))) out.push({ path: prefix, value: obj });
  return out;
}

/** Prefix every leaf string with a mark (new-locale). */
export function prefixStrings(obj, mark = `${TODO_MARK} `) {
  if (Array.isArray(obj)) return obj.map((v) => prefixStrings(v, mark));
  if (isPlainObject(obj)) return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, prefixStrings(v, mark)]));
  if (typeof obj === 'string') return obj.startsWith(mark) || obj === '' ? obj : mark + obj;
  return obj;
}

/** Plain text for meta/JSON-LD/llms.txt: drops the *énfasis* marks of headlines and collapses whitespace. */
export function plain(s) {
  return String(s ?? '').replace(/\*([^*\n]+)\*/g, '$1').replace(/\s+/g, ' ').trim();
}
