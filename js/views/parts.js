import { memberById } from '../config.js';
import { esc, dayKey, toast } from '../util.js';
import { icon } from '../icons.js';
import { S, avatar, openLandmark, queueDaySync, ticketFor } from '../core.js';
import { landmarkById } from '../landmarks.js';
import * as geo from '../geo.js';
import { openAudio } from '../audio.js';
import { AUDIOS } from '../audio-data.js';

export const hasTicket = (eventId, memberId) => !!ticketFor(eventId, memberId);

export function eventCard(e, date, { compact = false, highlight = false } = {}) {
  const lm = e.landmark && landmarkById(e.landmark);
  const isToday = date === dayKey();
  const mine = hasTicket(e.id, S.me.id);
  const who = e.who ? `<span class="who-mini">${e.who.map((id) => avatar(id, 20)).join('')}</span>` : '';
  const actions = [
    e.ticket ? (mine
      ? `<a class="chip red" href="#/billet/${e.id}">${icon('ticket')} Mon billet</a>`
      : `<span class="chip muted">${icon('ticket')} Billet à venir</span>`) : '',
    e.lat ? `<a class="chip" href="https://maps.apple.com/?daddr=${e.lat},${e.lng}&dirflg=r" target="_blank" rel="noopener">${icon('route')} Y aller</a>` : '',
    e.audio && AUDIOS[e.audio] ? `<button class="chip gold" data-audio="${e.audio}">${icon('headphones')} Écouter (${AUDIOS[e.audio].duration})</button>` : '',
    e.walk ? `<a class="chip" href="#/carte/${date}/${e.walk}">${icon('walk')} Balade</a>` : '',
    e.guide ? `<a class="chip red" href="#/guide/${e.guide}">${icon('route')} Trajet</a>` : '',
    lm ? `<button class="chip gold" data-landmark="${lm.id}">${icon('sparkle')} Anecdotes</button>` : '',
    lm && isToday && !compact ? `<button class="chip" data-checkin="${lm.id}">${icon('check')} J’y suis</button>` : '',
  ].filter(Boolean).join('');
  return `
  <article class="event ${e.tbc ? 'tbc' : ''} ${highlight ? 'next' : ''}">
    <div class="event-time">${esc(e.time)}</div>
    <div class="event-dot">${icon(e.icon || 'pin')}</div>
    <div class="event-body">
      <div class="event-title">${esc(e.title)} ${e.tbc ? '<span class="badge">à confirmer</span>' : ''}</div>
      <div class="event-place">${esc(e.place || '')} ${who}</div>
      ${e.note && !compact ? `<p class="event-note">${esc(e.note)}</p>` : ''}
      ${actions ? `<div class="event-actions">${actions}</div>` : ''}
    </div>
  </article>`;
}

export function bindEventActions(root) {
  root.querySelectorAll('[data-landmark]').forEach((b) => (b.onclick = () => openLandmark(b.dataset.landmark)));
  root.querySelectorAll('[data-audio]').forEach((b) => (b.onclick = () => openAudio(b.dataset.audio)));
  root.querySelectorAll('[data-checkin]').forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    geo.snapshot({ store: true, timeout: 8000 }).then(() => queueDaySync());
    const added = await geo.markVisited(b.dataset.checkin);
    const l = landmarkById(b.dataset.checkin);
    toast(added ? `${icon('check')} ${esc(l.name)} ajouté à ta journée` : `${esc(l.name)} est déjà dans ta journée`);
    b.innerHTML = `${icon('check')} Noté`;
    queueDaySync();
  }));
}

export function dayChips(days, current, hrefFor) {
  return `<div class="day-chips">${days.map((d) => {
    const dt = new Date(d.date + 'T12:00');
    const wd = dt.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
    return `<a class="day-chip ${d.date === current ? 'on' : ''} ${d.date === dayKey() ? 'today' : ''}" href="${hrefFor(d.date)}">
      <span class="wd">${wd}</span><span class="n">${dt.getDate()}</span></a>`;
  }).join('')}</div>`;
}

export function memberName(id) { return memberById(id)?.name || id; }
