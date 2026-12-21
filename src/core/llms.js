// src/core/llms.js — llms.txt / llms-full.txt (GEO): factual Markdown generated from site.json + content. Owner: devops.
// llmstxt.org format: H1, blockquote summary, sections. Pure and deterministic.
import { interpolate } from '../lib/i18n.js';
import { plain } from './i18n.js';

// The only engine texts tolerated (ADR-0003); content.llms.* overrides them.
const LLM_LABELS = {
  es: { menus: 'Menús', perGuest: 'por persona', courses: '{n} pases', minGuests: 'mínimo {n} comensales', zones: 'Zonas de servicio', fee: 'suplemento {v}', noFee: 'sin suplemento', quote: 'suplemento a consultar', booking: 'Cómo reservar', faq: 'Preguntas frecuentes', facts: 'Ficha rápida', languages: 'Otros idiomas', pages: 'Páginas', minimum: 'Mínimo por servicio: {v}.', vat: 'IVA incluido.', guests: 'De {min} a {max} comensales; grupos mayores, evento a medida.', extras: 'Extras', flat: 'por servicio', lead: 'Reserva con al menos {n} días de antelación.', whatsapp: 'WhatsApp', phone: 'Teléfono', email: 'Email', demo: 'Aviso: web de demostración. Precios, reseñas y cifras son de ejemplo.', city: 'Base', speaks: 'Idiomas de atención' },
  ca: { menus: 'Menús', perGuest: 'per persona', courses: '{n} passis', minGuests: 'mínim {n} comensals', zones: 'Zones de servei', fee: 'suplement {v}', noFee: 'sense suplement', quote: 'suplement a consultar', booking: 'Com reservar', faq: 'Preguntes freqüents', facts: 'Fitxa ràpida', languages: 'Altres idiomes', pages: 'Pàgines', minimum: 'Mínim per servei: {v}.', vat: 'IVA inclòs.', guests: 'De {min} a {max} comensals; grups més grans, esdeveniment a mida.', extras: 'Extres', flat: 'per servei', lead: 'Reserva amb almenys {n} dies d’antelació.', whatsapp: 'WhatsApp', phone: 'Telèfon', email: 'Correu', demo: 'Avís: web de demostració. Preus, ressenyes i xifres són d’exemple.', city: 'Base', speaks: 'Idiomes d’atenció' },
  en: { menus: 'Menus', perGuest: 'per guest', courses: '{n} courses', minGuests: 'minimum {n} guests', zones: 'Service area', fee: 'travel supplement {v}', noFee: 'no supplement', quote: 'supplement on request', booking: 'How to book', faq: 'FAQ', facts: 'Quick facts', languages: 'Other languages', pages: 'Pages', minimum: 'Minimum per booking: {v}.', vat: 'VAT included.', guests: 'From {min} to {max} guests; larger groups, bespoke event.', extras: 'Extras', flat: 'per booking', lead: 'Book at least {n} days ahead.', whatsapp: 'WhatsApp', phone: 'Phone', email: 'Email', demo: 'Notice: demo website. Prices, reviews and figures are examples.', city: 'Based in', speaks: 'Languages spoken' },
};

/**
 * Markdown fact sheet for one locale.
 * links: { home: absUrl, locales: [{name, url}], landings: [{title, url}] } · money(cents) → text
 */
function llmsSection(site, content, locale, links, money, level = 1) {
  const h = (n) => '#'.repeat(level + n - 1);
  const lab = { ...(LLM_LABELS[locale] || LLM_LABELS.en), ...content.llms };
  const { brand, chefName, localeNames = {} } = site.site;
  const c = site.contact;
  const out = [`${h(1)} ${brand}${level > 1 ? ` (${localeNames[locale] || locale})` : ''}`, '', `> ${plain(content.meta.description)}`, ''];
  if (site.demo || !site.verified) out.push(`_${lab.demo}_`, '');
  out.push(`- URL: ${links.home}`, `- ${lab.city}: ${[c.address.locality, c.address.region].filter(Boolean).join(', ')}`);
  out.push(`- ${lab.speaks}: ${site.site.locales.map((l) => localeNames[l] || l).join(', ')}`, '');

  // Heading = the chef's name (no gendered engine label). about.bio (third person) is the citable bio;
  // without it, only name and role (the visible bio is first person).
  if (chefName) out.push(`${h(2)} ${lab.chef || chefName}`, '', content.about.bio ? plain(content.about.bio) : `${chefName} — ${plain(content.about.jobTitle)}.`, '');
  const facts = content.about?.facts || [];
  if (facts.length) out.push(`${h(2)} ${lab.facts}`, '', ...facts.map((x) => `- ${plain(x)}`), '');

  out.push(`${h(2)} ${lab.menus}`, '');
  for (const m of site.menus) {
    const item = content.menus.items[m.id];
    const bits = [m.pricePerGuest == null ? plain(content.menus.onRequest) : `${money(m.pricePerGuest * 100)} ${lab.perGuest}`];
    if (m.courses) bits.push(interpolate(lab.courses, { n: m.courses }));
    if (m.minGuests) bits.push(interpolate(lab.minGuests, { n: m.minGuests }));
    out.push(`- **${plain(item.name)}** — ${bits.join(', ')}.${item.tagline ? ` ${plain(item.tagline)}` : ''}`);
    if (item.dishes?.length) out.push(`  - ${item.dishes.map(plain).join(' · ')}`);
  }
  const p = site.pricing;
  out.push('');
  if (p.minimumSpend) out.push(interpolate(lab.minimum, { v: money(p.minimumSpend * 100) }) + (p.vatIncluded ? ` ${lab.vat}` : ''));
  out.push(interpolate(lab.guests, { min: p.minGuests, max: p.quoteMaxGuests }), '');

  if (site.extras?.length) {
    out.push(`${h(2)} ${lab.extras}`, '');
    for (const e of site.extras) {
      const price = e.pricePerGuest != null ? `${money(e.pricePerGuest * 100)} ${lab.perGuest}` : `${money(e.flat * 100)} ${lab.flat}`;
      out.push(`- ${plain(content.extras[e.id].name)}: ${price}`);
    }
    out.push('');
  }

  out.push(`${h(2)} ${lab.zones}`, '');
  for (const z of site.zones) {
    const fee = z.fee == null ? lab.quote : z.fee === 0 ? lab.noFee : interpolate(lab.fee, { v: money(z.fee * 100) });
    const places = z.areaServed?.join(', ') || plain(content.zones[z.id].places);
    out.push(`- ${plain(content.zones[z.id].name)}: ${fee}.${places ? ` ${places}` : ''}`);
  }
  out.push('', `${h(2)} ${lab.booking}`, '', `- ${lab.whatsapp}: https://wa.me/${c.whatsapp}`);
  if (c.phone) out.push(`- ${lab.phone}: ${c.phone}`);
  if (c.email) out.push(`- ${lab.email}: ${c.email}`);
  if (site.site.leadTimeDays) out.push(`- ${interpolate(lab.lead, { n: site.site.leadTimeDays })}`);
  out.push('');

  const faq = content.faq?.items || [];
  if (faq.length) {
    out.push(`${h(2)} ${lab.faq}`, '');
    for (const i of faq) out.push(`${h(3)} ${plain(i.q)}`, '', plain(i.a), '');
  }
  if (links.landings.length) out.push(`${h(2)} ${lab.pages}`, '', ...links.landings.map((l) => `- [${l.title}](${l.url})`), '');
  if (links.locales.length) out.push(`${h(2)} ${lab.languages}`, '', ...links.locales.map((l) => `- [${l.name}](${l.url})`), '');
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

/**
 * Both files. url(locale, slug|null) → absolute URL · money(locale) → (cents) → text.
 * llms.txt = default locale with links to the others; llms-full.txt = every locale.
 */
export function llmsFiles(site, contents, { url, money }) {
  const { locales, defaultLocale: def, localeNames = {} } = site.site;
  const links = (locale, withLocales) => ({
    home: url(locale, null),
    landings: (site.landings || []).map((l) => ({ title: plain(contents[locale].landings[l.slug].meta.title), url: url(locale, l.slug) })),
    locales: withLocales ? locales.filter((l) => l !== locale).map((l) => ({ name: localeNames[l] || l, url: url(l, null) })).concat({ name: 'llms-full.txt (todos los idiomas / all languages)', url: `${url(def, null)}llms-full.txt` }) : [],
  });
  return {
    main: llmsSection(site, contents[def], def, links(def, true), money(def)),
    full: [`# ${site.site.brand} — llms-full.txt\n`, ...locales.map((l) => llmsSection(site, contents[l], l, links(l, false), money(l), 2))].join('\n---\n\n'),
  };
}
