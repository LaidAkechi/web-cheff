// src/core/validate.js — the single schema of site.json + content (ADR-0010: one rule, one place). Owner: devops.
// Returns { errors:[], warnings:[] }. Pure (no I/O): the caller loads site/contents/registry.
import { lookup } from '../lib/i18n.js';
import { deepMerge, plain } from './i18n.js';
import { RATIOS, FOCALS, SPANS } from './media.js';

const MEDIA_TYPES = ['photo', 'video'];
const MODES = ['dark', 'light'];
const ANALYTICS = ['none', 'plausible', 'umami'];
// Analytics providers that set cookies: they would need a consent banner, which the engine does not have (v2).
// Plausible and Umami are cookieless, so the list is empty today.
export const COOKIE_PROVIDERS = [];
const PAGE_TYPES = ['legal'];
const RESERVED = ['assets', 'media', 'fonts', 'home'];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const LIMITS = { title: 60, description: 155, titleMin: 10, descriptionMin: 50 };
const PATH = /^[\w./-]+$/; // relative path inside dist (media/og.jpg)
const DAY = '(Mo|Tu|We|Th|Fr|Sa|Su)';
const HOURS = new RegExp(`^${DAY}(-${DAY})? \\d\\d:\\d\\d-\\d\\d:\\d\\d$`);

const isObj = (v) => v != null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string';
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LOCALE = /^[a-z]{2,3}(?:-[A-Z]{2})?$/;

export function validateSite(site, contents, registry, { strict = false } = {}) {
  const errors = [];
  const warnings = [];
  const err = (m) => errors.push(m);
  const warn = (m) => (strict ? errors : warnings).push(m);
  const need = (cond, m) => cond || err(m);

  need(isObj(site), 'site.json debe ser un objeto');
  if (!isObj(site)) return { errors, warnings };
  need(typeof site.demo === 'boolean', 'demo debe ser booleano');
  need(typeof site.verified === 'boolean', 'verified debe ser booleano');

  // site
  const s = site.site;
  need(isObj(s), 'falta el bloque "site"');
  if (isObj(s)) {
    need(isStr(s.brand) && s.brand.trim(), 'site.brand es obligatorio');
    need(isStr(s.url) && /^https:\/\/[^/\s]+(\/[^\s]*)?$/.test(s.url) && !s.url.endsWith('/'), 'site.url debe ser https://dominio sin barra final');
    need(Array.isArray(s.locales) && s.locales.length > 0, 'site.locales debe ser una lista no vacía');
    if (Array.isArray(s.locales)) {
      need(s.locales.includes(s.defaultLocale), `site.locales debe incluir defaultLocale "${s.defaultLocale}"`);
      need(new Set(s.locales).size === s.locales.length, 'site.locales tiene duplicados');
      for (const l of s.locales) {
        need(LOCALE.test(l), `site.locales: código inválido "${l}"`);
        if (s.localeNames) need(isStr(s.localeNames[l]), `site.localeNames.${l} falta`);
      }
    }
    if (s.leadTimeDays != null) need(Number.isInteger(s.leadTimeDays) && s.leadTimeDays >= 0, 'site.leadTimeDays debe ser entero ≥ 0');
    if (s.foundedYear != null) need(Number.isInteger(s.foundedYear), 'site.foundedYear debe ser entero');
  }

  // contact
  const c = site.contact;
  need(isObj(c), 'falta el bloque "contact"');
  if (isObj(c)) {
    need(isStr(c.whatsapp) && /^\d{8,15}$/.test(c.whatsapp), 'contact.whatsapp: solo dígitos con prefijo de país, sin + ni espacios (8–15)');
    if (c.email != null) need(isStr(c.email) && EMAIL.test(c.email), 'contact.email inválido');
    const a = c.address;
    need(isObj(a), 'contact.address es obligatorio');
    if (isObj(a)) {
      need(typeof a.showStreet === 'boolean', 'contact.address.showStreet debe ser booleano');
      need(isStr(a.locality) && a.locality, 'contact.address.locality es obligatorio');
      if (a.country != null) need(/^[A-Z]{2}$/.test(a.country), 'contact.address.country: código ISO de 2 letras');
    }
    if (c.geo != null) need(isNum(c.geo.lat) && isNum(c.geo.lng) && Math.abs(c.geo.lat) <= 90 && Math.abs(c.geo.lng) <= 180, 'contact.geo: lat/lng numéricos');
    if (c.mapsUrl) need(/^https:\/\//.test(c.mapsUrl), 'contact.mapsUrl debe ser https');
    if (c.openingHours != null) need(Array.isArray(c.openingHours) && c.openingHours.every((h) => HOURS.test(h)), 'contact.openingHours: lista de "Mo-Su 10:00-23:00"');
  }

  // social
  if (site.social != null) {
    need(Array.isArray(site.social), 'social debe ser una lista');
    for (const [i, x] of (site.social || []).entries()) need(isStr(x.network) && isStr(x.url) && /^https:\/\//.test(x.url), `social[${i}]: network y url https obligatorios`);
  }

  // theme
  const th = site.theme;
  need(isObj(th) && MODES.includes(th.defaultMode), `theme.defaultMode debe ser ${MODES.join('|')}`);
  if (isObj(th?.tokens)) {
    for (const [mode, t] of Object.entries(th.tokens)) {
      need(MODES.includes(mode), `theme.tokens.${mode}: modo desconocido`);
      for (const [k, v] of Object.entries(t || {})) {
        need(/^--[a-z0-9][a-z0-9-]*$/i.test(k), `theme.tokens.${mode}: nombre inválido "${k}"`);
        need(isStr(v) && /^[^;{}<>]+$/.test(v), `theme.tokens.${mode}.${k}: valor inválido`);
      }
    }
    if (th.tokens.dark && th.tokens.light) {
      const a = Object.keys(th.tokens.dark).sort().join();
      const b = Object.keys(th.tokens.light).sort().join();
      need(a === b, 'theme.tokens.dark y .light deben definir los mismos tokens');
    }
  }

  // seo / analytics
  const seo = site.seo || {};
  if (seo.aiCrawlers != null) need(['allow', 'block'].includes(seo.aiCrawlers), 'seo.aiCrawlers debe ser allow|block');
  if (seo.ogImage) need(PATH.test(seo.ogImage) && !seo.ogImage.startsWith('/'), 'seo.ogImage: ruta relativa dentro de dist (media/og.jpg)');
  for (const k of ['googleBusinessUrl', 'reviewWriteUrl']) if (seo[k]) need(/^https:\/\//.test(seo[k]), `seo.${k} debe ser https`);
  if (site.demo && seo.includeRatingSchema) err('seo.includeRatingSchema no puede ser true con demo:true');
  if (!site.verified && seo.includeRatingSchema) err('seo.includeRatingSchema requiere verified:true');
  const an = site.analytics || { provider: 'none' };
  need(ANALYTICS.includes(an.provider || 'none'), `analytics.provider debe ser ${ANALYTICS.join('|')}`);
  if (an.provider === 'umami') need(isStr(an.websiteId) && an.websiteId, 'analytics.websiteId es obligatorio con umami');
  if (an.src) need(/^https:\/\//.test(an.src), 'analytics.src debe ser https');
  if (COOKIE_PROVIDERS.includes(an.provider)) err(`analytics.provider "${an.provider}" usa cookies: exige un banner de consentimiento (RGPD/LSSI) que el motor aún no tiene (v2). Usa plausible, umami o none`);

  // legal entity (LSSI-CE art. 10): published on the legal pages
  const le = site.legalEntity;
  need(isObj(le), 'falta el bloque "legalEntity" (titular de la web: name, taxId, address, email)');
  if (isObj(le)) {
    for (const k of ['name', 'taxId', 'address']) need(isStr(le[k]) && le[k].trim(), `legalEntity.${k} es obligatorio`);
    need(isStr(le.email) && EMAIL.test(le.email), 'legalEntity.email inválido');
    if (le.updated != null) need(isStr(le.updated) && /^\d{4}-\d\d-\d\d$/.test(le.updated), 'legalEntity.updated: fecha AAAA-MM-DD');
    if (strict && (Object.values(le).some((v) => isStr(v) && /EJEMPLO/i.test(v)) || le.taxId === '00000000T')) err('legalEntity contiene datos de ejemplo (EJEMPLO o NIF 00000000T): pon los datos fiscales reales');
  }

  // budgets
  if (site.budgets != null) for (const [k, v] of Object.entries(site.budgets)) need(isNum(v) && v > 0, `budgets.${k} debe ser un número > 0`);

  // catalog: menus / extras / zones / pricing / occasions
  const ids = (list, what) => {
    const out = new Set();
    for (const [i, x] of (list || []).entries()) {
      need(isStr(x?.id) && /^[a-z][a-z0-9-]*$/i.test(x.id), `${what}[${i}].id inválido`);
      need(!out.has(x?.id), `${what}: id duplicado "${x?.id}"`);
      out.add(x?.id);
    }
    return out;
  };
  need(Array.isArray(site.menus) && site.menus.length > 0, 'menus debe ser una lista no vacía');
  const menuIds = ids(site.menus, 'menus');
  for (const m of site.menus || []) {
    need(m.pricePerGuest === null || (isNum(m.pricePerGuest) && m.pricePerGuest > 0), `menus.${m.id}.pricePerGuest debe ser > 0 (euros) o null (a medida, a consultar)`);
    if (m.minGuests != null) need(Number.isInteger(m.minGuests) && m.minGuests >= 1, `menus.${m.id}.minGuests entero ≥ 1`);
    if (m.courses != null) need(Number.isInteger(m.courses) && m.courses >= 1, `menus.${m.id}.courses entero ≥ 1`);
    if (m.diet != null) need(Array.isArray(m.diet), `menus.${m.id}.diet debe ser lista`);
  }
  const extraIds = ids(site.extras, 'extras');
  for (const e of site.extras || []) {
    const per = e.pricePerGuest != null;
    const flat = e.flat != null;
    need(per !== flat, `extras.${e.id}: usa pricePerGuest o flat (uno solo)`);
    need(isNum(per ? e.pricePerGuest : e.flat) && (per ? e.pricePerGuest : e.flat) >= 0, `extras.${e.id}: precio ≥ 0`);
  }
  const zoneIds = ids(site.zones, 'zones');
  need(zoneIds.size > 0, 'zones debe tener al menos una zona');
  for (const z of site.zones || []) {
    need(z.fee === null || (isNum(z.fee) && z.fee >= 0), `zones.${z.id}.fee: número ≥ 0 o null (a consultar)`);
    if (z.areaServed != null) need(Array.isArray(z.areaServed) && z.areaServed.every((n) => isStr(n) && n.trim()), `zones.${z.id}.areaServed: lista de municipios (strings)`);
  }
  const p = site.pricing;
  need(isObj(p), 'falta el bloque "pricing"');
  if (isObj(p)) {
    need(/^[A-Z]{3}$/.test(p.currency || ''), 'pricing.currency: código ISO 4217');
    need(Number.isInteger(p.minGuests) && p.minGuests >= 1, 'pricing.minGuests entero ≥ 1');
    need(Number.isInteger(p.quoteMaxGuests) && p.quoteMaxGuests >= p.minGuests, 'pricing.quoteMaxGuests ≥ minGuests');
    need(Number.isInteger(p.defaultGuests) && p.defaultGuests >= p.minGuests && p.defaultGuests <= p.quoteMaxGuests, 'pricing.defaultGuests dentro de [minGuests, quoteMaxGuests]');
    need(menuIds.has(p.defaultMenu), `pricing.defaultMenu "${p.defaultMenu}" no existe en menus`);
    if (p.minimumSpend != null) need(isNum(p.minimumSpend) && p.minimumSpend >= 0, 'pricing.minimumSpend ≥ 0');
    for (const m of site.menus || []) if (m.minGuests && isNum(p.quoteMaxGuests)) need(m.minGuests <= p.quoteMaxGuests, `menus.${m.id}.minGuests > quoteMaxGuests`);
  }
  for (const o of site.occasions || []) {
    need(isStr(o.id), 'occasions[].id obligatorio');
    if (o.menu != null) need(menuIds.has(o.menu), `occasions.${o.id}.menu "${o.menu}" no existe`);
    if (o.guests != null && isObj(p)) need(Number.isInteger(o.guests) && o.guests >= p.minGuests && o.guests <= p.quoteMaxGuests, `occasions.${o.id}.guests fuera de rango`);
    if (o.extras != null) for (const x of o.extras) need(extraIds.has(x), `occasions.${o.id}: extra "${x}" no existe`);
  }

  // media
  for (const [key, m] of Object.entries(site.media || {})) {
    need(/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/i.test(key), `media: clave inválida "${key}"`);
    need(MEDIA_TYPES.includes(m.type), `media.${key}.type debe ser ${MEDIA_TYPES.join('|')}`);
    need(RATIOS.includes(m.ratio), `media.${key}.ratio "${m.ratio}" no está en la lista cerrada (${RATIOS.join(' ')})`);
    if (m.focal != null) need(FOCALS.includes(m.focal), `media.${key}.focal "${m.focal}" no permitido (${FOCALS.join('|')})`);
    if (m.span != null) need(SPANS.includes(m.span), `media.${key}.span "${m.span}" no permitido (${SPANS.join('|')})`);
    for (const f of ['src', 'poster']) if (m[f]) need(PATH.test(m[f]) && !m[f].startsWith('/') && !m[f].includes('..'), `media.${key}.${f}: ruta relativa a dist (media/…)`);
    if (m.src && m.type === 'photo') need(Number.isInteger(m.width) && Number.isInteger(m.height), `media.${key}: width y height obligatorios con src (evita CLS)`);
  }
  const demoMedia = Object.entries(site.media || {}).filter(([, m]) => /^media\/demo\//.test(m.src || '')).map(([k]) => k);
  if (demoMedia.length) warn(`${demoMedia.length} medio(s) de demostración (media/demo/): ${demoMedia.join(', ')}`);
  const noSrc = Object.entries(site.media || {}).filter(([, m]) => !m.src).map(([k]) => k);
  if (noSrc.length) warn(`${noSrc.length} medio(s) sin src (placeholder): ${noSrc.join(', ')}`);

  // campaign (opcional): banner de temporada en el hero, oculto a partir de `until`
  const camp = site.campaign;
  if (camp != null) {
    need(isObj(camp) && typeof camp.enabled === 'boolean', 'campaign.enabled debe ser booleano');
    if (camp?.until != null) need(isStr(camp.until) && /^\d{4}-\d{2}-\d{2}$/.test(camp.until), 'campaign.until debe ser una fecha AAAA-MM-DD');
    if (camp?.template != null) need(isStr(camp.template) && /^[a-z][a-zA-Z0-9]*$/.test(camp.template), 'campaign.template: nombre de plantilla de client.whatsapp o null');
  }

  // sections
  need(Array.isArray(site.sections) && site.sections.length > 0, 'sections debe ser una lista no vacía');
  const sectionIds = new Set();
  for (const [i, x] of (site.sections || []).entries()) {
    need(isStr(x.id), `sections[${i}].id obligatorio`);
    need(!sectionIds.has(x.id), `sections: id duplicado "${x.id}"`);
    sectionIds.add(x.id);
    need(!!registry[x.id], `sections: "${x.id}" no existe en el registro (src/sections/index.js)`);
    for (const key of x.props?.items || []) if (typeof key === 'string' && site.media && /\./.test(key)) need(!!site.media[key], `sections.${x.id}.props.items: media "${key}" no existe`);
  }
  if (!(site.sections || []).some((x) => x.enabled)) err('sections: no hay ninguna sección activa');

  // landings
  const slugs = new Set();
  for (const [i, l] of (site.landings || []).entries()) {
    need(isStr(l.slug) && SLUG.test(l.slug), `landings[${i}].slug inválido (minúsculas, dígitos y guiones)`);
    need(!slugs.has(l.slug), `landings: slug duplicado "${l.slug}"`);
    need(!(site.site?.locales || []).includes(l.slug) && !RESERVED.includes(l.slug), `landings: el slug "${l.slug}" choca con una carpeta reservada`);
    slugs.add(l.slug);
    if (l.zone != null) need(zoneIds.has(l.zone), `landings.${l.slug}.zone "${l.zone}" no existe en zones`);
    need(Array.isArray(l.sections) && l.sections.length > 0, `landings.${l.slug}.sections debe ser una lista no vacía`);
    for (const id of l.sections || []) need(sectionIds.has(id), `landings.${l.slug}: sección "${id}" no está en sections`);
    if (l.ogImage != null) need(isStr(l.ogImage) && PATH.test(l.ogImage) && !l.ogImage.startsWith('/'), `landings.${l.slug}.ogImage: ruta relativa dentro de dist`);
  }

  // pages[] (legal): same URL scheme as landings, so slugs share one namespace
  if (site.pages != null) need(Array.isArray(site.pages), 'pages debe ser una lista');
  const pageKeys = [];
  for (const [i, pg] of (Array.isArray(site.pages) ? site.pages : []).entries()) {
    need(isStr(pg.slug) && SLUG.test(pg.slug), `pages[${i}].slug inválido (minúsculas, dígitos y guiones)`);
    need(!slugs.has(pg.slug), `pages: el slug "${pg.slug}" está repetido o choca con una landing`);
    need(!(site.site?.locales || []).includes(pg.slug) && !RESERVED.includes(pg.slug), `pages: el slug "${pg.slug}" choca con una carpeta reservada`);
    slugs.add(pg.slug);
    need(PAGE_TYPES.includes(pg.type), `pages.${pg.slug}.type debe ser ${PAGE_TYPES.join('|')}`);
    need(isStr(pg.key) && /^[a-z][a-zA-Z0-9]*$/.test(pg.key), `pages.${pg.slug}.key inválido (camelCase: legalNotice)`);
    pageKeys.push(pg.key);
  }
  if (pageKeys.length) need(!!registry.legal, 'pages: las páginas legales necesitan la sección "legal" en el registro (src/sections/index.js)');

  // content (per locale, and merged per landing): every key the engine reads (seo.js, llms.js, build.js)
  const required = [
    'meta.serviceName', 'about.jobTitle', 'notFound.title', 'notFound.text', 'notFound.cta',
    'client.whatsapp.default', 'client.whatsapp.menu', 'client.whatsapp.comanda',
    ...(site.menus || []).map((m) => `menus.items.${m.id}.name`),
    ...(site.zones || []).map((z) => `zones.${z.id}.name`),
    ...(site.extras || []).map((e) => `extras.${e.id}.name`),
    ...(site.landings || []).map((l) => `landings.${l.slug}.landing.name`),
    ...pageKeys.flatMap((k) => [`legalPages.${k}.title`, `legalPages.${k}.meta.title`, `legalPages.${k}.meta.description`]),
    ...((site.menus || []).some((m) => m.pricePerGuest === null) ? ['menus.onRequest'] : []),
    ...(site.campaign?.enabled ? ['campaign.text', 'campaign.cta', `client.whatsapp.${site.campaign.template || 'default'}`] : []),
  ];
  for (const l of site.site?.locales || []) {
    const content = contents[l];
    const where = `content/${l}.json`;
    checkMeta(content, where, err);
    for (const k of required) need(isStr(lookup(content, k)) && lookup(content, k).trim(), `${where}: falta ${k}`);
    for (const k of Object.keys(site.media || {})) need(isStr(content.media?.[k]), `${where}: falta media["${k}"] (pista o alt)`);
    const facts = lookup(content, 'about.facts');
    if (facts != null) need(Array.isArray(facts) && facts.every(isStr), `${where}: about.facts debe ser una lista de strings «Etiqueta: valor»`);
    const items = lookup(content, 'faq.items');
    if (items != null) {
      need(Array.isArray(items), `${where}: faq.items debe ser lista`);
      for (const [i, it] of (Array.isArray(items) ? items : []).entries()) need(isStr(it?.q) && isStr(it?.a), `${where}: faq.items[${i}] necesita q y a`);
    }
    for (const k of Object.keys(content.landings || {})) need((site.landings || []).some((l) => l.slug === k), `${where}: landings.${k} no existe en site.landings`);
    const titles = new Set([plain(lookup(content, 'meta.title'))]);
    for (const land of site.landings || []) {
      const over = lookup(content, `landings.${land.slug}`);
      if (!over) continue; // already reported by `required` (landing.name)
      const merged = deepMerge(content, over);
      checkMeta(merged, `${where} → landings.${land.slug}`, err);
      const t = plain(lookup(merged, 'meta.title'));
      need(!titles.has(t), `${where}: landings.${land.slug}.meta.title repite otro título ("${t}")`);
      titles.add(t);
    }
    for (const k of pageKeys) {
      const meta = lookup(content, `legalPages.${k}.meta`);
      if (!meta) continue; // reported by `required`
      checkMeta({ meta }, `${where} → legalPages.${k}`, err);
      const t = plain(meta.title);
      need(!titles.has(t), `${where}: legalPages.${k}.meta.title repite otro título ("${t}")`);
      titles.add(t);
    }
  }

  // demo / placeholders (only fatal in --strict)
  if (site.demo) warn('demo:true (noindex + robots Disallow). Desactívalo antes de publicar');
  if (!site.verified) warn('verified:false: reseñas y cifras se marcan como EJEMPLO');
  if (strict && c?.whatsapp && /^(\d{2})6?0{6,}$/.test(c.whatsapp)) err('contact.whatsapp parece un número de ejemplo');

  return { errors, warnings };
}

function checkMeta(content, where, err) {
  const t = plain(lookup(content, 'meta.title'));
  const d = plain(lookup(content, 'meta.description'));
  if (!t) err(`${where}: falta meta.title`);
  else if (t.length > LIMITS.title || t.length < LIMITS.titleMin) err(`${where}: meta.title tiene ${t.length} caracteres (${LIMITS.titleMin}–${LIMITS.title})`);
  if (!d) err(`${where}: falta meta.description`);
  else if (d.length > LIMITS.description || d.length < LIMITS.descriptionMin) err(`${where}: meta.description tiene ${d.length} caracteres (${LIMITS.descriptionMin}–${LIMITS.description})`);
}
