import { esc, squareAvatar, toast, dayKey } from '../util.js';
import { icon } from '../icons.js';
import { S, avatar, saveMe } from '../core.js';
import * as sync from '../sync.js';
import { kv } from '../db.js';
import { APP_VERSION } from '../version.js';
import { pushState, enablePush } from '../push.js';

export async function render(root) {
  const keepAwake = !!(await kv.get('keepAwake'));
  const pending = (await sync.pending()).length;

  root.innerHTML = `
  <header class="top"><div><div class="eyebrow">Réglages</div><h1>Mon profil</h1></div></header>
  <section class="profile-head">
    <button class="avatar-pick" id="pick">${avatar(S.me.id, 112, 'big')}<span class="avatar-pick-badge">${icon('camera')}</span></button>
    <input type="file" id="file" accept="image/*" hidden>
    <h2>${esc(S.me.name)}</h2>
    <p class="muted small">${esc(S.me.arrivalLabel || '')}</p>
  </section>

  <section class="card list">
    <label class="row-item">
      <span>${icon('sun')} <span>Garder l’écran allumé pendant le suivi GPS<small>Tracé plus précis, mais consomme plus de batterie</small></span></span>
      <input type="checkbox" class="switch" id="awake" ${keepAwake ? 'checked' : ''}>
    </label>
    <div class="row-item">
      <span>${icon('bell')} <span>Notifications Flash<small>${({ granted: 'Activées sur ce téléphone', denied: 'Refusées : à autoriser dans Réglages › Notifications › Londres', install: 'Installe d’abord l’app sur l’écran d’accueil', unsupported: 'Pas disponibles sur ce téléphone' })[pushState()] || 'Une photo surprise par jour, à une heure différente pour chacun'}</small></span></span>
      ${pushState() === 'default' ? '<button class="btn primary small" id="push-on">Activer</button>' : pushState() === 'granted' ? '<button class="btn ghost small" id="push-test">Tester</button>' : ''}
    </div>
    <div class="row-item">
      <span>${icon('map')} <span>Carte hors-ligne<small>Les quartiers déjà affichés sur la carte restent visibles sans réseau</small></span></span>
    </div>
    <button class="row-item" id="sync">
      <span>${icon(sync.syncEnabled() ? 'cloud' : 'offline')} <span>Synchronisation<small>${sync.syncEnabled() ? (pending ? `${pending} envoi${pending > 1 ? 's' : ''} en attente de réseau` : 'Tout est à jour') : 'Serveur non configuré : mode local uniquement'}</small></span></span>
      ${icon('chevron')}
    </button>
  </section>

  <section class="card soft">
    <h3>${icon('info')} Bon à savoir</h3>
    <ul class="tips-list">
      <li>Le tracé GPS s’enregistre quand l’app est ouverte. Si tu la fermes, ta position est notée à chaque réouverture.</li>
      <li>Les pas sont estimés à partir de la distance à pied (les trajets en métro ou bus ne comptent pas). Tu peux mettre le chiffre exact de l’app Santé depuis la carte.</li>
      <li>Les monuments sont détectés quand tu passes à moins d’une centaine de mètres.</li>
    </ul>
  </section>

  <button class="btn ghost" id="update">${icon('sparkle')} Vérifier les mises à jour</button>
  <button class="link-btn danger" id="switch">Changer de personne sur ce téléphone</button>
  <p class="muted small center">Version ${APP_VERSION}</p>`;

  const file = root.querySelector('#file');
  root.querySelector('#pick').onclick = () => file.click();
  file.onchange = async () => {
    if (!file.files[0]) return;
    const data = await squareAvatar(file.files[0]);
    await saveMe(S.me.id, data);
    toast(`${icon('check')} Photo de profil mise à jour`);
    render(root);
  };
  root.querySelector('#push-on')?.addEventListener('click', async () => {
    try { await enablePush(); } catch { toast('Le serveur n’a pas répondu, réessaie plus tard.'); }
    render(root);
  });
  root.querySelector('#push-test')?.addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      await enablePush();
      const n = await sync.testPush(S.me.id);
      toast(n ? `${icon('check')} Notification envoyée : elle arrive dans quelques secondes.` : 'Le serveur ne connaît pas encore ce téléphone. Réessaie dans un instant.', 5000);
    } catch { toast('Le serveur de notifications ne répond pas encore.', 5000); }
    e.target.disabled = false;
  });
  root.querySelector('#awake').onchange = (e) => kv.set('keepAwake', e.target.checked);
  root.querySelector('#sync').onclick = async () => {
    if (!sync.syncEnabled()) return;
    await sync.flush();
    await sync.refreshAll(dayKey());
    toast('Synchronisation terminée');
    render(root);
  };
  root.querySelector('#update').onclick = async () => {
    const { checkForUpdate } = await import('../app.js');
    const v = await checkForUpdate({ force: true });
    if (v === null) toast('Pas de réseau : réessaie avec la 4G ou le wifi.');
    else if (v === APP_VERSION) toast(`${icon('check')} L’app est à jour (version ${APP_VERSION})`);
  };
  root.querySelector('#switch').onclick = async () => {
    if (!confirm('Changer de personne ? Ton parcours et tes photos restent sur ce téléphone.')) return;
    await kv.del('me');
    location.hash = '';
    location.reload();
  };
}
