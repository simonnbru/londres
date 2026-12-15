import { HOME, mapsLink, STRIKES, STRIKE_DAYS, STRIKES_UPDATED, TRANSPORT_TIPS, ST_PANCRAS, PHRASES_FOR, PHRASES_COMMON, WALKS } from '../guide-data.js';
import { esc, dayKey, toast } from '../util.js';
import { icon } from '../icons.js';
import { S } from '../core.js';

const SECTIONS = [
  { id: 'logement', label: 'Logement', ico: 'home' },
  { id: 'transports', label: 'Transports', ico: 'route' },
  { id: 'anglais', label: 'Anglais', ico: 'translate' },
  { id: 'balades', label: 'Balades', ico: 'walk' },
];
const ALIAS = { 'st-pancras': 'logement' };

// ── Voix anglaise (fonctionne hors-ligne sur iPhone) ──────
let voice = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices();
  voice = vs.find((v) => v.lang === 'en-GB' && /Daniel|Kate|Serena|Arthur|Martha/.test(v.name)) || vs.find((v) => v.lang === 'en-GB') || vs.find((v) => v.lang.startsWith('en')) || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
export function speak(text) {
  if (!('speechSynthesis' in window)) { toast('La lecture à voix haute n’est pas disponible.'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-GB'; u.rate = 0.85;
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}

export function strikeToday(day = dayKey()) { return STRIKE_DAYS[day] || null; }

const phrase = (p) => `
  <div class="phrase">
    <div class="phrase-main">
      <div class="phrase-fr">${esc(p.fr)}</div>
      <div class="phrase-en">${esc(p.en)}</div>
      <div class="phrase-ph">${esc(p.ph)}</div>
      ${p.note ? `<div class="phrase-note">${esc(p.note)}</div>` : ''}
    </div>
    <button class="speak" data-say="${esc(p.en)}" aria-label="Écouter">${icon('speaker')}</button>
  </div>`;

function logement() {
  const sp = `
  <section class="card" id="st-pancras">
    <h3>${icon('route')} ${esc(ST_PANCRAS.title)}</h3>
    <p class="warn">${icon('alert')} ${esc(ST_PANCRAS.warn)}</p>
    <ol class="steps">${ST_PANCRAS.options.map((o) => `<li><b>${esc(o.t)}</b><span>${esc(o.d)}</span></li>`).join('')}</ol>
    <a class="btn ghost small" href="${mapsLink(HOME.query, 'r')}" target="_blank" rel="noopener">${icon('map')} Itinéraire dans Plans</a>
  </section>`;
  return `
  <section class="card home-card">
    <div class="eyebrow">${icon('home')} Notre logement</div>
    <h2>${esc(HOME.name)}</h2>
    <p class="address">${HOME.lines.map(esc).join('<br>')}</p>
    <div class="row-btns">
      <a class="btn primary small" href="${mapsLink(HOME.query, 'w')}" target="_blank" rel="noopener">${icon('walk')} À pied</a>
      <a class="btn primary small" href="${mapsLink(HOME.query, 'r')}" target="_blank" rel="noopener">${icon('route')} Transports</a>
    </div>
    <a class="btn ghost small" href="#/adresse">${icon('info')} Montrer l’adresse (taxi)</a>
    <ul class="stations">${HOME.stations.map((s) => `<li><b>${esc(s.name)}</b><span>${esc(s.detail)}</span></li>`).join('')}</ul>
  </section>
  ${sp}`;
}

function transports() {
  const now = new Date();
  return `
  <section class="card strike">
    <h3>${icon('alert')} Grèves du métro</h3>
    <p>Le syndicat RMT a annoncé deux grèves du métro (toutes les lignes) :</p>
    <ul class="strike-list">${STRIKES.map((s) => `<li class="${now >= new Date(s.from) && now <= new Date(s.to) ? 'now' : ''}">${esc(s.label)}</li>`).join('')}</ul>
    <p class="muted small">En pratique : perturbations dès 10h la veille et retour à la normale vers 18h le lendemain. Des trains circulent quand même sur la plupart des lignes, mais moins. Infos du ${STRIKES_UPDATED} : une grève peut être annulée.</p>
    <a class="btn ghost small" href="https://tfl.gov.uk/tube-dlr-overground/status/" target="_blank" rel="noopener">${icon('info')} État du trafic en direct (TfL)</a>
  </section>
  <section class="tips-grid">${TRANSPORT_TIPS.map((t) => `<div class="tip"><b>${esc(t.t)}</b><span>${esc(t.d)}</span></div>`).join('')}</section>
  <a class="card link-card" href="#/guide/logement">${icon('home')}<span>Trajet St Pancras → appart</span>${icon('chevron')}</a>`;
}

function anglais() {
  const mine = PHRASES_FOR[S.me.id];
  const others = Object.entries(PHRASES_FOR).filter(([id]) => id !== S.me.id);
  return `
  <section class="card translate">
    <h3>${icon('translate')} Traduire une phrase</h3>
    <textarea id="tr-text" rows="2" placeholder="Écris en français… (ex. : où sont les toilettes ?)"></textarea>
    <button class="btn primary small" id="tr-go">${icon('translate')} Traduire en anglais</button>
    <p class="muted small">Ouvre Google Traduction (réseau nécessaire). Hors-ligne : l’app <b>Traduire</b> de l’iPhone, après avoir téléchargé l’anglais (Réglages › Apps › Traduire › Langues téléchargées). Son mode <b>Conversation</b> traduit à voix haute dans les deux sens.</p>
  </section>
  ${mine ? `<section><h3 class="section-title">${esc(mine.title)}</h3><div class="phrases">${mine.items.map(phrase).join('')}</div></section>` : ''}
  ${PHRASES_COMMON.map((g) => `
  <section><h3 class="section-title">${esc(g.title)}</h3>
    ${g.note ? `<p class="muted small pad-x">${esc(g.note)}</p>` : ''}
    <div class="phrases">${g.items.map(phrase).join('')}</div></section>`).join('')}
  ${others.map(([, g]) => `<details class="others"><summary>${esc(g.title)}</summary><div class="phrases">${g.items.map(phrase).join('')}</div></details>`).join('')}`;
}

function balades() {
  return `
  <p class="muted pad-x">Les balades s’affichent sur la carte en pointillés. Touche « Voir » pour les suivre, avec ta position.</p>
  ${WALKS.map((w) => `
  <section class="card walk" style="--c:${w.color}">
    <div class="walk-head"><span class="walk-dot"></span><h3>${esc(w.title)}</h3></div>
    <div class="walk-meta">${icon('walk')} ${String(w.km).replace('.', ',')} km · ${esc(w.duration)}</div>
    <p>${esc(w.desc)}</p>
    <p class="muted small">${esc(w.when)}</p>
    <div class="walk-stops">${w.pts.filter((p) => p[2]).map((p) => `<span>${esc(p[2])}</span>`).join('')}</div>
    <div class="row-btns">
      <a class="btn primary small" href="#/carte/${dayKey()}/${w.id}">${icon('map')} Voir sur la carte</a>
      <a class="btn ghost small" href="https://maps.apple.com/?daddr=${w.pts[0][0]},${w.pts[0][1]}&dirflg=w" target="_blank" rel="noopener">${icon('route')} Aller au départ</a>
    </div>
  </section>`).join('')}`;
}

export async function render(root, [section]) {
  const cur = ALIAS[section] || section || 'logement';
  const body = { logement, transports, anglais, balades }[cur] || logement;
  root.innerHTML = `
  <header class="top"><div><div class="eyebrow">Infos pratiques</div><h1>Guide</h1></div></header>
  <nav class="seg">${SECTIONS.map((s) => `<a class="${s.id === cur ? 'on' : ''}" href="#/guide/${s.id}">${icon(s.ico)}<span>${s.label}</span></a>`).join('')}</nav>
  ${body()}`;
  root.querySelectorAll('[data-say]').forEach((b) => (b.onclick = () => speak(b.dataset.say)));
  root.querySelector('#tr-go')?.addEventListener('click', () => {
    const t = root.querySelector('#tr-text').value.trim();
    if (!t) return;
    window.open(`https://translate.google.com/?sl=fr&tl=en&text=${encodeURIComponent(t)}&op=translate`, '_blank');
  });
  if (section === 'st-pancras') requestAnimationFrame(() => root.querySelector('#st-pancras')?.scrollIntoView({ behavior: 'smooth' }));
}

// Adresse en grand, à montrer au chauffeur
export async function renderAddress(root) {
  root.innerHTML = `
  <section class="address-full">
    <button class="icon-btn" onclick="goBack('#/guide/logement')" aria-label="Fermer">${icon('close')}</button>
    <div>
      <p class="addr-say">Could you take me to this address, please?</p>
      <p class="addr-big">${HOME.lines.map(esc).join('<br>')}</p>
      <p class="addr-near">Near Lambeth North station / Waterloo</p>
    </div>
  </section>`;
}
