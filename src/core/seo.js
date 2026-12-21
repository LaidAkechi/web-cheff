// src/core/seo.js — <head>, JSON-LD, #site-data, sitemap.xml, robots.txt. Owner: devops.
// Pure (strings in, strings out) and deterministic. llms.txt lives in llms.js.
// Fixed content reads (ADR-0009): validate.js guarantees every required key exists.
import { html, raw, attrs, jsonScript, esc } from './html.js';
import { pageDir, ogLocale } from './paths.js';
import { plain } from './i18n.js';

export const AI_CRAWLERS = ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot', 'Applebot-Extended'];
const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const OG_SIZE = { width: 1200, height: 630 };

/** Social profiles + Google Business, only real profile URLs (not bare domains). */
function sameAs(site) {
  const list = (site.social || []).map((s) => s.url).concat(site.seo?.googleBusinessUrl || []);
  return [...new Set(list.filter((u) => /^https?:\/\/[^/]+\/.+/.test(u)))];
}

function ratingAllowed(site) {
  return !site.demo && site.verified === true && site.seo?.includeRatingSchema === true && !!site.reviews?.rating && !!site.reviews?.count;
}

/** areaServed: one City per municipality of zones[].areaServed (zone name as Place otherwise), no duplicates. */
function areaServed(site, content, zone = null) {
  const out = new Map();
  for (const z of site.zones.filter((x) => x.fee !== null && (!zone || x.id === zone))) {
    if (z.areaServed) for (const name of z.areaServed) out.set(name, { '@type': 'City', name });
    else out.set(plain(content.zones[z.id].name), { '@type': 'Place', name: plain(content.zones[z.id].name) });
  }
  return [...out.values()];
}

/** "Mo-Su 10:00-23:00" (validated in validate.js) → OpeningHoursSpecification. */
function hoursSpec(spec) {
  const [days, time] = spec.split(' ');
  const [from, to = from] = days.split('-');
  const [opens, closes] = time.split('-');
  return { '@type': 'OpeningHoursSpecification', dayOfWeek: DAY_NAMES.slice(DAYS.indexOf(from), DAYS.indexOf(to) + 1), opens, closes };
}

/** dist path of the OG image of a page: landings[].ogImage, else seo.ogImage, else ''. */
function ogImagePath(site, page) {
  return (page.type === 'landing' && site.landings.find((l) => l.slug === page.slug).ogImage) || site.seo?.ogImage || '';
}

/* ------------------------------------------------------------------ JSON-LD */

/**
 * JSON-LD @graph for a page. `base` is the locale's home content: the business and the chef are the same
 * entity on every URL, so they never take the text of a landing. Service/FAQ/Breadcrumb use the page content.
 */
function jsonLd(ctx, base) {
  const { site, content, locale, page } = ctx;
  const home = ctx.abs('');
  const id = (frag) => `${home}#${frag}`;
  const canonical = ctx.abs(page.path);
  const brand = site.site.brand;
  const c = site.contact;
  const a = c.address;
  const wa = `https://wa.me/${c.whatsapp}`;
  const image = site.seo?.ogImage ? ctx.abs(site.seo.ogImage) : undefined;
  const prices = site.menus.map((m) => m.pricePerGuest).filter((n) => n != null); // "a medida" (null) has no price
  const currency = site.pricing.currency;
  const graph = [{ '@type': 'WebSite', '@id': id('website'), url: home, name: brand, inLanguage: site.site.locales, publisher: { '@id': id('business') } }];

  const business = {
    '@type': ['LocalBusiness', 'FoodEstablishment'],
    '@id': id('business'),
    name: brand,
    url: home,
    description: plain(base.meta.description),
    image,
    telephone: c.phone || undefined,
    email: c.email || undefined,
    priceRange: prices.length ? `${ctx.money(Math.min(...prices) * 100)}–${ctx.money(Math.max(...prices) * 100)}` : undefined,
    servesCuisine: site.seo?.servesCuisine?.length ? site.seo.servesCuisine : undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: a.showStreet ? a.street : undefined,
      postalCode: a.showStreet ? a.postalCode : undefined,
      addressLocality: a.locality,
      addressRegion: a.region,
      addressCountry: a.country,
    },
    geo: c.geo ? { '@type': 'GeoCoordinates', latitude: c.geo.lat, longitude: c.geo.lng } : undefined,
    areaServed: areaServed(site, base),
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'reservations',
      url: wa,
      telephone: c.phone || undefined,
      email: c.email || undefined,
      availableLanguage: site.site.locales,
      hoursAvailable: c.openingHours?.map(hoursSpec),
    },
    potentialAction: { '@type': 'ReserveAction', target: { '@type': 'EntryPoint', urlTemplate: wa } },
    foundingDate: site.site.foundedYear ? String(site.site.foundedYear) : undefined,
    founder: site.site.chefName ? { '@id': id('chef') } : undefined,
    sameAs: sameAs(site).length ? sameAs(site) : undefined,
    hasMap: c.mapsUrl || undefined,
  };
  if (ratingAllowed(site)) business.aggregateRating = { '@type': 'AggregateRating', ratingValue: site.reviews.rating, reviewCount: site.reviews.count, bestRating: 5 };
  graph.push(business);

  if (site.site.chefName) {
    const portrait = site.media?.['about.portrait']?.src;
    graph.push({
      '@type': 'Person',
      '@id': id('chef'),
      name: site.site.chefName,
      jobTitle: plain(base.about.jobTitle),
      description: base.about.bio ? plain(base.about.bio) : undefined, // third person (the visible bio is first person)
      knowsLanguage: site.site.locales,
      worksFor: { '@id': id('business') },
      image: portrait ? ctx.abs(portrait) : undefined,
    });
  }

  if (page.type !== 'legal') graph.push({
    '@type': 'Service',
    '@id': `${canonical}#service`,
    name: plain(content.meta.serviceName),
    serviceType: plain(content.about.jobTitle),
    description: plain(content.meta.description),
    provider: { '@id': id('business') },
    areaServed: areaServed(site, content, page.zone),
    inLanguage: locale,
    offers: site.menus.map((m) => ({
      '@type': 'Offer',
      name: plain(content.menus.items[m.id].name),
      description: content.menus.items[m.id].tagline ? plain(content.menus.items[m.id].tagline) : undefined,
      ...(m.pricePerGuest == null
        ? {} // menú a medida: Offer sin price (a consultar)
        : {
            price: m.pricePerGuest,
            priceCurrency: currency,
            priceSpecification: { '@type': 'UnitPriceSpecification', price: m.pricePerGuest, priceCurrency: currency, unitText: 'person', valueAddedTaxIncluded: site.pricing.vatIncluded },
          }),
      eligibleQuantity: m.minGuests ? { '@type': 'QuantitativeValue', minValue: m.minGuests, unitText: 'person' } : undefined,
      url: canonical,
    })),
  });

  const faq = content.faq?.items || [];
  if (page.sections.includes('faq') && faq.length) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${canonical}#faq`,
      inLanguage: locale,
      mainEntity: faq.map((i) => ({ '@type': 'Question', name: plain(i.q), acceptedAnswer: { '@type': 'Answer', text: plain(i.a) } })),
    });
  }

  if (page.type === 'landing') {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${canonical}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: brand, item: ctx.abs(pageDir({ locale, defaultLocale: site.site.defaultLocale })) },
        { '@type': 'ListItem', position: 2, name: plain(content.landing.name), item: canonical },
      ],
    });
  }
  // JSON round-trip drops the undefined optional fields
  return { '@context': 'https://schema.org', '@graph': JSON.parse(JSON.stringify(graph)) };
}

/* ------------------------------------------------------------------ head / body end */

/** demo and 404 → noindex, nofollow; legal pages → noindex, follow (they pass link equity but are not search results). */
function robots(site, page) {
  if (site.demo || page.type === '404') return 'noindex, nofollow';
  return page.type === 'legal' ? 'noindex, follow' : 'index, follow, max-image-preview:large';
}

/**
 * <head> fragment (everything except charset/viewport/css/fonts/favicon/theme script, which the layout emits).
 * Canonical and hreflang come from ctx.page. `base` = the locale's home content (see jsonLd).
 */
export function renderHead(ctx, { csp, base }) {
  const { site, content, locale, page } = ctx;
  const is404 = page.type === '404';
  const def = site.site.defaultLocale;
  const title = plain(content.meta.title);
  const description = plain(content.meta.description);
  const canonical = ctx.abs(page.path);
  const href = (l) => ctx.abs(pageDir({ locale: l, defaultLocale: def, slug: page.slug }));
  const image = ogImagePath(site, page) && ctx.abs(ogImagePath(site, page));
  const country = site.contact.address.country || 'ES';
  const themeColors = Object.entries(site.theme.tokens || {}).map(([mode, t]) => html`<meta name="theme-color" content="${t['--c-bg']}" media="(prefers-color-scheme: ${mode})">`);
  const og = [
    ['og:type', 'website'],
    ['og:site_name', site.site.brand],
    ['og:title', title],
    ['og:description', description],
    ...(is404 ? [] : [['og:url', canonical]]),
    ['og:locale', ogLocale(locale, country)],
    ...site.site.locales.filter((l) => l !== locale).map((l) => ['og:locale:alternate', ogLocale(l, country)]),
    ...(image ? [['og:image', image], ['og:image:width', OG_SIZE.width], ['og:image:height', OG_SIZE.height], ['og:image:alt', title]] : []),
  ];
  const tw = [
    ['twitter:card', image ? 'summary_large_image' : 'summary'],
    ['twitter:title', title],
    ['twitter:description', description],
    ...(image ? [['twitter:image', image]] : []),
  ];
  return html`<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="robots" content="${robots(site, page)}">
${is404 ? '' : html`<link rel="canonical" href="${canonical}">
${site.site.locales.map((l) => html`<link rel="alternate" hreflang="${l}" href="${href(l)}">
`)}<link rel="alternate" hreflang="x-default" href="${href(def)}">
`}${og.map(([p, c]) => html`<meta property="${p}" content="${c}">
`)}${tw.map(([n, c]) => html`<meta name="${n}" content="${c}">
`)}${themeColors.map((m) => html`${m}
`)}${is404 ? '' : html`<script type="application/ld+json">${raw(jsonScript(jsonLd(ctx, base)))}</script>
`}`.toString();
}

/** Payload of <script type="application/json" id="site-data"> (DECISIONS §3). */
export function siteData(ctx, sectionsData) {
  const { site, content, locale, page } = ctx;
  return {
    locale,
    defaultLocale: site.site.defaultLocale,
    currency: site.pricing.currency,
    whatsapp: site.contact.whatsapp,
    t: content.client,
    site: { pricing: site.pricing, menus: site.menus, extras: site.extras || [], zones: site.zones, leadTimeDays: site.site.leadTimeDays ?? 0 },
    sections: sectionsData,
    page: { type: page.type, slug: page.slug, zone: page.zone },
  };
}

export function renderBodyEnd(ctx, data, analytics) {
  const a = analytics
    ? html`<script defer${attrs({
        src: analytics.src,
        'data-domain': analytics.provider === 'plausible' ? analytics.domain || new URL(ctx.site.site.url).hostname : null,
        'data-website-id': analytics.provider === 'umami' ? analytics.websiteId : null,
      })}></script>
`
    : '';
  return html`<script type="application/json" id="site-data">${raw(jsonScript(data))}</script>
${a}<script defer src="${ctx.assets.js}"></script>`.toString();
}

/* ------------------------------------------------------------------ files */

/** sitemap.xml. groups: [{ urls: {locale: absUrl}, xDefault }] */
export function sitemapXml(groups) {
  const out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'];
  for (const g of groups) {
    for (const loc of Object.values(g.urls)) {
      out.push('  <url>', `    <loc>${esc(loc)}</loc>`);
      for (const [l, href] of Object.entries(g.urls)) out.push(`    <xhtml:link rel="alternate" hreflang="${esc(l)}" href="${esc(href)}"/>`);
      out.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(g.xDefault)}"/>`, '  </url>');
    }
  }
  out.push('</urlset>');
  return out.join('\n') + '\n';
}

export function robotsTxt(site, sitemapUrl) {
  if (site.demo) return '# demo:true → no indexar nada (DECISIONS §1)\nUser-agent: *\nDisallow: /\n';
  const block = site.seo?.aiCrawlers === 'block';
  const lines = [`# Crawlers de IA: ${block ? 'bloqueados' : 'permitidos'} (site.seo.aiCrawlers)`];
  for (const bot of AI_CRAWLERS) lines.push(`User-agent: ${bot}`, `${block ? 'Disallow' : 'Allow'}: /`, '');
  lines.push('User-agent: *', 'Allow: /', '', `Sitemap: ${sitemapUrl}`);
  return lines.join('\n') + '\n';
}
