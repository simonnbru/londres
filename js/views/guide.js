import { HOME, mapsLink, STRIKES, STRIKE_DAYS, STRIKES_UPDATED, TRANSPORT_TIPS, ST_PANCRAS, PHRASES_FOR, PHRASES_COMMON, WALKS } from '../guide-data.js';
import { esc, dayKey, toast } from '../util.js';
import { icon } from '../icons.js';
import { S } from '../core.js';
import { translate, history, forget } from '../translate.js';

const SECTIONS = [
  { id: 'logement', label: 'Logement', ico: 'home' },
  { id: 'transports', label: 'Transports', ico: 'route' },
  { id: 'anglais', label: 'Anglais', ico: 'translate' },
  { id: 'balades', label: 'Balades', ico: 'walk' },
];
const ALIAS = { 'st-pancras': 'logement', traduire: 'anglais' };

// ── Voix anglaise / française (fonctionnent hors-ligne sur iPhone) ──────
const voices = {};
function pickVoices() {
  const vs = speechSynthesis.getVoices();
  voices['en-GB'] = vs.find((v) => v.lang === 'en-GB' && /Daniel|Kate|Serena|Arthur|Martha/.test(v.name)) || vs.find((v) => v.lang === 'en-GB') || vs.find((v) => v.lang.startsWith('en')) || null;
  voices['fr-FR'] = vs.find((v) => v.lang === 'fr-FR' && /Thomas|Amélie|Audrey|Marie/.test(v.name)) || vs.find((v) => v.lang === 'fr-FR') || vs.find((v) => v.lang.startsWith('fr')) || null;
}
if ('speechSynthesis' in window) { pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; }
export function speak(text, lang = 'en-GB') {
  if (!('speechSynthesis' in window)) { toast('La lecture à voix haute n’est pas disponible.'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang; u.rate = lang === 'en-GB' ? 0.85 : 0.95;
  if (voices[lang]) u.voice = voices[lang];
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
  ${translator()}
  ${mine ? `<section><h3 class="section-title">${esc(mine.title)}</h3><div class="phrases">${mine.items.map(phrase).join('')}</div></section>` : ''}
  ${PHRASES_COMMON.map((g) => `
  <section><h3 class="section-title">${esc(g.title)}</h3>
    ${g.note ? `<p class="muted small pad-x">${esc(g.note)}</p>` : ''}
    <div class="phrases">${g.items.map(phrase).join('')}</div></section>`).join('')}
  ${others.map(([, g]) => `<details class="others"><summary>${esc(g.title)}</summary><div class="phrases">${g.items.map(phrase).join('')}</div></details>`).join('')}`;
}

// ── Traducteur intégré ─────────────────────────────────────
let trTo = localStorage.getItem('tr-to') || 'en'; // 'en' : français → anglais ; 'fr' : anglais → français
let trDraft = '';
let trLast = null;
const LANG = { en: 'en-GB', fr: 'fr-FR' };

function translator() {
  const fr = trTo === 'en';
  return `
  <section class="card translate" id="traduire">
    <div class="tr-head">
      <h3>${icon('translate')} Traducteur</h3>
      <button class="tr-dir" id="tr-dir" aria-label="Inverser le sens">
        <span>${fr ? 'Français' : 'Anglais'}</span>${icon('swap')}<span>${fr ? 'Anglais' : 'Français'}</span>
      </button>
    </div>
    <textarea id="tr-text" rows="3" lang="${fr ? 'fr' : 'en'}" placeholder="${fr ? 'Écris en français… (ex. : on voudrait une table pour quatre)' : 'Write or paste English… (e.g. a menu, a sign)'}">${esc(trDraft)}</textarea>
    <div class="row-btns">
      <button class="btn primary small" id="tr-go">${icon('translate')} Traduire</button>
      <button class="btn ghost small" id="tr-clear"${trDraft ? '' : ' hidden'}>${icon('close')} Effacer</button>
    </div>
    <div id="tr-out" class="tr-out"${trLast ? '' : ' hidden'}>${trLast ? trResult(trLast) : ''}</div>
    <details class="tr-tips"><summary>Astuces</summary>
      <p>Pour dicter au lieu d’écrire : touche le micro du clavier.</p>
      <p>Pour un menu ou un panneau en anglais : ouvre l’appareil photo, touche l’icône du texte (en bas à droite), sélectionne, Copier, puis colle ici en mode Anglais → Français.</p>
      <p>Sans réseau : les traductions récentes restent ici. Sinon, l’app <b>Traduire</b> de l’iPhone marche hors-ligne si tu as téléchargé l’anglais (Réglages › Apps › Traduire › Langues téléchargées).</p>
    </details>
  </section>
  <section id="tr-hist"></section>`;
}

function trResult(r) {
  return `
    <div class="tr-res" lang="${r.to}">${esc(r.out)}</div>
    <div class="tr-actions">
      <button class="btn ghost small" data-tr="say">${icon('speaker')} Écouter</button>
      <button class="btn ghost small" data-tr="show">${icon('expand')} Montrer</button>
      <button class="btn ghost small" data-tr="copy">${icon('copy')} Copier</button>
    </div>
    ${r.engine ? `<div class="tr-engine">Traduit par ${r.engine === 'deepl' ? 'DeepL' : 'MyMemory'}</div>` : ''}`;
}

// Texte en très grand, pour le montrer à quelqu'un (serveur, chauffeur, vendeur…)
function showBig(r) {
  const el = document.createElement('div');
  el.className = 'tr-show';
  el.innerHTML = `
    <button class="icon-btn" aria-label="Fermer">${icon('close')}</button>
    <p class="tr-show-text" lang="${r.to}">${esc(r.out)}</p>
    <p class="tr-show-src">${esc(r.src)}</p>
    <button class="btn ghost small tr-show-say">${icon('speaker')} Écouter</button>`;
  document.body.appendChild(el);
  el.querySelector('.tr-show-say').onclick = (e) => { e.stopPropagation(); speak(r.out, LANG[r.to]); };
  el.onclick = () => el.remove();
}

async function renderHistory(root) {
  const box = root.querySelector('#tr-hist');
  if (!box) return;
  const h = await history();
  box.innerHTML = h.length ? `
    <h3 class="section-title">Traductions récentes</h3>
    <div class="phrases">${h.map((x) => `
      <div class="phrase tr-item" data-at="${x.at}">
        <div class="phrase-main">
          <div class="phrase-fr">${esc(x.src)}</div>
          <div class="phrase-en" lang="${x.to}">${esc(x.out)}</div>
        </div>
        <button class="speak" data-hsay="${x.at}" aria-label="Écouter">${icon('speaker')}</button>
        <button class="tr-del" data-hdel="${x.at}" aria-label="Supprimer">${icon('close')}</button>
      </div>`).join('')}</div>` : '';
  const find = (at) => h.find((x) => String(x.at) === String(at));
  box.querySelectorAll('[data-hsay]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const x = find(b.dataset.hsay); speak(x.out, LANG[x.to]); }));
  box.querySelectorAll('[data-hdel]').forEach((b) => (b.onclick = async (e) => { e.stopPropagation(); await forget(Number(b.dataset.hdel)); renderHistory(root); }));
  box.querySelectorAll('.tr-item').forEach((it) => (it.onclick = () => showBig(find(it.dataset.at))));
}

function bindTranslator(root) {
  const ta = root.querySelector('#tr-text');
  if (!ta) return;
  const out = root.querySelector('#tr-out');
  const clear = root.querySelector('#tr-clear');
  const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 260) + 'px'; };
  grow();
  ta.oninput = () => { trDraft = ta.value; clear.hidden = !ta.value; grow(); };
  clear.onclick = () => { trDraft = ''; trLast = null; ta.value = ''; clear.hidden = true; out.hidden = true; grow(); ta.focus(); };
  root.querySelector('#tr-dir').onclick = () => {
    trTo = trTo === 'en' ? 'fr' : 'en';
    localStorage.setItem('tr-to', trTo);
    // on inverse : la traduction devient le texte de départ
    if (trLast) { trDraft = trLast.out; trLast = null; }
    const y = window.scrollY;
    render(root, ['anglais']).then(() => window.scrollTo(0, y));
  };
  const bindOut = () => out.querySelectorAll('[data-tr]').forEach((b) => (b.onclick = async () => {
    const r = trLast;
    if (b.dataset.tr === 'say') speak(r.out, LANG[r.to]);
    if (b.dataset.tr === 'show') showBig(r);
    if (b.dataset.tr === 'copy') {
      try { await navigator.clipboard.writeText(r.out); toast('Copié'); } catch { toast('Impossible de copier'); }
    }
  }));
  bindOut();
  const go = root.querySelector('#tr-go');
  go.onclick = async () => {
    const text = ta.value.trim();
    if (!text) { ta.focus(); return; }
    ta.blur();
    go.disabled = true; go.classList.add('busy');
    out.hidden = false;
    out.innerHTML = '<div class="tr-res muted">Traduction…</div>';
    try {
      const r = await translate(text, trTo);
      trLast = { src: text, out: r.text, to: trTo, engine: r.engine };
      out.innerHTML = trResult(trLast);
      bindOut();
      renderHistory(root);
    } catch (e) {
      trLast = null;
      out.innerHTML = `<div class="tr-err">${icon('alert')} ${e.message === 'offline'
        ? 'Pas de réseau. Tes traductions récentes sont ci-dessous ; sinon, l’app Traduire de l’iPhone marche hors-ligne.'
        : e.message === 'quota' ? 'Le traducteur gratuit a atteint sa limite du jour. Réessaie plus tard ou utilise l’app Traduire de l’iPhone.'
        : 'La traduction n’a pas marché. Vérifie le réseau et réessaie.'}</div>`;
    } finally { go.disabled = false; go.classList.remove('busy'); }
  };
  renderHistory(root);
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
  bindTranslator(root);
  const anchor = { 'st-pancras': '#st-pancras', traduire: '#traduire' }[section];
  if (anchor) requestAnimationFrame(() => root.querySelector(anchor)?.scrollIntoView({ behavior: 'smooth' }));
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
