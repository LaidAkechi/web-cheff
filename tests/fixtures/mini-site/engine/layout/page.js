import { html, raw } from '../../../../../src/core/html.js';

export const modules = ['theme'];

export function renderPage(ctx, bodyHtml) {
  const nav = ctx.site.sections.filter((s) => s.nav && ctx.page.sections.includes(s.id));
  return html`<!doctype html>
<html lang="${ctx.locale}" class="no-js" data-theme="${ctx.site.theme.defaultMode}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${raw(ctx.head)}
<link rel="stylesheet" href="${ctx.assets.css}">
<link rel="icon" href="${ctx.asset('favicon.svg')}" type="image/svg+xml">
<script src="${ctx.assets.theme}"></script>
</head>
<body>
<a class="skip" href="#main">${ctx.t('nav.skip')}</a>
<header class="site-header">
  <a class="brand" href="${ctx.url({ page: 'home' })}">${ctx.site.site.brand}</a>
  <nav aria-label="Main"><ul>${nav.map((s) => html`<li><a href="${ctx.url({ hash: s.id })}">${ctx.t(`nav.${s.id}`)}</a></li>`)}</ul></nav>
  <ul class="langs">${ctx.alternates.map((a) => html`<li><a href="${a.href}" hreflang="${a.locale}" lang="${a.locale}"${a.locale === ctx.locale ? raw(' aria-current="page"') : ''}>${ctx.site.site.localeNames[a.locale]}</a></li>`)}</ul>
  <button type="button" class="theme-toggle" data-module="theme" aria-pressed="false">${ctx.t('nav.theme')}</button>
</header>
<main id="main">
${raw(bodyHtml)}
</main>
<footer class="site-footer"><p>© ${ctx.year} ${ctx.site.site.brand}</p><ul>${(ctx.site.pages || []).map((p) => html`<li><a href="${ctx.url({ page: p.slug })}">${ctx.t(`legalPages.${p.key}.title`)}</a></li>`)}</ul></footer>
${raw(ctx.bodyEnd)}
</body>
</html>`;
}
