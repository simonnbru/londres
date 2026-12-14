import { MEMBERS, TRIP, memberById } from '../config.js';
import { esc, squareAvatar, initials } from '../util.js';
import { icon } from '../icons.js';
import { saveMe } from '../core.js';
import * as sync from '../sync.js';

const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

export function needsInstall() {
  return isIOS() && !isStandalone() && !sessionStorage.getItem('skipInstall');
}

export function renderInstall(root, done) {
  root.innerHTML = `
  <section class="onboard">
    <div class="onboard-hero">
      <img class="crest" src="icons/icon-192.png" alt="">
      <h1>${esc(TRIP.title)}</h1>
      <p class="lead">17 › 21 décembre 2026</p>
    </div>
    <div class="card install">
      <h2>Installe l’app sur ton iPhone</h2>
      <p>Elle fonctionnera comme une vraie application, même sans réseau.</p>
      <ol class="install-steps">
        <li><span class="num">1</span><span>Touche le bouton <b>Partager</b> ${icon('share', 'inline')} en bas de Safari</span></li>
        <li><span class="num">2</span><span>Fais défiler et choisis <b>« Sur l’écran d’accueil »</b></span></li>
        <li><span class="num">3</span><span>Touche <b>Ajouter</b>, puis ouvre l’app depuis l’icône <b>Londres</b></span></li>
      </ol>
    </div>
    <button class="link-btn" id="skip">Continuer dans Safari quand même</button>
  </section>`;
  root.querySelector('#skip').onclick = () => { sessionStorage.setItem('skipInstall', '1'); done(); };
}

const codeFromLink = () => (location.hash.match(/code=([\w-]+)/) || location.search.match(/code=([\w-]+)/) || [])[1] || '';

export function renderOnboarding(root, done) {
  if (sync.syncEnabled() && !sync.hasCode()) return renderCode(root, () => renderOnboarding(root, done));
  root.innerHTML = `
  <section class="onboard">
    <div class="onboard-hero">
      <img class="crest" src="icons/icon-192.png" alt="">
      <h1>${esc(TRIP.title)}</h1>
      <p class="lead">17 › 21 décembre 2026 · en famille</p>
    </div>
    <h2 class="center">Qui es-tu ?</h2>
    <div class="who-grid">
      ${MEMBERS.map((m) => `
        <button class="who" data-id="${m.id}" style="--c:${m.color}">
          <span class="avatar" style="--c:${m.color};width:64px;height:64px;font-size:24px">${esc(initials(m.name))}</span>
          <span class="who-name">${esc(m.name)}</span>
        </button>`).join('')}
    </div>
  </section>`;
  root.querySelectorAll('.who').forEach((b) => (b.onclick = () => stepPhoto(root, b.dataset.id, done)));
}

function stepPhoto(root, id, done) {
  const m = memberById(id);
  let avatarData = null;
  root.innerHTML = `
  <section class="onboard">
    <button class="icon-btn back" id="back" aria-label="Retour">${icon('back')}</button>
    <div class="onboard-hero">
      <h1>Bonjour ${esc(m.name)}&nbsp;!</h1>
      <p class="lead">Ajoute une photo de profil pour que la famille te reconnaisse dans la discussion.</p>
    </div>
    <button class="avatar-pick" id="pick" style="--c:${m.color}">
      <span class="avatar big" id="preview" style="--c:${m.color};width:132px;height:132px;font-size:46px">${esc(initials(m.name))}</span>
      <span class="avatar-pick-badge">${icon('camera')}</span>
    </button>
    <input type="file" accept="image/*" id="file" hidden>
    <div class="stack">
      <button class="btn primary" id="go">C’est parti</button>
      <button class="link-btn" id="later">Pas de photo pour l’instant</button>
    </div>
  </section>`;
  const file = root.querySelector('#file');
  root.querySelector('#pick').onclick = () => file.click();
  file.onchange = async () => {
    if (!file.files[0]) return;
    avatarData = await squareAvatar(file.files[0]);
    root.querySelector('#preview').innerHTML = `<img src="${avatarData}" alt="">`;
    root.querySelector('#later').hidden = true;
  };
  root.querySelector('#back').onclick = () => renderOnboarding(root, done);
  const finish = async () => { await saveMe(id, avatarData); done(); };
  root.querySelector('#go').onclick = finish;
  root.querySelector('#later').onclick = finish;
}

function renderCode(root, next) {
  root.innerHTML = `
  <section class="onboard">
    <div class="onboard-hero">
      <img class="crest" src="icons/icon-192.png" alt="">
      <h1>${esc(TRIP.title)}</h1>
      <p class="lead">Entre le code famille reçu avec le lien de l’app.</p>
    </div>
    <form class="card" id="form">
      <label class="field-label" for="code">Code famille</label>
      <input class="field" id="code" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="ex. corbeau-123-tea" value="${esc(codeFromLink())}">
      <p class="muted small" id="msg"></p>
      <button class="btn primary">Valider</button>
    </form>
  </section>`;
  root.querySelector('#form').onsubmit = async (e) => {
    e.preventDefault();
    const v = root.querySelector('#code').value.trim().toLowerCase();
    const msg = root.querySelector('#msg');
    if (!v) return;
    msg.textContent = 'Vérification…';
    const ok = await sync.checkCode(v);
    if (ok === false) { msg.textContent = 'Ce code ne fonctionne pas. Vérifie l’orthographe (tirets compris).'; return; }
    await sync.saveCode(v);
    if (ok === null) msg.textContent = 'Pas de réseau : le code sera vérifié plus tard.';
    next();
  };
}
