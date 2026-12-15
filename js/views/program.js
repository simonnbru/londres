import { DAYS, dayByDate, eventsFor } from '../program.js';
import { esc, dayKey, fmtDay, cap } from '../util.js';
import { icon } from '../icons.js';
import { S } from '../core.js';
import { eventCard, bindEventActions, dayChips } from './parts.js';
import * as wx from '../weather.js';

export async function render(root, [date]) {
  const today = dayKey();
  const current = date || (dayByDate(today) ? today : DAYS[0].date);
  const day = dayByDate(current) || DAYS[0];
  const events = eventsFor(day, S.me.id);
  const others = day.events.filter((e) => !events.includes(e));
  const idx = DAYS.indexOf(day);
  const f = wx.forDay(await wx.cached(), day.date);

  root.innerHTML = `
  <header class="top"><div><div class="eyebrow">Programme</div><h1>Les 5 jours</h1></div></header>
  ${dayChips(DAYS, day.date, (d) => `#/programme/${d}`)}
  <section class="day-head">
    <div class="eyebrow">Jour ${idx + 1} · ${esc(cap(fmtDay(day.date)))}</div>
    <h2>${esc(day.title)}</h2>
    <p class="muted">${esc(day.mood || '')}</p>
    ${f ? `<p class="wx-line">${wx.badge(f)} <span class="muted small">${esc(wx.advice(f))}</span></p>` : ''}
  </section>
  <div class="timeline">${events.map((e) => eventCard(e, day.date)).join('') || '<p class="muted">Rien de prévu pour toi ce jour-là.</p>'}</div>
  ${others.length ? `<h3 class="section-title">Pour le reste de la famille</h3><div class="timeline compact">${others.map((e) => eventCard(e, day.date, { compact: true })).join('')}</div>` : ''}
  ${day.date <= today ? `<a class="card link-card" href="#/recap/${day.date}">${icon('moon')}<span>Récap de cette journée</span>${icon('chevron')}</a>` : ''}
  `;
  bindEventActions(root);
}
