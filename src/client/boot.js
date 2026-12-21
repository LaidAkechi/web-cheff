// src/client/boot.js — arranque del IIFE: #site-data y módulos por data-module.
// La clase no-js → js la cambia theme-init.js (síncrono, antes del primer pintado: sin parpadeo).
import { tr } from '../lib/i18n.js';
import { notExpired, isoPlusDays } from '../lib/format.js';

const bootRegistry = [];

export function define(name, fn) {
  bootRegistry.push([name, fn]);
}

export function start() {
  const data = JSON.parse(document.getElementById('site-data').textContent);
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Campañas con fecha de fin (data-until): el build ya las quita si caducaron; aquí, si caducan después del build.
  const today = isoPlusDays(new Date(), 0);
  for (const el of document.querySelectorAll('[data-until]')) if (!notExpired(el.dataset.until, today)) el.hidden = true;
  const ctx = { data, locale: data.locale, t: (key, vars) => tr(data.t, key, vars), reduceMotion: () => mq.matches };
  for (const [name, fn] of bootRegistry) {
    for (const el of document.querySelectorAll(`[data-module~="${name}"]`)) {
      try {
        fn(el, ctx);
      } catch (e) {
        console.error(`[${name}]`, e);
      }
    }
  }
}
