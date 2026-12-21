// Carrusel de reseñas: scroll-snap nativo + botones prev/next (sin autoplay).
// aria-disabled en vez de disabled: el botón conserva el foco al llegar al final.
import { define } from '../boot.js';

define('carousel', (el, ctx) => {
  const track = el.querySelector('[data-track]');
  const btns = [...el.querySelectorAll('[data-dir]')];
  const atEnd = (dir) => (dir < 0 ? track.scrollLeft <= 2 : track.scrollLeft >= track.scrollWidth - track.clientWidth - 2);
  const sync = () => btns.forEach((b) => b.setAttribute('aria-disabled', String(atEnd(Number(b.dataset.dir)))));
  btns.forEach((b) => b.addEventListener('click', () => {
    const dir = Number(b.dataset.dir);
    if (atEnd(dir)) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: dir * (track.firstElementChild.getBoundingClientRect().width + gap), behavior: ctx.reduceMotion() ? 'auto' : 'smooth' });
  }));
  let raf = 0;
  track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); }, { passive: true });
  window.addEventListener('resize', sync, { passive: true });
  sync();
});
