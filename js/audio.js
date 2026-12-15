// Lecteur d'audioguide (dans une feuille en bas de l'écran). Le mp3 est gardé pour le hors-ligne.
import { AUDIOS } from './audio-data.js';
import { openSheet } from './core.js';
import { icon } from './icons.js';
import { esc } from './util.js';

const urls = {};
async function blobUrl(a) {
  if (urls[a.file]) return urls[a.file];
  const r = await fetch(a.file);
  if (!r.ok) throw new Error('audio');
  urls[a.file] = URL.createObjectURL(await r.blob()); // lecture locale : pas de souci de flux sur iPhone
  return urls[a.file];
}

// Télécharge à l'avance (appelé au démarrage) pour pouvoir écouter sans réseau.
export function prefetchAudios() {
  for (const a of Object.values(AUDIOS)) fetch(a.file).catch(() => {});
}

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function openAudio(id) {
  const a = AUDIOS[id];
  if (!a) return;
  let audio = null;
  openSheet(`
    <div class="player">
      <div class="eyebrow">${icon('headphones')} Audioguide en français</div>
      <h2>${esc(a.title)}</h2>
      <div class="player-row">
        <button class="play-btn" id="pl-toggle" aria-label="Lecture">${icon('play')}</button>
        <div class="player-bar">
          <input type="range" id="pl-seek" min="0" max="100" value="0" step="0.1" aria-label="Position">
          <div class="player-times"><span id="pl-cur">0:00</span><span id="pl-dur">${esc(a.duration || '')}</span></div>
        </div>
      </div>
      <div class="chapters">${a.chapters.map((c) => `<button data-t="${c.t}"><span>${mmss(c.t)}</span>${esc(c.label)}</button>`).join('')}</div>
      <p class="muted small">Gardez l’écran allumé : à l’écran verrouillé, l’iPhone peut couper le son.</p>
      <details class="player-text"><summary>Lire le texte</summary>${a.text.split('\n\n').map((p) => `<p>${esc(p)}</p>`).join('')}</details>
    </div>`, { onClose: () => { audio?.pause(); } });

  const sheet = document.querySelector('.sheet');
  const btn = sheet.querySelector('#pl-toggle');
  const seek = sheet.querySelector('#pl-seek');
  const cur = sheet.querySelector('#pl-cur');
  const dur = sheet.querySelector('#pl-dur');
  const setIcon = () => (btn.innerHTML = icon(audio && !audio.paused ? 'pause' : 'play'));

  let loading = null;
  function ensure() {
    if (audio) return Promise.resolve(audio);
    return (loading ||= load());
  }
  async function load() {
    btn.classList.add('loading');
    try {
      audio = new Audio(await blobUrl(a));
    } catch {
      btn.classList.remove('loading');
      cur.textContent = 'Pas de réseau : réessaie plus tard.';
      return null;
    }
    btn.classList.remove('loading');
    audio.addEventListener('loadedmetadata', () => (dur.textContent = mmss(audio.duration)));
    audio.addEventListener('timeupdate', () => {
      cur.textContent = mmss(audio.currentTime);
      if (audio.duration) seek.value = (audio.currentTime / audio.duration) * 100;
    });
    audio.addEventListener('play', setIcon);
    audio.addEventListener('pause', setIcon);
    audio.addEventListener('ended', setIcon);
    return audio;
  }
  // Chargé dès l'ouverture : au moment de l'appui, play() part tout de suite (exigé par l'iPhone).
  const ready = ensure();
  btn.onclick = async () => {
    if (audio) { if (audio.paused) audio.play(); else audio.pause(); return; }
    const au = await ready;
    au?.play().catch(() => {});
  };
  seek.oninput = async () => {
    const au = await ensure();
    if (au?.duration) au.currentTime = (seek.value / 100) * au.duration;
  };
  sheet.querySelectorAll('.chapters button').forEach((b) => (b.onclick = async () => {
    const au = await ensure();
    if (!au) return;
    au.currentTime = +b.dataset.t;
    au.play();
  }));
}
