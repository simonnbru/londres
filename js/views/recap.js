import { MEMBERS, memberById } from '../config.js';
import { DAYS, dayByDate, eventsFor } from '../program.js';
import { esc, dayKey, addDays, fmtDay, cap, fmtKm, fmtInt, fmtTime } from '../util.js';
import { icon } from '../icons.js';
import { S, avatar, photosOf, openLandmark, photoViewer } from '../core.js';
import { landmarkById } from '../landmarks.js';
import * as geo from '../geo.js';
import * as sync from '../sync.js';
import { baseMap, photoIcon, starIcon } from './map.js';
import { eventCard, bindEventActions, hasTicket } from './parts.js';

const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

function comparison(m) {
  if (m < 300) return null;
  if (m >= 3000) return `soit ${Math.round(m / 310)} fois la hauteur du Shard, le plus haut gratte-ciel de Londres`;
  return `soit ${Math.round(m / 244)} fois la longueur de Tower Bridge`;
}

export async function render(root, [date]) {
  const day = date || dayKey();
  const d = dayByDate(day);
  const tomorrow = dayByDate(addDays(day, 1));
  let map = null;

  async function draw() {
    const st = await geo.dayStats(day);
    const visited = await geo.visitedOn(day);
    const photos = await photosOf(day);
    const family = await sync.cachedDays(day);
    const myPhotos = photos.filter((p) => p.author === S.me.id);

    const board = MEMBERS.map((m) => {
      if (m.id === S.me.id) return { m, steps: st.steps, walk: st.walk };
      const f = family.find((x) => x.author === m.id);
      return f ? { m, steps: f.steps || 0, walk: f.walk_m || 0 } : null;
    }).filter(Boolean).sort((a, b) => b.steps - a.steps);
    const cmp = comparison(st.walk);

    root.innerHTML = `
    <header class="top">
      <div><div class="eyebrow">Récap de la journée</div><h1>${esc(cap(fmtDay(day)))}</h1></div>
      <button class="icon-btn" id="share" aria-label="Partager">${icon('share')}</button>
    </header>
    ${d ? `<p class="muted lead-in">${esc(d.title)} · ${esc(d.mood || '')}</p>` : ''}

    <section class="hero recap-hero">
      <div class="hero-big">${fmtInt(st.steps)}</div>
      <div class="hero-sub">pas${st.stepsManual ? '' : ' (estimation GPS)'} · ${fmtKm(st.walk)} à pied${cmp ? `<br><span>${cmp}</span>` : ''}</div>
    </section>

    <div class="tiles">
      <div class="tile">${icon('pin')}<b>${visited.length}</b><span>lieu${visited.length > 1 ? 'x' : ''} visité${visited.length > 1 ? 's' : ''}</span></div>
      <div class="tile">${icon('camera')}<b>${myPhotos.length}</b><span>photo${myPhotos.length > 1 ? 's' : ''} prise${myPhotos.length > 1 ? 's' : ''}</span></div>
      <div class="tile">${icon('route')}<b>${fmtKm(st.total)}</b><span>parcourus en tout</span></div>
    </div>

    ${st.points.length > 1 ? '<div id="recap-map" class="map small"></div>' : ''}

    ${visited.length ? `
    <section>
      <h3 class="section-title">${icon('sparkle')} Ce que tu as découvert</h3>
      <div class="lm-list">${visited.map((v) => {
        const l = landmarkById(v.id); if (!l) return '';
        const f = l.facts[hash(day + l.id) % l.facts.length];
        return `<button class="lm" data-lm="${l.id}"><span class="lm-name">${esc(l.name)} <small>${fmtTime(v.t)}</small></span><span class="lm-fact">${esc(f)}</span>${l.facts.length > 1 ? `<span class="lm-more">+ ${l.facts.length - 1} anecdote${l.facts.length > 2 ? 's' : ''}</span>` : ''}</button>`;
      }).join('')}</div>
    </section>` : `<section class="card soft"><p class="muted">Aucun monument détecté ce jour-là. Lance le suivi GPS ou touche « J’y suis » dans le programme pour les ajouter.</p></section>`}

    ${photos.length ? `
    <section>
      <h3 class="section-title">${icon('camera')} Les photos de la famille</h3>
      <div class="mosaic">${photos.slice(0, 12).map((p) => `<button data-src="${esc(p.src)}" data-meta="${esc(memberById(p.author)?.name)} · ${fmtTime(p.t)}"><img src="${esc(p.src)}" alt="" loading="lazy"></button>`).join('')}</div>
      ${photos.length > 12 ? `<a class="link-btn" href="#/carte/${day}">Voir les ${photos.length} photos</a>` : ''}
    </section>` : ''}

    ${board.length > 1 ? `
    <section class="card">
      <h3>${icon('steps')} La famille en pas</h3>
      <ol class="board">${board.map((b, i) => `
        <li>${avatar(b.m.id, 34)}<span class="board-name">${esc(b.m.id === S.me.id ? 'Moi' : b.m.name)} ${i === 0 && b.steps > 0 ? `<span class="crown">${icon('crown')}</span>` : ''}</span>
          <span class="board-bar"><i style="width:${Math.max(4, (b.steps / Math.max(1, board[0].steps)) * 100)}%;background:${b.m.color}"></i></span>
          <b>${fmtInt(b.steps)}</b></li>`).join('')}</ol>
    </section>` : ''}

    ${tomorrow ? `
    <section class="card soft">
      <div class="eyebrow">Demain</div>
      <h3>${esc(cap(fmtDay(tomorrow.date)))} · ${esc(tomorrow.title)}</h3>
      <div class="timeline compact">${eventsFor(tomorrow, S.me.id).map((e) => eventCard(e, tomorrow.date, { compact: true })).join('')}</div>
      ${eventsFor(tomorrow, S.me.id).filter((e) => e.ticket && hasTicket(e.id, S.me.id)).map((e) => `<p class="reminder">${icon('ticket')} Ton billet pour <b>${esc(e.title)}</b> est prêt dans l’app.</p>`).join('')}
    </section>` : day === DAYS[DAYS.length - 1].date ? `<section class="card soft center"><h3>Fin du voyage</h3><p class="muted">Merci pour ces jours à Londres ensemble.</p></section>` : ''}
    `;

    bindEventActions(root);
    root.querySelectorAll('[data-lm]').forEach((b) => (b.onclick = () => openLandmark(b.dataset.lm)));
    root.querySelectorAll('.mosaic [data-src]').forEach((b) => (b.onclick = () => photoViewer(b.dataset.src, b.dataset.meta)));
    root.querySelector('#share').onclick = () => {
      const lines = [
        `Londres · ${cap(fmtDay(day))}`,
        `${fmtInt(st.steps)} pas · ${fmtKm(st.walk)} à pied`,
        visited.length ? `Lieux : ${visited.map((v) => landmarkById(v.id)?.name).filter(Boolean).join(', ')}` : '',
      ].filter(Boolean);
      navigator.share?.({ text: lines.join('\n') }).catch(() => {});
    };

    map?.remove();
    map = null;
    const el = root.querySelector('#recap-map');
    if (el) {
      map = baseMap(el, { dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false, tap: false });
      const pts = st.points.map((p) => [p.lat, p.lng]);
      L.polyline(pts, { color: '#fff', weight: 8 }).addTo(map);
      L.polyline(pts, { color: S.me.color, weight: 4.5 }).addTo(map);
      visited.forEach((v) => { const l = landmarkById(v.id); if (l) L.marker([l.lat, l.lng], { icon: starIcon() }).addTo(map); });
      myPhotos.filter((p) => p.lat).forEach((p) => L.marker([p.lat, p.lng], { icon: photoIcon(p.src, S.me.color) }).addTo(map));
      map.fitBounds(pts, { padding: [24, 24], maxZoom: 16 });
    }
  }

  await draw();
  Promise.all([sync.fetchDays(day), sync.fetchPhotos(day)]).then(() => sync.syncEnabled() && draw());
  return () => map?.remove();
}
