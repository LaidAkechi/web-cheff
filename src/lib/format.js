// src/lib/format.js — formato de números, dinero y fechas. PURO: sin import.
// locale y currency vienen validados (ISO 4217): Intl no lanza.

/** 24000 → «240 €» (es) · «€240» (en). Sin decimales si son céntimos redondos. */
export function formatMoney(cents, locale, currency) {
  const d = cents % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: d, maximumFractionDigits: d }).format(cents / 100);
}

/** Número con separadores del idioma (850 → «850», 4.9 → «4,9» en es). */
export function formatNumber(value, locale, digits) {
  const d = digits ?? (Number.isInteger(value) ? 0 : 1);
  return new Intl.NumberFormat(locale, { minimumFractionDigits: d, maximumFractionDigits: d }).format(value);
}

/** Cifra con sufijo: «90 %» (es/ca, espacio duro) · «90%» (en) · «850+». */
export function formatStat(value, suffix, locale) {
  if (suffix === '%') return new Intl.NumberFormat(locale, { style: 'percent' }).format(value / 100);
  return formatNumber(value, locale) + (suffix || '');
}

/** '2026-03-14' → «sáb, 14/3» (es). Devuelve '' si la fecha no es válida (entrada del usuario). */
export function formatDateShort(iso, locale) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
  if (d.getUTCMonth() !== +m[2] - 1) return '';
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' }).format(d);
}

/** Fecha local + n días en ISO (YYYY-MM-DD). `now` se inyecta para que sea testeable. */
export function isoPlusDays(now, days) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Vigencia por fecha ISO: true si no hay `until` o `today` (AAAA-MM-DD) no lo ha pasado. Build y cliente. */
export function notExpired(until, today) {
  return !until || today <= until;
}
