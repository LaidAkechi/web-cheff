// Vídeo de fondo: arranca solo si no se pide menos movimiento; el botón lo pausa (WCAG 2.2.2).
// aria-pressed="true" = pausado.
import { define } from '../boot.js';

define('video', (btn, ctx) => {
  const v = btn.parentElement.querySelector('video[data-autoplay]');
  v.muted = true; // iOS/Android solo permiten autoplay si la propiedad (no solo el atributo) está en silencio
  const set = (paused) => {
    btn.setAttribute('aria-pressed', String(paused));
    if (paused) v.pause();
    else v.play().catch(() => btn.setAttribute('aria-pressed', 'true'));
  };
  btn.addEventListener('click', () => set(!v.paused));
  set(ctx.reduceMotion());
});
