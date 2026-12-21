// «La velada»: el reloj sticky sigue al paso que cruza el centro de la pantalla (móvil, vertical)
// o al paso bajo el puntero (escritorio, horizontal).
import { define } from '../boot.js';

define('velada', (el) => {
  const steps = [...el.querySelectorAll('.j-step[data-time]')];
  const out = el.querySelector('[data-clock]');
  const clock = el.querySelector('.j-clock');
  if (!steps.length || !out || !clock || !('IntersectionObserver' in window)) return;
  const setTime = (step) => {
    const time = step.getAttribute('data-time') || '';
    const [h, m] = time.split(':').map(Number);
    if (!Number.isFinite(h)) return;
    const minutes = h * 60 + (m || 0);
    out.textContent = time;
    // Grados acumulados: las agujas siempre avanzan (no dan la vuelta hacia atrás a medianoche).
    clock.style.setProperty('--hd', `${minutes * 0.5}deg`);
    clock.style.setProperty('--md', `${minutes * 6}deg`);
    steps.forEach((s) => s.toggleAttribute('data-active', s === step));
    clock.classList.add('is-live');
  };
  const io = new IntersectionObserver((entries) => {
    const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (hit) setTime(hit.target);
  }, { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach((s) => {
    io.observe(s);
    s.addEventListener('pointerenter', () => setTime(s));
  });
  setTime(steps[0]);
});
