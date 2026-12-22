(function () {
'use strict';
// src/lib/i18n.js
function interpolate(str, vars) {
  const v = vars || {};
  return String(str).replace(/\{(\w+)\}/g, (m, k) => (v[k] == null ? m : String(v[k])));
}

function lookup(dict, path) {
  let cur = dict;
  for (const k of String(path || '').split('.')) {
    if (cur == null || typeof cur !== 'object' || !(k in cur)) return undefined;
    cur = cur[k];
  }
  return cur;
}

function tr(dict, path, vars) {
  const val = lookup(dict, path);
  if (typeof val === 'string') return interpolate(val, vars);
  if (typeof val === 'number') return String(val);
  return `\u27E6${path}\u27E7`;
}

// src/lib/format.js
function formatMoney(cents, locale, currency) {
  const d = cents % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: d, maximumFractionDigits: d }).format(cents / 100);
}

function formatNumber(value, locale, digits) {
  const d = digits ?? (Number.isInteger(value) ? 0 : 1);
  return new Intl.NumberFormat(locale, { minimumFractionDigits: d, maximumFractionDigits: d }).format(value);
}

function formatStat(value, suffix, locale) {
  if (suffix === '%') return new Intl.NumberFormat(locale, { style: 'percent' }).format(value / 100);
  return formatNumber(value, locale) + (suffix || '');
}

function formatDateShort(iso, locale) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
  if (d.getUTCMonth() !== +m[2] - 1) return '';
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' }).format(d);
}

function isoPlusDays(now, days) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function notExpired(until, today) {
  return !until || today <= until;
}

// src/client/boot.js
const bootRegistry = [];

function define(name, fn) {
  bootRegistry.push([name, fn]);
}

function start() {
  const data = JSON.parse(document.getElementById('site-data').textContent);
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const today = isoPlusDays(new Date(), 0);
  for (const el of document.querySelectorAll('[data-until]')) if (!notExpired(el.dataset.until, today)) el.hidden = true;
  const ctx = { data, locale: data.locale, t: (key, vars) => tr(data.t, key, vars), reduceMotion: () => mq.matches };
  for (const [name, fn] of bootRegistry) {
    for (const el of document.querySelectorAll(`[data-module~="${name}"]`)) {
      try {
        fn(el, ctx);
      } catch (e) {
        console.error(`[${name}]`, e);
      }
    }
  }
}

// src/client/modules/header.js
define('header', (el) => {
  let ticking = false;
  const update = () => {
    ticking = false;
    el.classList.toggle('is-compact', window.scrollY > 24);
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();

  const dialog = el.querySelector('dialog');
  const open = el.querySelector('.menu-btn');
  if (typeof dialog.showModal !== 'function') return;
  open.addEventListener('click', () => { if (!dialog.open) dialog.showModal(); });
  dialog.addEventListener('click', (e) => {
    if (e.target.closest('[data-close], a[href^="#"]')) dialog.close();
  });
  const wide = window.matchMedia('(min-width: 64em)');
  wide.addEventListener('change', () => { if (wide.matches && dialog.open) dialog.close(); });
});

// src/client/modules/theme.js
define('theme', (btn) => {
  const root = document.documentElement;
  const sync = () => {
    const light = root.getAttribute('data-theme') === 'light';
    btn.setAttribute('aria-pressed', light ? 'true' : 'false');
    const bg = getComputedStyle(root).getPropertyValue('--c-bg').trim();
    if (bg) document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', bg));
  };
  sync();
  btn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('site-theme', next); } catch (e) { /* modo privado */ }
    sync();
  });
});

// src/client/modules/fab.js
define('fab', (fab) => {
  if (!('IntersectionObserver' in window)) return;
  const seen = new Set();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
    fab.classList.toggle('is-hidden', seen.size > 0);
  }, { threshold: 0.15 });
  ['configurator', 'hero', 'contact'].forEach((id) => { const t = document.getElementById(id); if (t) io.observe(t); });
});

// src/client/modules/video.js
define('video', (btn, ctx) => {
  const v = btn.parentElement.querySelector('video[data-autoplay]');
  v.muted = true; // iOS/Android solo permiten autoplay si la propiedad (no solo el atributo) está en silencio
  const set = (paused) => {
    btn.setAttribute('aria-pressed', String(paused));
    if (paused) v.pause();
    else v.play().catch(() => btn.setAttribute('aria-pressed', 'true'));
  };
  btn.addEventListener('click', () => set(!v.paused));
  set(ctx.reduceMotion());
});

// src/client/modules/carousel.js
define('carousel', (el, ctx) => {
  const track = el.querySelector('[data-track]');
  const btns = [...el.querySelectorAll('[data-dir]')];
  const atEnd = (dir) => (dir < 0 ? track.scrollLeft <= 2 : track.scrollLeft >= track.scrollWidth - track.clientWidth - 2);
  const sync = () => btns.forEach((b) => b.setAttribute('aria-disabled', String(atEnd(Number(b.dataset.dir)))));
  btns.forEach((b) => b.addEventListener('click', () => {
    const dir = Number(b.dataset.dir);
    if (atEnd(dir)) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: dir * (track.firstElementChild.getBoundingClientRect().width + gap), behavior: ctx.reduceMotion() ? 'auto' : 'smooth' });
  }));
  let raf = 0;
  track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); }, { passive: true });
  window.addEventListener('resize', sync, { passive: true });
  sync();
});

// src/client/modules/velada.js
define('velada', (el) => {
  const steps = [...el.querySelectorAll('.j-step[data-time]')];
  const out = el.querySelector('[data-clock]');
  const clock = el.querySelector('.j-clock');
  if (!steps.length || !out || !clock || !('IntersectionObserver' in window)) return;
  const setTime = (step) => {
    const time = step.getAttribute('data-time') || '';
    const [h, m] = time.split(':').map(Number);
    if (!Number.isFinite(h)) return;
    const minutes = h * 60 + (m || 0);
    out.textContent = time;
    clock.style.setProperty('--hd', `${minutes * 0.5}deg`);
    clock.style.setProperty('--md', `${minutes * 6}deg`);
    steps.forEach((s) => s.toggleAttribute('data-active', s === step));
    clock.classList.add('is-live');
  };
  const io = new IntersectionObserver((entries) => {
    const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (hit) setTime(hit.target);
  }, { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach((s) => {
    io.observe(s);
    s.addEventListener('pointerenter', () => setTime(s));
  });
  setTime(steps[0]);
});

// src/lib/pricing.js
function pricingCents(euros) {
  return Math.round((Number(euros) || 0) * 100);
}

function findMenu(site, id) {
  return site.menus.find((m) => m.id === id) || site.menus.find((m) => m.id === site.pricing.defaultMenu);
}

function estimate(site, input) {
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

function ticketLines(est, { names, t, money }) {
  const nameOf = (group, id) => (names[group] && names[group][id]) || id;
  const lines = [{ id: 'menu', label: t('lineMenu', { menu: nameOf('menus', est.menu), guests: est.billedGuests }), amount: est.menuCents === null ? t('quote') : money(est.menuCents) }];
  for (const x of est.extras) lines.push({ id: 'x-' + x.id, label: nameOf('extras', x.id), amount: money(x.cents) });
  if (est.minimumApplied) lines.push({ id: 'min', label: t('lineMinimum', { min: money(est.minimumCents) }), amount: money(est.minimumCents - est.subtotalCents) });
  const amount = est.zoneCents === null ? t('quote') : est.zoneCents === 0 ? t('free') : money(est.zoneCents);
  lines.push({ id: 'zone', label: t('lineZone', { zone: nameOf('zones', est.zone) }), amount });
  return lines;
}

function fromPriceCents(site) {
  return Math.min(...site.menus.filter((m) => m.pricePerGuest != null).map((m) => pricingCents(m.pricePerGuest)));
}

function priceTable(site, guestsList, zone) {
  return site.menus.map((m) => ({
    menu: m.id,
    cells: guestsList.map((g) => {
      const e = estimate(site, { menu: m.id, guests: g, zone, extras: [] });
      return { guests: g, totalCents: e.totalCents, billedGuests: e.billedGuests, minimumApplied: e.minimumApplied, status: e.status };
    }),
  }));
}

// src/lib/whatsapp.js
function buildMessage(tpl, vars) {
  const v = vars || {};
  const empty = (k) => v[k] == null || v[k] === '';
  return String(tpl || '')
    .split('\n')
    .filter((line) => {
      const keys = line.match(/\{(\w+)\}/g) || [];
      return !keys.some((k) => empty(k.slice(1, -1)));
    })
    .map((line) => line.replace(/\{(\w+)\}/g, (_, k) => String(v[k])))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function waLink(number, text) {
  const digits = String(number || '').replace(/\D/g, '');
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

function refPart(x) {
  return String(x == null ? '' : x)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 12);
}

function refCode(state) {
  const s = state || {};
  const parts = [refPart(s.source), refPart(s.menu), s.guests ? String(Math.round(Number(s.guests)) || '') : '', refPart(s.origin)].filter(Boolean);
  return ['W'].concat(parts.length ? parts : ['WEB']).join('-');
}

// src/client/modules/configurator.js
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

start();
})();
