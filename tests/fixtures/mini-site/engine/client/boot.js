// Fixture boot: same contract as src/client/boot.js (define/start).
const registry = new Map();

export function define(name, fn) {
  registry.set(name, fn);
}

export function start() {
  const node = document.getElementById('site-data');
  const data = node ? JSON.parse(node.textContent) : {};
  document.documentElement.classList.replace('no-js', 'js');
  const ctx = { data, locale: data.locale, t: (k) => k, reduceMotion: () => matchMedia('(prefers-reduced-motion: reduce)').matches };
  for (const [name, fn] of registry) {
    for (const el of document.querySelectorAll(`[data-module~="${name}"]`)) {
      try {
        fn(el, ctx);
      } catch (e) {
        console.error(name, e);
      }
    }
  }
}
