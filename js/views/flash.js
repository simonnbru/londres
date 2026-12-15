// Flash : la photo surprise du jour (une photo de ce qu'on voit + un selfie incrusté).
import { esc, uuid, toast, fmtTime } from '../util.js';
import { icon } from '../icons.js';
import { S, addPhotos } from '../core.js';
import * as sync from '../sync.js';
import { pushState, enablePush } from '../push.js';

const WINDOW_S = 120; // 2 minutes pour être « à l'heure »

// Mon Flash en attente (déclenché, pas encore répondu, depuis moins de 12 h)
export async function myPendingFlash(list) {
  const reals = list || (await sync.cachedReals());
  const done = (await sync.pending()).filter((o) => o.type === 'flash').map((o) => o.payload.id);
  return reals.find((r) => r.member_id === S.me.id && r.sent_at && !r.answered_at && !done.includes(r.id)
    && Date.now() - new Date(r.sent_at).getTime() < 12 * 3600e3) || null;
}

export function lateLabel(r, answeredAt = Date.now()) {
  const late = Math.round((new Date(answeredAt) - new Date(r.sent_at)) / 1000) - WINDOW_S;
  if (late <= 0) return 'à l’heure';
  const min = Math.ceil(late / 60);
  return min < 60 ? `${min} min de retard` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} de retard`;
}

// Carte « Flash » pour l'écran Jour
export async function flashCard() {
  const r = await myPendingFlash();
  if (r) {
    return `<a class="card flash-card" href="#/flash/${r.id}">
      <div class="flash-bolt">${icon('selfie')}</div>
      <div><b>C’est l’heure de ton Flash !</b><span>Une photo + un selfie pour la famille. Déclenché à ${esc(fmtTime(r.sent_at))}.</span></div>${icon('chevron')}</a>`;
  }
  const st = pushState();
  if (st === 'default') {
    return `<section class="card flash-invite">
      <div><b>${icon('bell')} Active les Flash</b><span>Chaque jour, à une heure surprise différente pour chacun, une notification te demande une photo et un selfie. Comme BeReal, en famille.</span></div>
      <button class="btn primary small" id="push-on">Activer les notifications</button></section>`;
  }
  return '';
}

export function bindFlashCard(root, rerender) {
  root.querySelector('#push-on')?.addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      const res = await enablePush();
      toast(res === 'granted' ? `${icon('check')} C’est noté : ton premier Flash arrivera par surprise.` : 'Notifications refusées : tu peux les autoriser dans Réglages › Notifications › Londres.', 5000);
    } catch {
      toast('Notifications activées sur le téléphone, mais le serveur n’a pas répondu. Réessaie plus tard.', 5000);
    }
    rerender();
  });
}

export async function render(root, [id]) {
  const reals = await sync.fetchReals();
  const r = (id && reals.find((x) => x.id === id)) || (await myPendingFlash(reals));
  if (!r || r.member_id !== S.me.id) {
    root.innerHTML = `
    <header class="top"><div><div class="eyebrow">Flash</div><h1>Pas de Flash en cours</h1></div></header>
    <p class="muted">Ton prochain Flash arrivera par surprise, entre 9h30 et 21h. Garde les notifications activées !</p>
    <a class="btn ghost" href="#/discussion">${icon('chat')} Voir les Flash de la famille</a>`;
    return;
  }
  if (r.answered_at) {
    root.innerHTML = `
    <header class="top"><div><div class="eyebrow">Flash</div><h1>Déjà envoyé !</h1></div></header>
    ${r.photo_url ? `<img class="flash-result" src="${esc(r.photo_url)}" alt="">` : ''}
    <a class="btn ghost" href="#/discussion">${icon('chat')} Voir les Flash de la famille</a>`;
    return;
  }

  let main = null, selfie = null, composite = null;
  const draw = () => {
    root.innerHTML = `
    <section class="flash">
      <div class="flash-top">
        <div><div class="eyebrow">Flash du jour</div><h1>⚡ À toi de jouer</h1></div>
        <div class="flash-timer" id="timer"></div>
      </div>
      ${composite ? `<img class="flash-result" src="${composite.url}" alt="Aperçu">` : `
      <div class="flash-steps">
        <button class="flash-step ${main ? 'done' : 'todo'}" id="shot-main">${icon(main ? 'check' : 'camera')}<b>1. Ce que tu vois</b><span>Appareil photo arrière</span></button>
        <button class="flash-step ${selfie ? 'done' : main ? 'todo' : ''}" id="shot-selfie" ${main ? '' : 'disabled'}>${icon(selfie ? 'check' : 'selfie')}<b>2. Ton selfie</b><span>Caméra avant</span></button>
      </div>`}
      ${composite ? `
      <button class="btn primary" id="send">${icon('send')} Envoyer à la famille</button>
      <button class="btn ghost" id="redo">Recommencer</button>` : ''}
    </section>`;
    root.querySelector('#shot-main')?.addEventListener('click', () => pick('environment', async (f) => { main = f; draw(); }));
    root.querySelector('#shot-selfie')?.addEventListener('click', () => pick('user', async (f) => { selfie = f; composite = await compose(main, selfie, r); draw(); }));
    root.querySelector('#redo')?.addEventListener('click', () => { main = selfie = null; composite = null; draw(); });
    root.querySelector('#send')?.addEventListener('click', send);
    tick();
  };

  let timer = null;
  const tick = () => {
    const el = root.querySelector('#timer');
    if (!el) return;
    const left = WINDOW_S - Math.round((Date.now() - new Date(r.sent_at)) / 1000);
    el.className = 'flash-timer ' + (left > 0 ? '' : 'late');
    el.textContent = left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : lateLabel(r);
  };
  timer = setInterval(tick, 1000);

  async function send() {
    const btn = root.querySelector('#send');
    btn.disabled = true;
    const file = new File([composite.blob], `flash-${r.id}.jpg`, { type: 'image/jpeg' });
    const [p] = await addPhotos([file], { caption: 'flash' });
    if (!p) { btn.disabled = false; return; }
    const t = Date.now();
    const m = { id: uuid(), author: S.me.id, body: `⚡ Flash de ${fmtTime(r.sent_at)} · ${lateLabel(r, t)}`, localPhotoId: p.id, t };
    await sync.enqueue('message', m, m.id);
    await sync.enqueue('flash', { id: r.id, localPhotoId: p.id, t }, 'flash:' + r.id);
    sync.flush();
    toast(`${icon('check')} Flash envoyé !`);
    location.hash = '#/discussion';
  }

  draw();
  return () => clearInterval(timer);
}

function pick(facing, onFile) {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/*';
  inp.setAttribute('capture', facing);
  inp.style.display = 'none';
  inp.onchange = () => { const f = inp.files[0]; inp.remove(); if (f) onFile(f); };
  document.body.append(inp);
  inp.click();
}

async function loadImg(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
  if (bmp) return bmp;
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await img.decode();
  return img;
}

// Photo principale en 3:4, selfie en médaillon arrondi en haut à gauche, bandeau en bas.
async function compose(mainFile, selfieFile, r) {
  const W = 1080, H = 1440;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const cover = (img, x, y, w, h) => {
    const s = Math.max(w / img.width, h / img.height);
    const sw = w / s, sh = h / s;
    g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  };
  const round = (x, y, w, h, rad) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, rad) : g.rect(x, y, w, h); };
  cover(await loadImg(mainFile), 0, 0, W, H);
  const sw = 330, sh = 440, sx = 36, sy = 36;
  g.save(); round(sx - 6, sy - 6, sw + 12, sh + 12, 34); g.fillStyle = '#fff'; g.fill(); g.restore();
  g.save(); round(sx, sy, sw, sh, 28); g.clip(); cover(await loadImg(selfieFile), sx, sy, sw, sh); g.restore();
  const grad = g.createLinearGradient(0, H - 220, 0, H);
  grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,.6)');
  g.fillStyle = grad; g.fillRect(0, H - 220, W, 220);
  g.fillStyle = '#fff';
  g.font = '700 46px -apple-system, system-ui, sans-serif';
  g.fillText(`⚡ ${S.me.name} · ${fmtTime(r.sent_at)}`, 44, H - 84);
  g.font = '500 32px -apple-system, system-ui, sans-serif';
  g.fillText(`Londres · ${lateLabel(r)}`, 44, H - 38);
  const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.86));
  return { blob, url: URL.createObjectURL(blob) };
}
