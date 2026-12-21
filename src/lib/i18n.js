// src/lib/i18n.js — búsqueda de textos por ruta con puntos. PURO: sin import.

/** Sustituye {var}; las variables desconocidas se dejan tal cual. */
export function interpolate(str, vars) {
  const v = vars || {};
  return String(str).replace(/\{(\w+)\}/g, (m, k) => (v[k] == null ? m : String(v[k])));
}

/** Valor crudo en dict por ruta 'a.b.0.c' (admite índices de array). undefined si falta. */
export function lookup(dict, path) {
  let cur = dict;
  for (const k of String(path || '').split('.')) {
    if (cur == null || typeof cur !== 'object' || !(k in cur)) return undefined;
    cur = cur[k];
  }
  return cur;
}

/** tr(dict, 'a.b', {n:2}) → texto interpolado, o ⟦a.b⟧ si falta o no es texto. */
export function tr(dict, path, vars) {
  const val = lookup(dict, path);
  if (typeof val === 'string') return interpolate(val, vars);
  if (typeof val === 'number') return String(val);
  return `\u27E6${path}\u27E7`;
}
