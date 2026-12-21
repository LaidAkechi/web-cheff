// src/lib/pricing.js — estimador de precio. PURO: sin import, sin DOM, sin Node.
// Compartido por el build (tabla estática) y el cliente (La comanda).
// site trae euros (ya validados); todo el cálculo se hace en céntimos enteros.

function pricingCents(euros) {
  return Math.round((Number(euros) || 0) * 100);
}

/** Menú por id; si no existe, el menú por defecto. */
export function findMenu(site, id) {
  return site.menus.find((m) => m.id === id) || site.menus.find((m) => m.id === site.pricing.defaultMenu);
}

/**
 * estimate(site, { menu, guests, zone, extras: [] })
 * → { status:'ok'|'custom'|'quote', guests, billedGuests, perGuestCents, menuCents,
 *     extras:[{id,cents}], zoneCents, subtotalCents, minimumApplied, minimumCents,
 *     totalCents, perPersonCents, menu, zone, warnings:[...] }
 * - guests sin dar → pricing.defaultGuests; 0, vacío o por debajo de pricing.minGuests → minGuests + aviso belowMin
 * - billedGuests = max(guests, menu.minGuests)
 * - extras con pricePerGuest se multiplican por los comensales reales; flat es fijo
 * - el mínimo por servicio se aplica a menú + extras (el desplazamiento va aparte)
 * - zone.fee === null → status 'quote' (desplazamiento a consultar), zoneCents null
 * - menu.pricePerGuest === null (menú a medida) → status 'quote' sin total: perGuest/menu/subtotal/total/perPerson null
 * - guests > pricing.quoteMaxGuests → status 'custom' (evento a medida)
 */
export function estimate(site, input) {
  const p = site.pricing;
  const warnings = [];
  const menu = findMenu(site, input.menu);
  const chosen = input.extras || [];

  let guests = input.guests == null ? p.defaultGuests : Math.round(Number(input.guests));
  if (!(guests >= p.minGuests)) { warnings.push('belowMin'); guests = p.minGuests; }

  const billedGuests = Math.max(guests, menu.minGuests || 0);
  if (billedGuests > guests) warnings.push('minGuests');

  const onRequest = menu.pricePerGuest == null;
  const perGuestCents = onRequest ? null : pricingCents(menu.pricePerGuest);
  const menuCents = onRequest ? null : perGuestCents * billedGuests;

  const extras = (site.extras || [])
    .filter((x) => chosen.includes(x.id))
    .map((x) => ({ id: x.id, cents: x.flat != null ? pricingCents(x.flat) : pricingCents(x.pricePerGuest) * guests }));
  const extrasCents = extras.reduce((a, x) => a + x.cents, 0);

  const zone = site.zones.find((z) => z.id === input.zone) || site.zones[0];
  let status = 'ok';
  let zoneCents = 0;
  if (zone.fee === null) { zoneCents = null; status = 'quote'; warnings.push('zoneQuote'); }
  else zoneCents = pricingCents(zone.fee);

  if (onRequest) status = 'quote';
  const subtotalCents = onRequest ? null : menuCents + extrasCents;
  const minimumCents = pricingCents(p.minimumSpend);
  const minimumApplied = !onRequest && subtotalCents < minimumCents;
  if (minimumApplied) warnings.push('minimum');
  const totalCents = onRequest ? null : Math.max(subtotalCents, minimumCents) + (zoneCents || 0);

  if (guests >= p.waiterRecommendedFrom && !chosen.includes('waiter')) warnings.push('waiter');
  if (guests > p.quoteMaxGuests) { status = 'custom'; warnings.push('custom'); }

  return {
    status,
    menu: menu.id,
    zone: zone.id,
    guests,
    billedGuests,
    perGuestCents,
    menuCents,
    extras,
    zoneCents,
    subtotalCents,
    minimumApplied,
    minimumCents,
    totalCents,
    perPersonCents: onRequest ? null : Math.round(totalCents / guests),
    warnings,
  };
}

/**
 * Líneas del ticket de «La comanda» (build y cliente usan la misma función).
 * opt: { names: { menus, extras, zones }, t(key, vars) sobre client.comanda, money(cents) }
 * → [{ id, label, amount }]
 */
export function ticketLines(est, { names, t, money }) {
  const nameOf = (group, id) => (names[group] && names[group][id]) || id;
  const lines = [{ id: 'menu', label: t('lineMenu', { menu: nameOf('menus', est.menu), guests: est.billedGuests }), amount: est.menuCents === null ? t('quote') : money(est.menuCents) }];
  for (const x of est.extras) lines.push({ id: 'x-' + x.id, label: nameOf('extras', x.id), amount: money(x.cents) });
  if (est.minimumApplied) lines.push({ id: 'min', label: t('lineMinimum', { min: money(est.minimumCents) }), amount: money(est.minimumCents - est.subtotalCents) });
  const amount = est.zoneCents === null ? t('quote') : est.zoneCents === 0 ? t('free') : money(est.zoneCents);
  lines.push({ id: 'zone', label: t('lineZone', { zone: nameOf('zones', est.zone) }), amount });
  return lines;
}

/** Precio «desde» por persona (el menú con precio más barato), en céntimos. */
export function fromPriceCents(site) {
  return Math.min(...site.menus.filter((m) => m.pricePerGuest != null).map((m) => pricingCents(m.pricePerGuest)));
}

/** Tabla estática (sin JS): totales por menú y nº de comensales, en la zona dada. */
export function priceTable(site, guestsList, zone) {
  return site.menus.map((m) => ({
    menu: m.id,
    cells: guestsList.map((g) => {
      const e = estimate(site, { menu: m.id, guests: g, zone, extras: [] });
      return { guests: g, totalCents: e.totalCents, billedGuests: e.billedGuests, minimumApplied: e.minimumApplied, status: e.status };
    }),
  }));
}
