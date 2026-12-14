// État partagé + composants réutilisés par les écrans.
import { MEMBERS, TRIP, memberById } from './config.js';
import { kv, store } from './db.js';
import { esc, initials, uuid, dayKey, resizeImage, exifGps, toast } from './util.js';
import { icon } from './icons.js';
import * as sync from './sync.js';
import * as geo from './geo.js';
import { landmarkById } from './landmarks.js';
import { TICKETS } from './program.js';

export const S = {
  me: null,          // { id, name, color, avatar }
  remote: {},        // id → { avatar } venant du serveur
  tickets: {},       // eventId → memberId → { type, value, label }
};

export async function loadTickets() {
  const t = {};
  for (const [ev, byMember] of Object.entries(TICKETS)) t[ev] = { ...byMember };
  for (const r of await sync.cachedTickets()) {
    t[r.event_id] = t[r.event_id] || {};
    t[r.event_id][r.member_id] = { type: r.type, value: r.value, label: r.label };
  }
  S.tickets = t;
}
export const ticketFor = (eventId, memberId) => S.tickets[eventId]?.[memberId] || null;

export async function loadMe() {
  const saved = await kv.get('me');
  if (!saved) return null;
  const m = memberById(saved.id);
  if (!m) return null;
  S.me = { ...m, avatar: saved.avatar || null };
  return S.me;
}

export async function saveMe(id, avatar) {
  await kv.set('me', { id, avatar: avatar || null });
  await loadMe();
  sync.enqueue('member', { id, name: S.me.name, avatar: avatar || null }, 'member');
}

export async function loadRemoteMembers() {
  const list = await sync.cachedMembers();
  S.remote = Object.fromEntries(list.map((m) => [m.id, m]));
}

export function avatarUrl(id) {
  if (S.me && id === S.me.id && S.me.avatar) return S.me.avatar;
  return S.remote[id]?.avatar || null;
}

export function avatar(id, size = 40, extra = '') {
  const m = memberById(id) || { name: '?', color: '#888' };
  const url = avatarUrl(id);
  const style = `width:${size}px;height:${size}px;--c:${m.color};font-size:${Math.round(size * 0.38)}px`;
  return url
    ? `<span class="avatar ${extra}" style="${style}"><img src="${esc(url)}" alt="${esc(m.name)}"></span>`
    : `<span class="avatar ${extra}" style="${style}">${esc(initials(m.name))}</span>`;
}

export const membersOtherThanMe = () => MEMBERS.filter((m) => m.id !== S.me?.id);

// Phase du voyage
export function tripPhase(today = dayKey()) {
  if (today < TRIP.start) return 'before';
  if (today > TRIP.end) return 'after';
  return 'during';
}

// ── Photos ────────────────────────────────────────────────
export async function addPhotos(files, { caption } = {}) {
  const day = dayKey();
  let here = null;
  const added = [];
  for (const file of files) {
    try {
      const gps = await exifGps(file);
      const blob = await resizeImage(file);
      let pos = gps;
      if (!pos) {
        here = here || (await geo.snapshot({ store: true, timeout: 8000 }));
        pos = here;
      }
      const p = {
        id: uuid(), day, author: S.me.id, blob, t: Date.now(),
        lat: pos?.lat ?? null, lng: pos?.lng ?? null, caption: caption || null,
      };
      await store.put('photos', p);
      if (gps) await geo.addPoint({ day, t: p.t, lat: gps.lat, lng: gps.lng, acc: 30, src: 'photo' });
      sync.enqueue('photo', { id: p.id });
      added.push(p);
    } catch (e) {
      console.error(e);
      toast('Impossible de lire une des photos.');
    }
  }
  if (added.length) toast(`${icon('camera')} ${added.length} photo${added.length > 1 ? 's' : ''} ajoutée${added.length > 1 ? 's' : ''}`);
  queueDaySync(day);
  return added;
}

// Photos du jour : les miennes (locales) + celles de la famille (serveur)
const blobUrls = new Map();
const blobUrl = (p) => { if (!blobUrls.has(p.id)) blobUrls.set(p.id, URL.createObjectURL(p.blob)); return blobUrls.get(p.id); };

export async function photosOf(day) {
  const local = await store.byDay('photos', day);
  const urls = new Map();
  const out = local.map((p) => {
    const src = p.blob ? blobUrl(p) : p.url;
    return { id: p.id, author: p.author, src, t: p.t, lat: p.lat, lng: p.lng, local: true };
  });
  local.forEach((p) => urls.set(p.id, true));
  const remote = await sync.cachedPhotos(day);
  for (const r of remote) {
    if (urls.has(r.id)) continue;
    out.push({ id: r.id, author: r.author, src: r.url, t: new Date(r.taken_at).getTime(), lat: r.lat, lng: r.lng });
  }
  return out.sort((a, b) => a.t - b.t);
}

export async function deletePhoto(id) {
  await store.del('photos', id);
  sync.enqueue('photoDelete', { id });
}

// ── Résumé de journée envoyé à la famille ─────────────────
const dayTimers = {};
export function queueDaySync(day = dayKey(), delay = 20000) {
  if (!sync.syncEnabled() || !S.me) return;
  clearTimeout(dayTimers[day]);
  dayTimers[day] = setTimeout(async () => {
    const st = await geo.dayStats(day);
    const visited = await geo.visitedOn(day);
    const step = Math.max(1, Math.ceil(st.points.length / 800));
    const points = st.points.filter((_, i) => i % step === 0 || i === st.points.length - 1)
      .map((p) => [+p.lat.toFixed(5), +p.lng.toFixed(5), Math.round(p.t / 1000)]);
    sync.enqueue('day', {
      author: S.me.id, day, points, distance_m: Math.round(st.total), walk_m: Math.round(st.walk),
      steps: st.steps, visited,
    }, 'day:' + day);
  }, delay);
}

// ── Fiche anecdotes ───────────────────────────────────────
export function openSheet(html, { onClose } = {}) {
  closeSheet();
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet-backdrop"></div><div class="sheet" role="dialog"><div class="sheet-grip"></div>${html}</div>`;
  document.body.append(wrap);
  requestAnimationFrame(() => wrap.classList.add('open'));
  const close = () => { wrap.classList.remove('open'); setTimeout(() => wrap.remove(), 250); onClose?.(); };
  wrap.querySelector('.sheet-backdrop').onclick = close;
  wrap.querySelectorAll('[data-close]').forEach((b) => (b.onclick = close));
  wrap._close = close;
  return wrap;
}
export function closeSheet() { document.querySelector('.sheet-wrap')?._close?.(); }

export function openLandmark(id) {
  const l = landmarkById(id);
  if (!l) return;
  openSheet(`
    <div class="sheet-head">
      <div><div class="eyebrow">${icon('sparkle')} ${esc(l.area)}</div><h2>${esc(l.name)}</h2></div>
      <button class="icon-btn" data-close aria-label="Fermer">${icon('close')}</button>
    </div>
    <ol class="facts">${l.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ol>
  `);
}

export function photoViewer(src, meta = '') {
  openSheet(`
    <div class="sheet-head"><div class="eyebrow">${meta}</div><button class="icon-btn" data-close aria-label="Fermer">${icon('close')}</button></div>
    <img class="viewer-img" src="${esc(src)}" alt="">
  `);
}

export function filePicker({ multiple = true, onFiles }) {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/*';
  inp.multiple = multiple;
  inp.style.display = 'none';
  inp.onchange = () => { const f = [...inp.files]; inp.remove(); if (f.length) onFiles(f); };
  document.body.append(inp);
  inp.click();
}
