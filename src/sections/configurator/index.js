// «La comanda»: formulario + ticket térmico. Sin JS: tabla de precios estática (estimate en build)
// y enlace de WhatsApp genérico. Con JS (módulo configurator): ticket en vivo y enlace con la comanda.
import { html } from '../../core/html.js';
import { estimate, priceTable, ticketLines } from '../../lib/pricing.js';
import { formatStat } from '../../lib/format.js';
import { icon } from '../../layout/icons.js';
import { sectionHead, waHref, pageOrigin, microCopy } from '../../layout/util.js';

export const modules = ['configurator'];
const TABLE_GUESTS = [2, 4, 8, 12];

function names(ctx) {
  const site = ctx.site;
  const map = (arr, key) => Object.fromEntries((arr || []).map((x) => [x.id, ctx.t(`${key}.${x.id}.name`)]));
  return { menus: map(site.menus, 'menus.items'), extras: map(site.extras, 'extras'), zones: map(site.zones, 'zones') };
}

function presetZone(ctx) {
  return ctx.page.zone || ctx.site.zones[0].id;
}

function zoneFee(ctx, z) {
  if (z.fee === null) return ctx.t('configurator.zoneQuote');
  if (!z.fee) return ctx.t('configurator.zoneFree');
  return `+${ctx.money(Math.round(z.fee * 100))}`;
}

function menuPrice(ctx, m) {
  return m.pricePerGuest == null ? ctx.t('menus.onRequest') : `${ctx.money(Math.round(m.pricePerGuest * 100))} ${ctx.t('configurator.perGuestShort')}`;
}

/** Página de privacidad (site.pages type legal, key privacy) o null. */
function privacyHref(ctx) {
  const pg = (ctx.site.pages || []).find((x) => x.type === 'legal' && x.key === 'privacy');
  return pg ? ctx.url({ page: pg.slug }) : null;
}

function extraPrice(ctx, x) {
  return x.flat != null ? ctx.money(Math.round(x.flat * 100)) : `${ctx.money(Math.round(x.pricePerGuest * 100))} ${ctx.t('configurator.perGuestShort')}`;
}

function staticTable(ctx) {
  const n = names(ctx);
  const rows = priceTable(ctx.site, TABLE_GUESTS, ctx.site.zones[0].id);
  return html`<table class="tk-table">
    <caption>${ctx.t('configurator.table.caption')}</caption>
    <thead><tr><th scope="col">${ctx.t('configurator.table.menu')}</th>${TABLE_GUESTS.map((g) => html`<th scope="col">${ctx.t('configurator.table.guests', { n: g })}</th>`)}</tr></thead>
    <tbody>${rows.map(
      (r) => html`<tr><th scope="row">${n.menus[r.menu]}</th>${r.cells[0].totalCents === null
        ? html`<td colspan="${TABLE_GUESTS.length}">${ctx.t('menus.onRequest')}</td>`
        : r.cells.map((c) => html`<td>${ctx.money(c.totalCents)}${c.billedGuests > c.guests || c.minimumApplied ? html`<sup>*</sup>` : ''}</td>`)}</tr>`
    )}</tbody>
  </table>
  <p class="tk-foot">${ctx.t('configurator.table.note', { min: ctx.money(Math.round(ctx.site.pricing.minimumSpend * 100)) })}</p>`;
}

/** Condiciones en 4 cifras (valores de site.pricing / site.site; etiquetas en configurator.terms). */
function terms(ctx) {
  const p = ctx.site.pricing;
  const days = (key, n) => ctx.t(`configurator.terms.${key}`, { n });
  const items = [
    ['deposit', p.depositPct != null && formatStat(p.depositPct, '%', ctx.locale)],
    ['cancel', p.freeCancellationDays != null && days('daysBefore', p.freeCancellationDays)],
    ['lead', ctx.site.site.leadTimeDays != null && days('days', ctx.site.site.leadTimeDays)],
    ['minimum', p.minimumSpend != null && ctx.money(Math.round(p.minimumSpend * 100))],
  ].filter(([, v]) => v);
  return html`<dl class="cf-terms">${items.map(
    ([k, v]) => html`<div><dt>${ctx.t(`configurator.terms.${k}`)}</dt><dd>${v}</dd></div>`
  )}</dl>`;
}

export function render(ctx) {
  const site = ctx.site;
  const p = site.pricing;
  const zone = presetZone(ctx);
  const est = estimate(site, { menu: p.defaultMenu, guests: p.defaultGuests, zone, extras: [] });
  const lines = ticketLines(est, { names: names(ctx), t: (k, v) => ctx.t(`client.comanda.${k}`, v), money: ctx.money });
  const generic = waHref(ctx, 'default', {}, { source: 'comanda' });
  return html`<section id="configurator" class="s s-config" aria-labelledby="configurator-title">
  <div class="wrap cf-grid" data-module="configurator">
    <div class="cf-main">
      ${sectionHead(ctx, 'configurator', { vars: { max: p.quoteMaxGuests } })}
      <form class="cf-form js-only" action="#" novalidate>
        <fieldset class="cf-field cf-menus">
          <legend class="cf-label"><span class="cf-n" aria-hidden="true">01</span>${ctx.t('configurator.form.menu')}</legend>
          <div class="cf-options">${site.menus.map(
            (m) => html`<label class="opt"><input type="radio" name="menu" value="${m.id}"${m.id === p.defaultMenu ? html` checked` : ''}><span class="opt-name">${ctx.t(`menus.items.${m.id}.name`)}</span><span class="opt-price">${menuPrice(ctx, m)}</span></label>`
          )}</div>
        </fieldset>
        <div class="cf-row">
          <div class="cf-field">
            <label class="cf-label" for="cf-guests"><span class="cf-n" aria-hidden="true">02</span>${ctx.t('configurator.form.guests')}</label>
            <div class="stepper">
              <button type="button" class="step-btn" data-step="-1">${icon('minus')}<span class="vh">${ctx.t('configurator.form.less')}</span></button>
              <input id="cf-guests" name="guests" type="number" inputmode="numeric" min="1" max="99" step="1" value="${p.defaultGuests}" aria-describedby="cf-guests-hint">
              <button type="button" class="step-btn" data-step="1">${icon('plus')}<span class="vh">${ctx.t('configurator.form.more')}</span></button>
            </div>
            <p id="cf-guests-hint" class="cf-hint">${ctx.t('configurator.form.guestsHint', { min: p.minGuests, max: p.quoteMaxGuests })}</p>
          </div>
          <div class="cf-field">
            <label class="cf-label" for="cf-date"><span class="cf-n" aria-hidden="true">03</span>${ctx.t('configurator.form.date')}</label>
            <input id="cf-date" name="date" type="date" aria-describedby="cf-date-hint">
            <p id="cf-date-hint" class="cf-hint">${ctx.t('configurator.form.dateHint', { days: site.site.leadTimeDays })}</p>
          </div>
        </div>
        <div class="cf-field">
          <label class="cf-label" for="cf-zone"><span class="cf-n" aria-hidden="true">04</span>${ctx.t('configurator.form.zone')}</label>
          <select id="cf-zone" name="zone">${site.zones.map(
            (z) => html`<option value="${z.id}"${z.id === zone ? html` selected` : ''}>${ctx.t(`zones.${z.id}.name`)} · ${zoneFee(ctx, z)}</option>`
          )}</select>
        </div>
        <fieldset class="cf-field cf-extras">
          <legend class="cf-label"><span class="cf-n" aria-hidden="true">05</span>${ctx.t('configurator.form.extras')}</legend>
          <div class="cf-options">${(site.extras || []).map(
            (x) => html`<label class="opt opt-check"><input type="checkbox" name="extras" value="${x.id}"><span class="opt-name">${ctx.t(`extras.${x.id}.name`)}</span><span class="opt-desc">${ctx.t(`extras.${x.id}.text`)}</span><span class="opt-price">${extraPrice(ctx, x)}</span></label>`
          )}</div>
        </fieldset>
        <div class="cf-field">
          <label class="cf-label" for="cf-allergies"><span class="cf-n" aria-hidden="true">06</span>${ctx.t('configurator.form.allergies')}</label>
          <input id="cf-allergies" name="allergies" type="text" maxlength="160" autocomplete="off" placeholder="${ctx.t('configurator.form.allergiesPh')}">
        </div>
      </form>
      ${terms(ctx)}
    </div>
    <aside class="cf-ticket" aria-labelledby="ticket-title">
      <div class="ticket">
        <div class="tk-paper">
          <p class="tk-brand">${icon('flame')}${site.site.brand}</p>
          <p class="tk-sub" id="ticket-title">${ctx.t('configurator.ticket.title')}</p>
          <p class="tk-meta js-only"><span data-tk="date">${ctx.t('configurator.ticket.noDate')}</span><span data-tk="ref"></span></p>
          <div class="tk-live js-only">
            <ul class="tk-lines" data-tk="lines">${lines.map((l) => html`<li data-line="${l.id}"><span>${l.label}</span><span>${l.amount}</span></li>`)}</ul>
            <p class="tk-total"><span>${ctx.t('configurator.ticket.total')}</span><strong data-tk="total" aria-hidden="true">${ctx.money(est.totalCents)}</strong></p>
            <p class="tk-pp" data-tk="pp">${ctx.t('client.comanda.perPerson', { amount: ctx.money(est.perPersonCents) })}</p>
            <ul class="tk-warn" data-tk="warn"></ul>
            <p class="vh" role="status" data-tk="status"></p>
          </div>
          <div class="tk-static no-js-only">${staticTable(ctx)}</div>
          <p class="tk-note">${ctx.t('configurator.ticket.note')}</p>
          <p class="tk-thanks">${ctx.t('configurator.ticket.thanks')}</p>
        </div>
      </div>
      <a class="btn btn-primary btn-lg btn-block" href="${generic}" rel="noopener" data-tk="send" data-wa="comanda">${icon('whatsapp')}<span>${ctx.t('ui.cta.send')}</span></a>
      <p class="micro">${microCopy(ctx)}</p>
      <p class="cf-privacy">${ctx.t('configurator.privacyNote')}${privacyHref(ctx) ? html` <a href="${privacyHref(ctx)}">${ctx.t('configurator.privacyLink')}</a>.` : ''}</p>
    </aside>
  </div>
</section>`;
}

export function clientData(ctx) {
  return { names: names(ctx), chef: ctx.site.site.chefName, brand: ctx.site.site.brand, zone: presetZone(ctx), origin: pageOrigin(ctx) };
}
