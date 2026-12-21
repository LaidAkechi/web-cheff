import { define } from '../boot.js';
import { waLink } from '../../lib/wa.js';

define('wa', (el, ctx) => {
  el.href = waLink(ctx.data.whatsapp, ctx.data.t.whatsapp.default);
});
