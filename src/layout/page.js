// src/layout/page.js — documento completo. Orden fijado en DECISIONS §3 (Layout).
import { html, raw } from '../core/html.js';
import { renderHeader } from './header.js';
import { renderFooter } from './footer.js';
import { icon } from './icons.js';
import { waHref } from './util.js';

export const modules = ['header', 'theme', 'fab'];

export function renderPage(ctx, bodyHtml) {
  const mode = ctx.site.theme.defaultMode === 'light' ? 'light' : 'dark';
  return String(html`<!doctype html>
<html lang="${ctx.locale}" class="no-js" data-theme="${mode}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${raw(ctx.head)}
<link rel="stylesheet" href="${ctx.assets.css}">
<link rel="preload" href="${ctx.asset('assets/fonts/spectral-latin-500.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="${ctx.asset('favicon.svg')}" type="image/svg+xml">
<script src="${ctx.assets.theme}"></script>
</head>
<body>
<a class="skip" href="#main">${ctx.t('ui.skip')}</a>
${renderHeader(ctx)}
<main id="main" tabindex="-1">
${raw(bodyHtml)}
</main>
${renderFooter(ctx)}
<a class="fab" data-module="fab" href="${waHref(ctx, 'default', {}, { source: 'fab' })}" rel="noopener">${icon('whatsapp')}<span class="fab-label">${ctx.t('ui.fab')}</span></a>
${raw(ctx.bodyEnd)}
</body>
</html>
`);
}
