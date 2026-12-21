// Toggle claro/oscuro. theme-init.js aplica la preferencia guardada antes del primer pintado.
import { define } from '../boot.js';

define('theme', (btn) => {
  const root = document.documentElement;
  const sync = () => {
    const light = root.getAttribute('data-theme') === 'light';
    btn.setAttribute('aria-pressed', light ? 'true' : 'false');
    const bg = getComputedStyle(root).getPropertyValue('--c-bg').trim();
    if (bg) document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', bg));
  };
  sync();
  btn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('site-theme', next); } catch (e) { /* modo privado */ }
    sync();
  });
});
