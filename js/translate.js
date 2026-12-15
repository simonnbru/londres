// Traducteur de l'app : DeepL (via notre serveur) si la clé est installée,
// sinon le service gratuit MyMemory, appelé directement depuis le téléphone.
import { kv } from './db.js';
import { serverTranslate } from './sync.js';

const HIST = 'tr-history';

// MyMemory accepte ~500 octets par requête : on découpe par phrases.
function chunks(text, max = 450) {
  const parts = text.match(/[^.!?\n]+[.!?\n]*\s*/g) || [text];
  const out = []; let cur = '';
  for (const p of parts) {
    if (new Blob([cur + p]).size > max && cur) { out.push(cur); cur = ''; }
    cur += p;
  }
  if (cur) out.push(cur);
  return out;
}

async function myMemory(text, to) {
  const pair = to === 'fr' ? 'en|fr' : 'fr|en-GB';
  const res = [];
  for (const c of chunks(text)) {
    const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(c.trim())}&langpair=${pair}`);
    const d = await r.json();
    if (d.quotaFinished || d.responseStatus !== 200) throw new Error('quota');
    res.push(d.responseData.translatedText);
  }
  // le service renvoie parfois des entités HTML (&#39;)
  const t = document.createElement('textarea');
  t.innerHTML = res.join(' ');
  return t.value;
}

// to : 'en' (français → anglais) ou 'fr' (anglais → français)
export async function translate(text, to) {
  if (!navigator.onLine) throw new Error('offline');
  const s = await serverTranslate(text, to);
  const out = s ? { text: s.text, engine: 'deepl' } : { text: await myMemory(text, to), engine: 'mymemory' };
  await remember({ src: text, out: out.text, to, at: Date.now() });
  return out;
}

export const history = async () => (await kv.get(HIST)) || [];
async function remember(item) {
  const h = (await history()).filter((x) => !(x.src === item.src && x.to === item.to));
  await kv.set(HIST, [item, ...h].slice(0, 20));
}
export async function forget(at) {
  await kv.set(HIST, (await history()).filter((x) => x.at !== at));
}
