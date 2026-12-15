import { TRIP, MEMBERS } from '../config.js';
import { DAYS, dayByDate, eventsFor } from '../program.js';
import { esc, dayKey, addDays, fmtDay, cap, fmtKm, fmtInt, parseDay, toast } from '../util.js';
import { icon } from '../icons.js';
import { S, avatar, tripPhase, addPhotos, filePicker, openLandmark, queueDaySync } from '../core.js';
import { landmarkById } from '../landmarks.js';
import * as geo from '../geo.js';
import { eventCard, bindEventActions, hasTicket } from './parts.js';
import { strikeToday } from './guide.js';
import * as wx from '../weather.js';
import { flashCard, bindFlashCard } from './flash.js';
import { wrappedOpen } from './wrapped.js';

const SLOT = { Matin: 9 * 60, Midi: 12 * 60, 'Après-midi': 14 * 60, Soir: 19 * 60 };
const minutesOf = (t) => (/^\d{1,2}:\d{2}$/.test(t) ? +t.split(':')[0] * 60 + +t.split(':')[1] : SLOT[t] ?? null);

export async function render(root) {
  const today = dayKey();
  const phase = tripPhase(today);
  const now = new Date();
  const hour = now.getHours();
  const greet = hour < 5 || hour >= 18 ? 'Bonsoir' : 'Bonjour';

  const w = await wx.cached();
  const flash = await flashCard();
  let body = '';
  if (phase === 'before') body = beforeTrip(today, w);
  else if (phase === 'during') body = await duringTrip(today, hour, now, w);
  else body = afterTrip();

  root.innerHTML = `
  <header class="top">
    <div>
      <div class="eyebrow">${esc(cap(fmtDay(today)))}</div>
      <h1>${greet} ${esc(S.me.name)}</h1>
    </div>
    <a href="#/profil" class="top-avatar" aria-label="Mon profil">${avatar(S.me.id, 44)}</a>
  </header>
  ${wrappedOpen(now) ? `<a class="card wrapped-card" href="#/wrapped"><div class="flash-bolt">${icon('gift')}</div><div><b>Votre Wrapped de Londres est prêt</b><span>Le bilan du voyage, en stories</span></div>${icon('chevron')}</a>` : ''}
  ${flash}
  ${body}`;

  bindEventActions(root);
  bindFlashCard(root, () => render(root));
  root.querySelector('#track-toggle')?.addEventListener('click', toggleTracking);
  root.querySelector('#add-photos')?.addEventListener('click', () => filePicker({ onFiles: async (f) => { await addPhotos(f); render(root); } }));
  root.querySelectorAll('[data-lm]').forEach((b) => (b.onclick = () => openLandmark(b.dataset.lm)));

  async function toggleTracking() {
    if (geo.isTracking()) { await geo.stopTracking(); queueDaySync(today, 0); }
    else {
      await geo.startTracking();
      geo.snapshot();
      toast(`${icon('locate')} Suivi lancé : garde l’app ouverte pour un tracé précis.`, 4500);
    }
    render(root);
  }

  const refreshStats = async () => {
    const el = root.querySelector('#live-stats');
    if (!el) return;
    const st = await geo.dayStats(today);
    el.innerHTML = statsInline(st, (await geo.visitedOn(today)).length);
  };
  const onVisited = () => render(root);
  const onWeather = () => render(root);
  wx.bus.addEventListener('update', onWeather);
  document.addEventListener('reals', onWeather);
  wx.refresh();
  geo.bus.addEventListener('point', refreshStats);
  geo.bus.addEventListener('visited', onVisited);
  geo.bus.addEventListener('tracking', onVisited);
  if (phase === 'during') refreshStats();
  return () => {
    geo.bus.removeEventListener('point', refreshStats);
    geo.bus.removeEventListener('visited', onVisited);
    geo.bus.removeEventListener('tracking', onVisited);
    wx.bus.removeEventListener('update', onWeather);
    document.removeEventListener('reals', onWeather);
  };
}

const statsInline = (st, places) => `
  <div class="stat"><b>${fmtInt(st.steps)}</b><span>pas${st.stepsManual ? '' : ' (estim.)'}</span></div>
  <div class="stat"><b>${fmtKm(st.walk)}</b><span>à pied</span></div>
  <div class="stat"><b>${places}</b><span>lieu${places > 1 ? 'x' : ''}</span></div>`;

function beforeTrip(today, w) {
  const myArrival = S.me.arrival || TRIP.start;
  const n = Math.round((parseDay(myArrival) - parseDay(today)) / 86400000);
  const ticketsReady = DAYS.flatMap((d) => d.events).filter((e) => e.ticket);
  const ready = ticketsReady.filter((e) => hasTicket(e.id, S.me.id)).length;
  return `
  <section class="hero countdown">
    <div class="hero-big">J-${n}</div>
    <div class="hero-sub">avant ton arrivée à Londres<br><span>${esc(cap(fmtDay(myArrival)))}</span></div>
  </section>
  <section class="card">
    <h3>Qui arrive quand</h3>
    <ul class="arrivals">${MEMBERS.map((m) => `<li>${avatar(m.id, 32)}<span><b>${esc(m.name)}</b> ${esc(m.arrivalLabel)}</span></li>`).join('')}</ul>
  </section>
  ${wx.strip(w, DAYS)}
  <section class="card">
    <h3>${icon('ticket')} Tes billets</h3>
    <p class="muted">${ready} sur ${ticketsReady.length} déjà dans l’app. Les autres arrivent bientôt.</p>
    <a class="btn ghost" href="#/billets">Voir mes billets</a>
  </section>
  <section class="card tips">
    <h3>${icon('info')} Avant de partir</h3>
    <ul>
      <li>Autorise la localisation quand l’app le demande : c’est ce qui trace ta journée et détecte les monuments.</li>
      <li>Ouvre l’onglet <b>Carte</b> avec du wifi et promène-toi sur les quartiers du programme : ils resteront visibles hors-ligne.</li>
      <li>Les billets s’affichent même en mode avion.</li>
    </ul>
  </section>
  <a class="card strike-banner" href="#/guide/transports">${icon('alert')}<div><b>Grèves du métro pendant le séjour</b><span>Jeudi 17 – vendredi 18 et samedi 19 – dimanche 20 : bus, bateaux et marche à la rescousse.</span></div>${icon('chevron')}</a>
  ${['marc', 'francoise'].includes(S.me.id) ? `<a class="card link-card" href="#/guide/st-pancras">${icon('route')} <span>De St Pancras à l’appart</span>${icon('chevron')}</a>` : ''}
  <a class="card link-card" href="#/guide/logement">${icon('home')} <span>Notre appart à Waterloo</span>${icon('chevron')}</a>
  <a class="card link-card" href="#/programme">${icon('calendar')} <span>Voir tout le programme</span>${icon('chevron')}</a>`;
}

async function duringTrip(today, hour, now, w) {
  const day = dayByDate(today);
  const idx = DAYS.findIndex((d) => d.date === today);
  const events = day ? eventsFor(day, S.me.id) : [];
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const next = events.find((e) => { const m = minutesOf(e.time); return m != null && m + 60 >= nowMin; });
  const visited = await geo.visitedOn(today);
  const tracking = geo.isTracking();
  const tomorrow = dayByDate(addDays(today, 1));
  const yesterday = dayByDate(addDays(today, -1));

  let evening = '';
  if (hour >= 18) {
    evening = `
    <a class="card recap-card" href="#/recap/${today}">
      <div class="recap-card-ico">${icon('moon')}</div>
      <div><b>Ton récap du jour est prêt</b><span>Pas, lieux, photos et anecdotes de la journée</span></div>
      ${icon('chevron')}
    </a>`;
  } else if (hour < 12 && yesterday) {
    evening = `
    <a class="card recap-card" href="#/recap/${yesterday.date}">
      <div class="recap-card-ico">${icon('star')}</div>
      <div><b>Le récap d’hier</b><span>${esc(cap(fmtDay(yesterday.date)))}</span></div>
      ${icon('chevron')}
    </a>`;
  }

  return `
  <section class="hero day-hero">
    <div class="eyebrow light">Jour ${idx + 1} sur ${DAYS.length}</div>
    <h2>${esc(day?.title || 'Londres')}</h2>
    <p>${esc(day?.mood || '')}</p>
  </section>

  ${wx.card(w, today, hour)}

  ${strikeToday(today) ? `<a class="card strike-banner" href="#/guide/transports">${icon('alert')}<div><b>Grève du métro</b><span>${esc(strikeToday(today))}</span></div>${icon('chevron')}</a>` : ''}

  ${evening}

  <section class="card track ${tracking ? 'on' : ''}">
    <div class="track-head">
      <div>
        <h3>${icon('route')} Ma journée</h3>
        <p class="muted small">${tracking ? '<span class="pulse"></span> Suivi GPS en cours' : 'Lance le suivi pour enregistrer ton parcours'}</p>
      </div>
      <button class="btn ${tracking ? 'ghost' : 'primary'} small" id="track-toggle">${tracking ? `${icon('stop')} Arrêter` : `${icon('play')} Démarrer`}</button>
    </div>
    <div class="stats" id="live-stats"></div>
    <div class="track-actions">
      <a class="btn ghost small" href="#/carte/${today}">${icon('map')} Voir la carte</a>
      <button class="btn ghost small" id="add-photos">${icon('camera')} Ajouter des photos</button>
    </div>
  </section>

  ${visited.length ? `
  <section class="card">
    <h3>${icon('sparkle')} Découvert aujourd’hui</h3>
    <div class="lm-list">${visited.map((v) => { const l = landmarkById(v.id); return l ? `<button class="lm" data-lm="${l.id}"><span class="lm-name">${esc(l.name)}</span><span class="lm-fact">${esc(l.facts[0])}</span></button>` : ''; }).join('')}</div>
  </section>` : ''}

  <section>
    <h3 class="section-title">Au programme aujourd’hui</h3>
    <div class="timeline">${events.map((e) => eventCard(e, today, { highlight: e === next })).join('') || '<p class="muted">Journée libre !</p>'}</div>
  </section>

  ${tomorrow ? `
  <section class="card soft">
    <h3>Demain · ${esc(cap(fmtDay(tomorrow.date)))}</h3>
    <div class="timeline compact">${eventsFor(tomorrow, S.me.id).map((e) => eventCard(e, tomorrow.date, { compact: true })).join('')}</div>
  </section>` : ''}`;
}

function afterTrip() {
  return `
  <section class="hero countdown">
    <div class="hero-big small">Souvenirs</div>
    <div class="hero-sub">de Londres, en famille</div>
  </section>
  <div class="stack">
  ${DAYS.map((d) => `<a class="card link-card" href="#/recap/${d.date}">${icon('star')}<span><b>${esc(cap(fmtDay(d.date)))}</b><br><small class="muted">${esc(d.title)}</small></span>${icon('chevron')}</a>`).join('')}
  </div>`;
}
