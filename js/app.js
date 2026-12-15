import { S, loadMe, loadRemoteMembers, queueDaySync, loadTickets } from './core.js';
import { esc, dayKey, toast } from './util.js';
import { icon } from './icons.js';
import * as geo from './geo.js';
import * as sync from './sync.js';
import { needsInstall, renderInstall, renderOnboarding } from './views/onboarding.js';
import * as today from './views/today.js';
import * as program from './views/program.js';
import * as tickets from './views/tickets.js';
import * as mapView from './views/map.js';
import * as chat from './views/chat.js';
import * as recap from './views/recap.js';
import * as profile from './views/profile.js';
import * as guide from './views/guide.js';
import * as flash from './views/flash.js';
import * as wrapped from './views/wrapped.js';
import { refreshPush } from './push.js';
import { openLandmark, closeSheet } from './core.js';
import { APP_VERSION } from './version.js';
import { prefetchAudios } from './audio.js';
import * as wx from './weather.js';

const app = document.getElementById('app');

const ROUTES = {
  '': today.render,
  programme: program.render,
  billets: tickets.render,
  billet: tickets.renderTicket,
  carte: mapView.render,
  discussion: chat.render,
  recap: recap.render,
  profil: profile.render,
  guide: guide.render,
  adresse: guide.renderAddress,
  flash: flash.render,
  wrapped: wrapped.render,
};
const TABS = [
  { r: '', label: 'Jour', ico: 'today' },
  { r: 'programme', label: 'Programme', ico: 'calendar' },
  { r: 'billets', label: 'Billets', ico: 'ticket' },
  { r: 'carte', label: 'Carte', ico: 'map' },
  { r: 'guide', label: 'Guide', ico: 'book' },
  { r: 'discussion', label: 'Famille', ico: 'chat' },
];

let cleanup = null;

// Position à l'écran : chaque page retrouve l'endroit où on l'avait laissée
// (ex. on ouvre un billet depuis le programme, on ferme, on revient au même endroit).
const scrollPos = new Map();
const navStack = [];
let currentHash = null;
history.scrollRestoration = 'manual';

// Revenir à l'écran précédent de l'app, ou à `fallback` si on est arrivé directement ici.
export function goBack(fallback = '#/') {
  if (navStack.length > 1) history.back();
  else location.hash = fallback;
}
window.goBack = goBack;

function shell() {
  app.innerHTML = `
    <main id="view"></main>
    <nav id="tabs">${TABS.map((t) => `<a href="#/${t.r}" data-r="${t.r}">${icon(t.ico)}<span>${t.label}</span>${t.r === 'discussion' ? '<i class="badge-dot" hidden></i>' : ''}</a>`).join('')}</nav>`;
}

async function route() {
  const [name = '', ...params] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const fn = ROUTES[name] || ROUTES[''];
  const view = document.getElementById('view');
  closeSheet();
  try { cleanup?.(); } catch { /* écran déjà détruit */ }
  cleanup = null;
  const full = name === 'billet' || name === 'adresse' || name === 'wrapped';
  view.className = full ? 'full' : '';
  document.getElementById('tabs').hidden = full;
  document.querySelectorAll('#tabs a').forEach((a) => a.classList.toggle('on', a.dataset.r === name || (name === 'recap' && a.dataset.r === '')));
  // pile de navigation + mémoire de défilement
  const hash = location.hash || '#/';
  if (currentHash !== null && currentHash !== hash) scrollPos.set(currentHash, window.scrollY);
  const sameAgain = currentHash === hash;
  currentHash = hash;
  if (navStack.length > 1 && navStack[navStack.length - 2] === hash) navStack.pop();
  else if (navStack[navStack.length - 1] !== hash) navStack.push(hash);
  const target = sameAgain ? window.scrollY : (scrollPos.get(hash) || 0);
  window.scrollTo(0, 0);
  cleanup = (await fn(view, params)) || null;
  if (target) restoreScroll(target);
  updateBadge();
}

// Le contenu peut finir de s'afficher un peu après : on réessaie quelques fois.
function restoreScroll(y) {
  let tries = 0;
  const tick = () => {
    window.scrollTo(0, y);
    if (Math.abs(window.scrollY - y) > 2 && tries++ < 15) setTimeout(tick, 60);
  };
  requestAnimationFrame(tick);
}

// Toucher l'onglet de la page où l'on est déjà : retour en haut
document.addEventListener('click', (ev) => {
  const a = ev.target.closest?.('#tabs a');
  if (a && a.getAttribute('href') === (location.hash || '#/')) window.scrollTo({ top: 0, behavior: 'smooth' });
});

async function updateBadge() {
  const n = await chat.unreadCount();
  const dot = document.querySelector('#tabs .badge-dot');
  if (dot) { dot.hidden = !n || location.hash.startsWith('#/discussion'); dot.textContent = n > 9 ? '9+' : n; }
}

async function start() {
  shell();
  window.addEventListener('hashchange', route);
  await loadRemoteMembers();
  await loadTickets();
  await route();

  // Notifications in-app
  geo.bus.addEventListener('landmark', (e) => {
    const l = e.detail;
    toast(`<button class="toast-lm" data-id="${l.id}">${icon('sparkle')}<span><b>${esc(l.name)}</b>${esc(l.facts[0])}</span></button>`, 9000);
    document.querySelector('.toast-lm')?.addEventListener('click', () => openLandmark(l.id));
  });
  geo.bus.addEventListener('point', () => queueDaySync());
  geo.bus.addEventListener('visited', () => queueDaySync());
  geo.bus.addEventListener('geo-denied', () => toast('Localisation refusée : active-la dans Réglages › Confidentialité › Service de localisation.', 6000));

  sync.bus.addEventListener('message', (e) => {
    updateBadge();
    if (e.detail.author !== S.me.id && !location.hash.startsWith('#/discussion')) {
      toast(`<a href="#/discussion" class="toast-msg">${icon('chat')}<span><b>Nouveau message</b>${e.detail.body ? esc(e.detail.body.slice(0, 80)) : 'Photo'}</span></a>`, 5000);
    }
  });
  sync.bus.addEventListener('members', async () => { await loadRemoteMembers(); });
  sync.bus.addEventListener('tickets', async () => {
    const before = JSON.stringify(S.tickets);
    await loadTickets();
    if (JSON.stringify(S.tickets) !== before && !location.hash.startsWith('#/discussion')) route();
    // on télécharge les images de billets pour les avoir hors-ligne
    for (const byMember of Object.values(S.tickets)) for (const t of Object.values(byMember)) if (t.type === 'image') fetch(t.value).catch(() => {});
  });
  document.addEventListener('chat-read', updateBadge);

  // Synchro au démarrage et au retour dans l'app
  await geo.resumeTrackingIfNeeded();
  const wake = async () => {
    if (S.me) {
      geo.snapshot().then((p) => p && queueDaySync());
      sync.flush();
      await sync.refreshAll(dayKey());
      // Le serveur doit avoir mon profil (photo comprise) : sinon on le renvoie
      const mine = (await sync.cachedMembers()).find((m) => m.id === S.me.id);
      if (sync.connected() && (!mine || (S.me.avatar && mine.avatar !== S.me.avatar))) {
        sync.enqueue('member', { id: S.me.id, name: S.me.name, avatar: S.me.avatar || null }, 'member');
        sync.flush();
      }
      sync.fetchReals().then(() => document.dispatchEvent(new Event('reals')));
      refreshPush();
      await loadRemoteMembers();
      updateBadge();
    }
  };
  sync.subscribe();
  // Notification touchée alors que l'app était déjà ouverte : on va à la bonne page
  navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.go) location.hash = e.data.go; });
  wake();
  wx.refresh();
  setTimeout(prefetchAudios, 5000);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && wake());
  window.addEventListener('online', wake);
}

async function boot() {
  await sync.loadCode();
  if (!(await loadMe())) {
    if (needsInstall()) return renderInstall(app, boot);
    return renderOnboarding(app, () => { location.hash = '#/'; start(); });
  }
  start();
}

// Mise à jour forcée : vide les caches de l'app et recharge depuis le réseau
export async function hardUpdate(target = '') {
  // une seule tentative par version, pour ne jamais tourner en boucle
  if (target && sessionStorage.getItem('hardUpdate') === target) return;
  if (target) sessionStorage.setItem('hardUpdate', target);
  try {
    // on rafraîchit d'abord le cache du téléphone avec les fichiers en ligne
    const sw = await (await fetch(`sw.js?t=${Date.now()}`, { cache: 'no-store' })).text();
    const assets = JSON.parse((sw.match(/const ASSETS = (\[[\s\S]*?\]);/) || [, '[]'])[1]);
    await Promise.all(assets.map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
    const reg = await navigator.serviceWorker?.getRegistration();
    for (const k of await caches.keys()) if (k.startsWith('shell-')) await caches.delete(k);
    await reg?.unregister();
  } catch { /* on recharge quand même */ }
  location.reload();
}

// Compare la version installée à celle en ligne. Renvoie la version en ligne (ou null hors-ligne).
export async function checkForUpdate({ force = false } = {}) {
  if (!navigator.onLine) return null;
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    const { version } = await r.json();
    if (version !== APP_VERSION) {
      toast(`${icon('sparkle')} Mise à jour de l’app en cours…`, 4000);
      const reg = await navigator.serviceWorker?.getRegistration();
      await reg?.update();
      // si le service worker n'a pas pris le relais en 8 s, on force
      setTimeout(() => hardUpdate(force ? '' : version), force ? 0 : 8000);
    }
    return version;
  } catch { return null; }
}

// Service worker : hors-ligne + mises à jour automatiques
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    reg.update();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') { reg.update(); checkForUpdate(); }
    });
  });
  setTimeout(checkForUpdate, 3000);
  let reloading = false;
  const hadController = !!navigator.serviceWorker.controller; // pas de rechargement à la 1re installation
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || !hadController) return;
    reloading = true;
    location.reload();
  });
}

boot();
