import { define } from '../boot.js';

define('theme', (el) => {
  el.addEventListener('click', () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    el.setAttribute('aria-pressed', String(next === 'dark'));
    try {
      localStorage.setItem('theme', next);
    } catch (e) {}
  });
});
