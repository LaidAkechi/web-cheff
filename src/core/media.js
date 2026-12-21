// src/core/media.js — FOTO/VÍDEO: placeholder visible o <img>/<video> real.
// Owner: fullstack. ctx.media(key, opts) === renderMedia(ctx, key, opts).
import { html, attrs } from './html.js';

export const RATIOS = ['1/1', '4/5', '3/4', '4/3', '3/2', '16/9', '9/16', '21/9'];
export const FOCALS = ['top', 'center', 'bottom'];
export const SPANS = ['tall', 'wide', 'big'];

/**
 * renderMedia(ctx, key, opts) — opts: { priority, autoplay, decorative, class }.
 * site.media[key] ya viene validado (type, ratio, focal, span; width/height en fotos).
 * autoplay no emite el atributo: lo arranca el módulo de cliente `video` si no se pide menos movimiento.
 */
export function renderMedia(ctx, key, opts = {}) {
  const m = ctx.site.media[key];
  const cls = [`r-${m.ratio.replace('/', '-')}`, `f-${m.focal || 'center'}`, m.span && `span-${m.span}`, opts.class].filter(Boolean).join(' ');
  const hint = ctx.content.media[key];

  if (!m.src) {
    const label = ctx.t(`ui.ph.${m.type}`);
    const a11y = opts.decorative
      ? { 'aria-hidden': 'true' }
      : { role: 'img', 'aria-label': `${ctx.t('ui.ph.pending')}: ${label.toLowerCase()} — ${hint}` };
    return html`<figure${attrs({ class: `ph ${cls}`, 'data-placeholder': m.type, 'data-key': key, ...a11y })}><span class="ph-tape" aria-hidden="true"><b>${label}</b> · ${m.ratio.replace('/', ':')}</span><span class="ph-hint" aria-hidden="true">${hint}</span></figure>`;
  }

  const size = { width: m.width, height: m.height };
  if (m.type === 'video') {
    const auto = !!opts.autoplay;
    return html`<video${attrs({
      class: `media ${cls}`,
      muted: true,
      playsinline: true,
      preload: 'none',
      poster: m.poster ? ctx.asset(m.poster) : null,
      ...size,
      'data-autoplay': auto ? '' : null,
      loop: auto,
      controls: !auto,
      'aria-label': opts.decorative ? null : hint,
      'aria-hidden': opts.decorative ? 'true' : null,
    })}><source${attrs({ src: ctx.asset(m.src), type: /\.webm$/i.test(m.src) ? 'video/webm' : 'video/mp4' })}>${
      m.captions ? html`<track${attrs({ kind: 'captions', src: ctx.asset(m.captions), srclang: ctx.locale, default: true })}>` : ''
    }</video>`;
  }

  return html`<img${attrs({
    class: `media ${cls}`,
    src: ctx.asset(m.src),
    alt: opts.decorative ? '' : hint,
    ...size,
    loading: opts.priority ? 'eager' : 'lazy',
    fetchpriority: opts.priority ? 'high' : null,
    decoding: 'async',
  })}>`;
}
