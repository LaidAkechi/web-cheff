// FAB de WhatsApp: se oculta mientras el hero, la comanda o el contacto (con sus propios CTAs) están a la vista.
// Oculto = visibility:hidden en CSS, que también lo saca del orden de tabulación.
import { define } from '../boot.js';

define('fab', (fab) => {
  if (!('IntersectionObserver' in window)) return;
  const seen = new Set();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
    fab.classList.toggle('is-hidden', seen.size > 0);
  }, { threshold: 0.15 });
  ['configurator', 'hero', 'contact'].forEach((id) => { const t = document.getElementById(id); if (t) io.observe(t); });
});
