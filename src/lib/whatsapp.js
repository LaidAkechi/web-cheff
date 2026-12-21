// src/lib/whatsapp.js — mensajes y enlaces de WhatsApp. PURO: sin import.

/**
 * Rellena {var} en la plantilla. Las líneas que contienen una variable vacía
 * (null, undefined o '') se eliminan, para que «Extras: {extras}» desaparezca si no hay.
 */
export function buildMessage(tpl, vars) {
  const v = vars || {};
  const empty = (k) => v[k] == null || v[k] === '';
  return String(tpl || '')
    .split('\n')
    .filter((line) => {
      const keys = line.match(/\{(\w+)\}/g) || [];
      return !keys.some((k) => empty(k.slice(1, -1)));
    })
    .map((line) => line.replace(/\{(\w+)\}/g, (_, k) => String(v[k])))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** https://wa.me/<solo dígitos>?text=<codificado> */
export function waLink(number, text) {
  const digits = String(number || '').replace(/\D/g, '');
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

function refPart(x) {
  return String(x == null ? '' : x)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 12);
}

/**
 * Código de seguimiento sin cookies.
 * refCode({ menu:'brasa', guests:8, origin:'sitges' }) → 'W-BRASA-8-SITGES'
 * refCode({ source:'hero' }) → 'W-HERO' · refCode({}) → 'W-WEB'
 * source = CTA o sección; origin = landing/página (vacío en la home).
 */
export function refCode(state) {
  const s = state || {};
  const parts = [refPart(s.source), refPart(s.menu), s.guests ? String(Math.round(Number(s.guests)) || '') : '', refPart(s.origin)].filter(Boolean);
  return ['W'].concat(parts.length ? parts : ['WEB']).join('-');
}
