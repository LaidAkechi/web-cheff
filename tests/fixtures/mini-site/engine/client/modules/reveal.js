import { define } from '../boot.js';

define('reveal', (el, ctx) => {
  if (!ctx.reduceMotion()) el.classList.add('is-revealed');
});
