// « Wrapped » du voyage : le bilan en stories, façon Spotify. Disponible à partir du dernier jour.
import { MEMBERS, TRIP, memberById } from '../config.js';
import { DAYS } from '../program.js';
import { LANDMARKS, landmarkById } from '../landmarks.js';
import { esc, fmtDay, cap, fmtInt, toast } from '../util.js';
import { icon } from '../icons.js';
import { S, avatar } from '../core.js';
import * as sync from '../sync.js';
import * as geo from '../geo.js';
import * as wx from '../weather.js';

const SLIDE_MS = 7000;

// Le Wrapped s'ouvre le dernier jour à partir de 17h (et reste ensuite)
export function wrappedOpen(now = new Date()) {
  const unlock = new Date(TRIP.end + 'T17:00');
  return now >= unlock;
}

const km = (m) => (m / 1000).toFixed(1).replace('.', ',');
const first = (s) => s.split(' ')[0];

async function collect() {
  const trip = (await sync.fetchTrip()) || { days: [], photos: [], messages: [], reals: [] };
  const per = Object.fromEntries(MEMBERS.map((m) => [m.id, { id: m.id, name: m.name, walk: 0, steps: 0, places: new Set(), photos: 0, msgs: 0, flash: 0, onTime: 0 }]));
  const byDay = {};

  // mes propres journées : ce téléphone est la source la plus à jour
  const mine = {};
  for (const d of DAYS) {
    const st = await geo.dayStats(d.date);
    if (st.points.length || st.stepsManual) mine[d.date] = { walk_m: st.walk, steps: st.steps, visited: await geo.visitedOn(d.date) };
  }
  const rows = trip.days.filter((r) => r.author !== S.me.id);
  for (const [day, r] of Object.entries(mine)) rows.push({ author: S.me.id, day, ...r });

  for (const r of rows) {
    const p = per[r.author];
    if (!p) continue;
    p.walk += r.walk_m || 0;
    p.steps += r.steps || 0;
    (r.visited || []).forEach((v) => p.places.add(v.id));
    byDay[r.day] = (byDay[r.day] || 0) + (r.walk_m || 0);
  }
  const photos = trip.photos.filter((x) => x.caption !== 'flash');
  photos.forEach((x) => per[x.author] && per[x.author].photos++);
  trip.messages.forEach((x) => per[x.author] && per[x.author].msgs++);
  (trip.reals || []).forEach((r) => {
    if (!r.answered_at || !per[r.member_id]) return;
    per[r.member_id].flash++;
    if (new Date(r.answered_at) - new Date(r.sent_at) <= 120000) per[r.member_id].onTime++;
  });

  const people = Object.values(per);
  const totalWalk = people.reduce((a, p) => a + p.walk, 0);
  const totalSteps = people.reduce((a, p) => a + p.steps, 0);
  const allPlaces = new Set(people.flatMap((p) => [...p.places]));
  const bestDay = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0];
  const w = await wx.cached();
  const weather = DAYS.map((d) => wx.forDay(w, d.date)).filter(Boolean);
  return { people, totalWalk, totalSteps, allPlaces, bestDay, photos, messages: trip.messages, reals: trip.reals || [], weather };
}

const top = (people, k) => [...people].sort((a, b) => (typeof b[k] === 'object' ? b[k].size - a[k].size : b[k] - a[k]))[0];
const val = (p, k) => (typeof p[k] === 'object' ? p[k].size : p[k]);

// Un petit titre pour chacun, selon là où il a brillé
function personas(d) {
  const titles = [
    ['steps', 'Le marathonien', 'Le plus de pas de la famille'],
    ['places', 'L’explorateur', 'Le plus de lieux découverts'],
    ['photos', 'Le paparazzi', 'Le plus de photos'],
    ['msgs', 'Le bavard', 'Le plus de messages dans la discussion'],
    ['onTime', 'Le plus rapide', 'Le plus de Flash à l’heure'],
  ];
  const out = {};
  const taken = new Set();
  for (const [k, title, why] of titles) {
    const ranked = [...d.people].sort((a, b) => val(b, k) - val(a, k));
    const p = ranked.find((x) => !taken.has(x.id) && val(x, k) > 0);
    if (p) { out[p.id] = { title, why }; taken.add(p.id); }
  }
  for (const p of d.people) if (!out[p.id]) out[p.id] = { title: 'Le cœur du groupe', why: 'Sans qui le voyage n’aurait pas été le même' };
  return out;
}

function slides(d) {
  const me = d.people.find((p) => p.id === S.me.id);
  const champ = top(d.people, 'steps');
  const photographer = top(d.people, 'photos');
  const talker = top(d.people, 'msgs');
  const pers = personas(d);
  const maxSteps = Math.max(1, ...d.people.map((p) => p.steps));
  const mosaic = [...d.photos].sort(() => Math.random() - 0.5).slice(0, 9);
  const coldest = [...d.weather].sort((a, b) => a.min - b.min)[0];
  const rainy = d.weather.filter((f) => f.rain >= 50).length;
  const bestDayInfo = d.bestDay && DAYS.find((x) => x.date === d.bestDay[0]);
  const flashTotal = d.people.reduce((a, p) => a + p.flash, 0);
  const s = [];

  s.push({ bg: 'navy', html: `
    <div class="w-kicker">Londres · décembre 2026</div>
    <h1 class="w-huge">Votre voyage,<br>en résumé</h1>
    <div class="w-avatars">${MEMBERS.map((m) => avatar(m.id, 64)).join('')}</div>
    <p class="w-sub">5 jours, 4 Londoniens d’adoption.<br>Touchez pour avancer.</p>` });

  s.push({ bg: 'red', html: `
    <div class="w-kicker">Ensemble, vous avez marché</div>
    <div class="w-num">${km(d.totalWalk)}<small> km</small></div>
    <p class="w-sub">soit ${fmtInt(d.totalSteps)} pas au total.<br>${d.totalWalk > 3100 ? `${Math.round(d.totalWalk / 310)} fois la hauteur du Shard.` : 'Et chaque pas comptait.'}</p>` });

  s.push({ bg: 'gold', html: `
    <div class="w-kicker">Le roi (ou la reine) du bitume</div>
    <div class="w-crown">${icon('crown')}${avatar(champ.id, 110)}</div>
    <h2 class="w-title">${esc(champ.name)}</h2>
    <div class="w-bars">${[...d.people].sort((a, b) => b.steps - a.steps).map((p) => `
      <div class="w-bar"><span>${esc(first(p.name))}</span><div><i style="width:${(p.steps / maxSteps) * 100}%;background:${memberById(p.id).color}"></i></div><b>${fmtInt(p.steps)}</b></div>`).join('')}</div>` });

  if (bestDayInfo) s.push({ bg: 'navy', html: `
    <div class="w-kicker">Votre plus grosse journée</div>
    <h2 class="w-title">${esc(cap(fmtDay(bestDayInfo.date)))}</h2>
    <div class="w-num">${km(d.bestDay[1])}<small> km</small></div>
    <p class="w-sub">${esc(bestDayInfo.title)}<br><span class="w-muted">${esc(bestDayInfo.mood || '')}</span></p>` });

  if (d.allPlaces.size) {
    const names = [...d.allPlaces].map((id) => landmarkById(id)?.name).filter(Boolean);
    s.push({ bg: 'green', html: `
      <div class="w-kicker">Lieux découverts</div>
      <div class="w-num">${d.allPlaces.size}<small> sur ${LANDMARKS.length}</small></div>
      <div class="w-tags">${names.slice(0, 14).map((n) => `<span>${esc(n)}</span>`).join('')}${names.length > 14 ? `<span>+${names.length - 14}</span>` : ''}</div>` });
  }

  if (d.photos.length) s.push({ bg: 'navy', html: `
    <div class="w-kicker">${d.photos.length} photos partagées</div>
    <div class="w-mosaic">${mosaic.map((p) => `<img src="${esc(p.url)}" alt="" loading="eager">`).join('')}</div>
    <p class="w-sub">Paparazzi en chef : <b>${esc(photographer.name)}</b> (${photographer.photos})</p>` });

  if (flashTotal) {
    const fast = top(d.people, 'onTime');
    s.push({ bg: 'red', html: `
      <div class="w-kicker">Les Flash</div>
      <div class="w-num">${flashTotal}<small> Flash</small></div>
      <p class="w-sub">${fast.onTime ? `Le plus réactif : <b>${esc(fast.name)}</b>, ${fast.onTime} Flash en moins de 2 minutes.` : 'Personne à l’heure… mais tout le monde a joué le jeu !'}</p>` });
  }

  if (d.messages.length) s.push({ bg: 'gold', html: `
    <div class="w-kicker">Dans la discussion</div>
    <div class="w-num">${d.messages.length}<small> messages</small></div>
    <p class="w-sub">Le plus bavard : <b>${esc(talker.name)}</b> (${talker.msgs})</p>` });

  if (coldest) s.push({ bg: 'navy', html: `
    <div class="w-kicker">Côté météo</div>
    <div class="w-num">${coldest.min}<small>°C</small></div>
    <p class="w-sub">au plus froid, le ${esc(fmtDay(DAYS[d.weather.indexOf(coldest)]?.date || TRIP.start))}.<br>${rainy ? `${rainy} jour${rainy > 1 ? 's' : ''} de pluie : so British.` : 'Et presque pas de pluie : un miracle londonien.'}</p>` });

  if (me) s.push({ bg: 'green', html: `
    <div class="w-kicker">Et toi, ${esc(S.me.name)} ?</div>
    <div class="w-crown small">${avatar(me.id, 90)}</div>
    <h2 class="w-title">${esc(pers[me.id].title)}</h2>
    <p class="w-sub w-muted">${esc(pers[me.id].why)}</p>
    <div class="w-grid">
      <div><b>${km(me.walk)}</b><span>km à pied</span></div>
      <div><b>${fmtInt(me.steps)}</b><span>pas</span></div>
      <div><b>${me.places.size}</b><span>lieux</span></div>
      <div><b>${me.photos}</b><span>photos</span></div>
    </div>` });

  s.push({ bg: 'red', html: `
    <div class="w-kicker">Les titres de la famille</div>
    <div class="w-awards">${d.people.map((p) => `<div>${avatar(p.id, 52)}<span><b>${esc(p.name)}</b>${esc(pers[p.id].title)}</span></div>`).join('')}</div>
    <h2 class="w-title">Cheers, et à la prochaine !</h2>
    <button class="w-share" id="w-share">${icon('share')} Partager mon bilan</button>` });
  return { list: s, me, pers };
}

export async function render(root) {
  root.innerHTML = '<div class="wrapped w-navy"><div class="w-loading">Préparation de votre bilan…</div></div>';
  const d = await collect();
  const { list, me, pers } = slides(d);
  let i = 0;
  let timer = null;
  let paused = false;

  const show = () => {
    const sl = list[i];
    root.innerHTML = `
    <div class="wrapped w-${sl.bg}">
      <div class="w-progress">${list.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"><b style="animation-duration:${SLIDE_MS}ms"></b></i>`).join('')}</div>
      <button class="w-close" onclick="goBack('#/')" aria-label="Fermer">${icon('close')}</button>
      <div class="w-slide">${sl.html}</div>
      <div class="w-tap w-prev"></div><div class="w-tap w-next"></div>
    </div>`;
    root.querySelector('.w-prev').onclick = () => go(-1);
    root.querySelector('.w-next').onclick = () => go(1);
    root.querySelector('#w-share')?.addEventListener('click', share);
    const wr = root.querySelector('.wrapped');
    wr.addEventListener('pointerdown', () => { paused = true; wr.classList.add('paused'); });
    wr.addEventListener('pointerup', () => { paused = false; wr.classList.remove('paused'); });
    clearTimeout(timer);
    if (i < list.length - 1) timer = setTimeout(function next() { if (paused) { timer = setTimeout(next, 300); return; } go(1); }, SLIDE_MS);
  };
  const go = (n) => { i = Math.max(0, Math.min(list.length - 1, i + n)); show(); };

  async function share() {
    const blob = await shareImage(d, me, pers);
    const file = new File([blob], 'londres-wrapped.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Notre voyage à Londres' }); } catch { /* annulé */ }
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'londres-wrapped.png'; a.click();
      toast('Image enregistrée');
    }
  }

  show();
  return () => clearTimeout(timer);
}

// Image à partager (format story 1080×1920)
async function shareImage(d, me, pers) {
  const W = 1080, H = 1920;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#23365A'); grad.addColorStop(1, '#13213A');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.fillStyle = '#C8102E'; g.fillRect(0, 0, W, 18);
  g.fillStyle = '#F6EBC8';
  g.font = '600 44px -apple-system, system-ui, sans-serif';
  g.fillText('LONDRES · DÉCEMBRE 2026', 90, 190);
  g.fillStyle = '#fff';
  g.font = '700 110px Georgia, serif';
  g.fillText('Notre voyage', 90, 330);
  g.fillText('en famille', 90, 450);
  const rows = [
    [`${km(d.totalWalk)} km`, 'marchés ensemble'],
    [fmtInt(d.totalSteps), 'pas au total'],
    [String(d.allPlaces.size), 'lieux découverts'],
    [String(d.photos.length), 'photos partagées'],
  ];
  rows.forEach(([big, small], k) => {
    const y = 650 + k * 210;
    g.fillStyle = '#C9A227'; g.font = '800 120px -apple-system, system-ui, sans-serif'; g.fillText(big, 90, y);
    g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '500 44px -apple-system, system-ui, sans-serif'; g.fillText(small, 90, y + 60);
  });
  if (me) {
    g.fillStyle = '#fff'; g.font = '700 56px -apple-system, system-ui, sans-serif';
    g.fillText(`${S.me.name} : ${pers[me.id].title}`, 90, 1560);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '500 42px -apple-system, system-ui, sans-serif';
    g.fillText(`${km(me.walk)} km · ${fmtInt(me.steps)} pas · ${me.places.size} lieux`, 90, 1630);
  }
  g.fillStyle = 'rgba(255,255,255,.5)'; g.font = '500 36px -apple-system, system-ui, sans-serif';
  g.fillText('Simon · Léa · Marc · Françoise', 90, 1800);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}
