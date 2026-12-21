// Header compacto al hacer scroll + menú móvil en <dialog> (con invokers nativos si existen).
import { define } from '../boot.js';

define('header', (el) => {
  let ticking = false;
  const update = () => {
    ticking = false;
    el.classList.toggle('is-compact', window.scrollY > 24);
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();

  const dialog = el.querySelector('dialog');
  const open = el.querySelector('.menu-btn');
  if (typeof dialog.showModal !== 'function') return;
  open.addEventListener('click', () => { if (!dialog.open) dialog.showModal(); });
  // Solo el botón de cerrar y los enlaces cierran (Escape lo gestiona <dialog>). El foco no se fuerza al
  // cerrar: tras un enlace, el punto de partida del Tab debe ser la sección de destino.
  dialog.addEventListener('click', (e) => {
    if (e.target.closest('[data-close], a[href^="#"]')) dialog.close();
  });
  const wide = window.matchMedia('(min-width: 64em)');
  wide.addEventListener('change', () => { if (wide.matches && dialog.open) dialog.close(); });
});
