// «La comanda»: estimación en vivo con el mismo estimate() del build, ticket que «se imprime»
// y enlace de WhatsApp con la comanda completa. Solo se anuncia el total, y solo cuando cambia por una acción.
import { define } from '../boot.js';
import { estimate, ticketLines } from '../../lib/pricing.js';
import { formatMoney, formatDateShort, isoPlusDays } from '../../lib/format.js';
import { buildMessage, waLink, refCode } from '../../lib/whatsapp.js';

define('configurator', (root, ctx) => {
  const form = root.querySelector('form');
  const { site } = ctx.data;
  const p = site.pricing;
  const cd = ctx.data.sections.configurator;
  const names = cd.names;
  const tk = (k) => root.querySelector(`[data-tk="${k}"]`);
  const [lines, total, pp, warn, status, send, dateOut, refOut] = ['lines', 'total', 'pp', 'warn', 'status', 'send', 'date', 'ref'].map(tk);
  const money = (c) => formatMoney(c, ctx.locale, ctx.data.currency);
  const tc = (k, v) => ctx.t(`comanda.${k}`, v);
  const { guests: guestsIn, date: dateIn, zone: zoneIn, allergies: allergiesIn } = form.elements;
  let timer = 0;
  let lastTotal = '';

  dateIn.min = isoPlusDays(new Date(), site.leadTimeDays);
  zoneIn.value = cd.zone;

  const state = () => ({
    menu: form.querySelector('input[name="menu"]:checked').value,
    guests: guestsIn.value,
    zone: zoneIn.value,
    extras: [...form.querySelectorAll('input[name="extras"]:checked')].map((i) => i.value),
    date: dateIn.value,
    allergies: allergiesIn.value.trim(),
  });

  const bump = (el, cls) => {
    el.classList.remove(cls);
    void el.offsetWidth; // reinicia la animación CSS
    el.classList.add(cls);
  };

  const renderLines = (items, animate) => {
    const old = new Map([...lines.children].map((li) => [li.getAttribute('data-line'), li]));
    for (const it of items) {
      let li = old.get(it.id);
      if (!li) {
        li = document.createElement('li');
        li.setAttribute('data-line', it.id);
        li.append(document.createElement('span'), document.createElement('span'));
        if (animate) li.classList.add('is-new');
      }
      old.delete(it.id);
      const [a, b] = li.children;
      if (a.textContent !== it.label) a.textContent = it.label;
      if (b.textContent !== it.amount) {
        b.textContent = it.amount;
        if (animate && !li.classList.contains('is-new')) bump(li, 'is-bump');
      }
      lines.appendChild(li);
    }
    old.forEach((li) => li.remove());
  };

  const update = (animate) => {
    const s = state();
    const est = estimate(site, s);
    const menuDef = site.menus.find((m) => m.id === est.menu);
    const ref = refCode({ menu: est.menu, guests: est.guests, origin: cd.origin });
    const custom = est.status === 'custom';
    const onRequest = !custom && est.totalCents === null; // menú a medida: sin total
    const dateTxt = formatDateShort(s.date, ctx.locale);
    const early = !!s.date && s.date < dateIn.min;
    let totalTxt = custom ? tc('custom') : onRequest ? tc('quote') : money(est.totalCents);
    if (!custom && !onRequest && est.zoneCents === null) totalTxt += ` + ${tc('zoneShort')}`;

    refOut.textContent = `REF ${ref}`;
    dateOut.textContent = dateTxt || tc('noDate');
    renderLines(custom ? [] : ticketLines(est, { names, t: tc, money }), animate);
    if (total.textContent !== totalTxt) {
      total.textContent = totalTxt;
      if (animate) bump(total, 'is-bump');
    }
    pp.textContent = custom ? tc('customText', { max: p.quoteMaxGuests }) : onRequest ? tc('quoteMenu') : tc('perPerson', { amount: money(est.perPersonCents) });

    if (early) dateIn.setAttribute('aria-invalid', 'true'); else dateIn.removeAttribute('aria-invalid');
    warn.textContent = '';
    for (const w of [...est.warnings.filter((x) => x !== 'custom'), ...(early ? ['leadTime'] : [])]) {
      const li = document.createElement('li');
      li.textContent = tc(`warn.${w}`, { n: menuDef.minGuests, min: money(est.minimumCents), from: p.waiterRecommendedFrom, days: site.leadTimeDays });
      warn.appendChild(li);
    }

    send.href = waLink(ctx.data.whatsapp, buildMessage(ctx.data.t.whatsapp[custom ? 'custom' : 'comanda'], {
      chef: cd.chef,
      brand: cd.brand,
      menu: names.menus[est.menu],
      guests: est.guests,
      date: dateTxt,
      zone: names.zones[est.zone],
      extras: est.extras.map((x) => names.extras[x.id]).join(', '),
      total: totalTxt,
      perPerson: custom || onRequest ? '' : money(est.perPersonCents),
      allergies: s.allergies,
      ref,
    }));

    if (!animate) lastTotal = totalTxt;
    else if (totalTxt !== lastTotal) {
      lastTotal = totalTxt;
      clearTimeout(timer);
      timer = setTimeout(() => { status.textContent = tc('status', { total: totalTxt }); }, 300);
    }
  };

  root.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
    const n = (Number(guestsIn.value) || p.defaultGuests) + Number(b.getAttribute('data-step'));
    guestsIn.value = String(Math.min(99, Math.max(1, n)));
    update(true);
  }));

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-preset-menu]');
    if (!a) return;
    form.querySelector(`input[name="menu"][value="${a.getAttribute('data-preset-menu')}"]`).checked = true;
    const g = a.getAttribute('data-preset-guests');
    if (g) guestsIn.value = g;
    update(true);
  });

  form.addEventListener('input', () => update(true));
  form.addEventListener('submit', (e) => e.preventDefault());
  update(false);
});
