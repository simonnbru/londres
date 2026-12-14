import { MEMBERS, memberById } from '../config.js';
import { DAYS, dayByDate } from '../program.js';
import { esc, dayKey, fmtDay, cap, fmtKm, fmtInt, fmtTime, toast } from '../util.js';
import { icon } from '../icons.js';
import { S, avatar, photosOf, addPhotos, filePicker, openLandmark, photoViewer, queueDaySync, deletePhoto } from '../core.js';
import { landmarkById } from '../landmarks.js';
import * as geo from '../geo.js';
import * as sync from '../sync.js';
import { dayChips } from './parts.js';
import { kv } from '../db.js';
import { WALKS, walkById, HOME } from '../guide-data.js';

export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTR = '© OpenStreetMap';

export function baseMap(el, opts = {}) {
  const map = L.map(el, { zoomControl: false, attributionControl: true, ...opts }).setView([51.507, -0.118], 13);
  L.tileLayer(TILE_URL, { attribution: ATTR, maxZoom: 19 }).addTo(map);
  map.attributionControl.setPrefix(false);
  return map;
}

export function photoIcon(src, color) {
  return L.divIcon({ className: '', html: `<div class="photo-pin" style="--c:${color}"><img src="${esc(src)}" alt=""></div>`, iconSize: [38, 38], iconAnchor: [19, 19] });
}
export const starIcon = () => L.divIcon({ className: '', html: `<div class="star-pin">${icon('star')}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] });

export async function render(root, [date, walkId]) {
  const today = dayKey();
  const day = date || (dayByDate(today) ? today : DAYS[0].date);
  let shown = new Set((await kv.get('map-members')) || MEMBERS.map((m) => m.id));

  root.innerHTML = `
  <header class="top"><div><div class="eyebrow">${esc(cap(fmtDay(day)))}</div><h1>Carte</h1></div>
    <button class="icon-btn" id="add" aria-label="Ajouter des photos">${icon('camera')}</button></header>
  ${dayChips(DAYS, day, (d) => `#/carte/${d}${walkId ? '/' + walkId : ''}`)}
  <div class="map-wrap">
    <div id="map" class="map"></div>
    <button class="map-btn" id="locate" aria-label="Me localiser">${icon('locate')}</button>
  </div>
  <div class="member-switch walks">
    ${WALKS.map((w) => `<a class="${w.id === walkId ? 'on' : ''}" style="--c:${w.color}" href="#/carte/${day}${w.id === walkId ? '' : '/' + w.id}"><i></i><span>${esc(w.title)}</span></a>`).join('')}
  </div>
  <div class="member-switch toggles">
    ${MEMBERS.map((m) => `<button class="${shown.has(m.id) ? 'on' : ''}" data-m="${m.id}" style="--c:${m.color}">${avatar(m.id, 24)}<span>${m.id === S.me.id ? 'Moi' : esc(m.name)}</span></button>`).join('')}
  </div>
  <section class="card">
    <div class="stats" id="stats"></div>
    <details class="steps-fix">
      <summary>Corriger mes pas avec l’app Santé</summary>
      <p class="muted small">Le nombre de pas est estimé avec le GPS. Pour le chiffre exact, ouvre l’app <b>Santé</b> › <b>Pas</b> et recopie-le ici.</p>
      <form id="steps-form" class="row">
        <input type="number" inputmode="numeric" id="steps-input" placeholder="ex. 14 500" min="0" max="100000">
        <button class="btn primary small">Enregistrer</button>
      </form>
    </details>
  </section>
  <section id="places"></section>
  <section id="photos"></section>`;

  const map = baseMap(root.querySelector('#map'));
  const layers = L.layerGroup().addTo(map);
  let meMarker = null;

  async function draw(fit = false) {
    layers.clearLayers();
    const bounds = [];
    const family = await sync.cachedDays(day);
    // Tracés
    for (const m of MEMBERS) {
      if (!shown.has(m.id)) continue;
      let pts;
      if (m.id === S.me.id) pts = (await geo.dayStats(day)).points.map((p) => [p.lat, p.lng]);
      else pts = (family.find((d) => d.author === m.id)?.points || []).map((p) => [p[0], p[1]]);
      if (pts.length > 1) {
        L.polyline(pts, { color: '#fff', weight: 8, opacity: 0.9 }).addTo(layers);
        L.polyline(pts, { color: m.color, weight: 4.5, opacity: 0.95 }).addTo(layers);
      }
      if (pts.length) L.circleMarker(pts[pts.length - 1], { radius: 6, color: '#fff', weight: 2, fillColor: m.color, fillOpacity: 1 }).addTo(layers).bindTooltip(m.name);
      bounds.push(...pts);
    }
    // Monuments
    const visited = await geo.visitedOn(day);
    const famVisited = family.filter((d) => shown.has(d.author)).flatMap((d) => d.visited || []);
    const allVisited = [...new Map([...visited, ...famVisited].map((v) => [v.id, v])).values()];
    for (const v of allVisited) {
      const l = landmarkById(v.id);
      if (!l) continue;
      L.marker([l.lat, l.lng], { icon: starIcon() }).addTo(layers).on('click', () => openLandmark(l.id));
    }
    // Lieux du programme
    for (const e of dayByDate(day)?.events || []) {
      if (!e.lat) continue;
      L.circleMarker([e.lat, e.lng], { radius: 7, color: '#13213A', weight: 2, fillColor: '#F7F3EC', fillOpacity: 1 })
        .addTo(layers).bindTooltip(`${e.time} · ${e.title}`);
      bounds.push([e.lat, e.lng]);
    }
    // Photos
    const photos = (await photosOf(day)).filter((p) => p.lat && shown.has(p.author));
    for (const p of photos) {
      L.marker([p.lat, p.lng], { icon: photoIcon(p.src, memberById(p.author)?.color) }).addTo(layers)
        .on('click', () => photoViewer(p.src, `${esc(memberById(p.author)?.name)} · ${fmtTime(p.t)}`));
    }
    // Logement
    L.marker([HOME.lat, HOME.lng], { icon: L.divIcon({ className: '', html: `<div class="home-pin">${icon('home')}</div>`, iconSize: [32, 32], iconAnchor: [16, 16] }) })
      .addTo(layers).bindTooltip('Appart');
    // Balades
    for (const w of WALKS) {
      const sel = w.id === walkId;
      if (walkId && !sel) continue;
      const line = w.pts.map((p) => [p[0], p[1]]);
      L.polyline(line, { color: w.color, weight: sel ? 5 : 3, opacity: sel ? 0.95 : 0.5, dashArray: '2 9', lineCap: 'round' }).addTo(layers);
      if (sel) {
        w.pts.filter((p) => p[2]).forEach((p, i) => L.marker([p[0], p[1]], { icon: L.divIcon({ className: '', html: `<div class="walk-pin" style="--c:${w.color}">${i + 1}</div>`, iconSize: [22, 22], iconAnchor: [11, 11] }) }).addTo(layers).bindTooltip(p[2]));
      }
    }
    if (fit && walkId && walkById(walkId)) { map.fitBounds(walkById(walkId).pts.map((p) => [p[0], p[1]]), { padding: [30, 30] }); fit = false; }
    if (fit && bounds.length) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 16 });

    // Stats
    const st = await geo.dayStats(day);
    root.querySelector('#stats').innerHTML = `
      <div class="stat"><b>${fmtInt(st.steps)}</b><span>pas${st.stepsManual ? '' : ' (estim.)'}</span></div>
      <div class="stat"><b>${fmtKm(st.walk)}</b><span>à pied</span></div>
      <div class="stat"><b>${visited.length}</b><span>lieu${visited.length > 1 ? 'x' : ''}</span></div>`;
    root.querySelector('#steps-input').value = st.stepsManual ? st.steps : '';

    root.querySelector('#places').innerHTML = allVisited.length ? `
      <h3 class="section-title">${icon('sparkle')} Lieux visités</h3>
      <div class="lm-list">${allVisited.map((v) => { const l = landmarkById(v.id); return l ? `<button class="lm" data-lm="${l.id}"><span class="lm-name">${esc(l.name)}</span><span class="lm-fact">${esc(l.facts[0])}</span></button>` : ''; }).join('')}</div>` : '';
    root.querySelectorAll('[data-lm]').forEach((b) => (b.onclick = () => openLandmark(b.dataset.lm)));

    const allPhotos = await photosOf(day);
    root.querySelector('#photos').innerHTML = `
      <h3 class="section-title">${icon('camera')} Photos du jour <small class="muted">${allPhotos.length}</small></h3>
      <div class="grid">
        <button class="grid-add" id="add2">${icon('plus')}<span>Ajouter</span></button>
        ${allPhotos.map((p) => `<button class="grid-item" data-src="${esc(p.src)}" data-id="${p.id}" data-author="${p.author}" data-t="${p.t}" data-local="${p.local ? 1 : ''}"><img src="${esc(p.src)}" alt="" loading="lazy">${avatar(p.author, 22, 'corner')}</button>`).join('')}
      </div>`;
    root.querySelector('#add2').onclick = pick;
    root.querySelectorAll('.grid-item').forEach((b) => (b.onclick = () => {
      const meta = `${esc(memberById(b.dataset.author)?.name)} · ${fmtTime(+b.dataset.t)}`;
      photoViewer(b.dataset.src, meta);
      if (b.dataset.local) {
        const sheet = document.querySelector('.sheet');
        const del = document.createElement('button');
        del.className = 'link-btn danger';
        del.textContent = 'Supprimer cette photo';
        del.onclick = async () => { if (confirm('Supprimer cette photo ?')) { await deletePhoto(b.dataset.id); document.querySelector('.sheet-wrap')._close(); draw(); } };
        sheet.append(del);
      }
    }));
  }

  const pick = () => filePicker({ onFiles: async (f) => { await addPhotos(f); draw(); } });
  root.querySelector('#add').onclick = pick;

  root.querySelectorAll('[data-m]').forEach((b) => (b.onclick = async () => {
    const id = b.dataset.m;
    shown.has(id) ? shown.delete(id) : shown.add(id);
    b.classList.toggle('on');
    await kv.set('map-members', [...shown]);
    draw();
  }));

  root.querySelector('#locate').onclick = async () => {
    const p = await geo.snapshot({ store: day === today });
    if (!p) { toast('Position indisponible. Vérifie que la localisation est autorisée.'); return; }
    if (meMarker) meMarker.remove();
    meMarker = L.circleMarker([p.lat, p.lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#1a73e8', fillOpacity: 1 }).addTo(map);
    map.setView([p.lat, p.lng], 16);
    if (day === today) queueDaySync(day);
  };

  root.querySelector('#steps-form').onsubmit = async (ev) => {
    ev.preventDefault();
    const v = root.querySelector('#steps-input').value.trim();
    await geo.setManualSteps(day, v === '' ? null : Number(v));
    queueDaySync(day, 0);
    toast(`${icon('check')} Pas enregistrés`);
    draw();
  };

  await draw(true);
  setTimeout(() => map.invalidateSize(), 50);
  sync.fetchDays(day).then(() => draw());
  sync.fetchPhotos(day).then(() => draw());

  let pt = 0;
  const onPoint = (e) => { if (e.detail.day === day && Date.now() - pt > 8000) { pt = Date.now(); draw(); } };
  const onRemote = () => Promise.all([sync.fetchDays(day), sync.fetchPhotos(day)]).then(() => draw());
  geo.bus.addEventListener('point', onPoint);
  sync.bus.addEventListener('day', onRemote);
  sync.bus.addEventListener('photo', onRemote);
  return () => {
    geo.bus.removeEventListener('point', onPoint);
    sync.bus.removeEventListener('day', onRemote);
    sync.bus.removeEventListener('photo', onRemote);
    map.remove();
  };
}
