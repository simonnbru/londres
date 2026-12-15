// Synchronisation avec le serveur (Supabase) : discussion, photos partagées,
// photos de profil et tracés. Tout passe par une « boîte d'envoi » locale :
// sans réseau, rien n'est perdu, l'envoi se fait au retour de la 4G/du wifi.
import { SUPABASE } from './config.js';
import { kv, store } from './db.js';
import { uuid } from './util.js';

export const bus = new EventTarget();
const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));

let client = null;
let code = null; // code famille (saisi une fois à l'installation)
const T = (name) => 'londres_' + name;
const BUCKET = 'londres-photos';
export const syncEnabled = () => !!(SUPABASE.url && SUPABASE.anonKey && window.supabase);
export const connected = () => syncEnabled() && !!code;
const makeClient = (c) => window.supabase.createClient(SUPABASE.url, SUPABASE.anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { headers: { 'x-famille': c || '' } },
  realtime: { params: { eventsPerSecond: 5 } },
});
function sb() {
  if (!client && syncEnabled() && code) client = makeClient(code);
  return client;
}
export async function loadCode() { code = (await kv.get('code')) || null; return code; }
export const hasCode = () => !!code;
// Vérifie le code auprès du serveur. Renvoie true/false, ou null si pas de réseau.
export async function checkCode(c) {
  try {
    const { data, error } = await makeClient(c.trim().toLowerCase()).rpc('londres_ok');
    if (error) throw error;
    return data === true;
  } catch { return null; }
}
export async function saveCode(c) { code = c.trim().toLowerCase(); await kv.set('code', code); client = null; }
const ping = (event, payload) => { try { channel?.send({ type: 'broadcast', event, payload }); } catch { /* hors-ligne */ } };

// ── Boîte d'envoi ─────────────────────────────────────────
export async function enqueue(type, payload, id = uuid()) {
  // un `id` fixe remplace l'envoi en attente du même type (ex. résumé de journée)
  const item = { id, type, payload, created: Date.now() };
  await store.put('outbox', item);
  emit('outbox');
  flush();
  return item;
}
export const pending = () => store.all('outbox');

let flushing = false;
export async function flush() {
  if (!sb() || flushing || !navigator.onLine) return;
  flushing = true;
  try {
    const items = (await store.all('outbox')).sort((a, b) => a.created - b.created);
    for (const it of items) {
      try {
        await handlers[it.type](it.payload);
        await store.del('outbox', it.id);
        emit('outbox');
      } catch (e) {
        console.warn('envoi reporté', it.type, e);
        break; // on garde l'ordre ; nouvel essai plus tard
      }
    }
  } finally { flushing = false; }
}
window.addEventListener('online', flush);
setInterval(flush, 30000);

async function uploadLocalPhoto(photoId) {
  const p = await store.get('photos', photoId);
  if (!p) return null;
  if (p.url) return p.url;
  const path = `${p.day}/${p.author}-${p.id}.jpg`;
  const { error } = await sb().storage.from(BUCKET).upload(path, p.blob, { contentType: 'image/jpeg', upsert: false });
  if (error && !/exists|Duplicate/i.test(error.message || '')) throw error;
  const url = sb().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  p.url = url;
  await store.put('photos', p);
  return url;
}

const handlers = {
  async member(m) {
    const { error } = await sb().from(T('members')).upsert({ id: m.id, name: m.name, avatar: m.avatar || null, updated_at: new Date().toISOString() });
    if (error) throw error;
    ping('members', { id: m.id });
  },
  async message(m) {
    let photo_url = m.photo_url || null;
    if (m.localPhotoId) photo_url = await uploadLocalPhoto(m.localPhotoId);
    const row = { id: m.id, author: m.author, body: m.body || null, photo_url, created_at: new Date(m.t).toISOString() };
    const { error } = await sb().from(T('messages')).upsert(row);
    if (error) throw error;
    const list = await cachedMessages();
    if (!list.some((x) => x.id === row.id)) { list.push(row); await kv.set('messages', list); }
    ping('message', { id: row.id });
  },
  async photo(ph) {
    const url = await uploadLocalPhoto(ph.id);
    const p = await store.get('photos', ph.id);
    const { error } = await sb().from(T('photos')).upsert({
      id: ph.id, author: p.author, day: p.day, url, lat: p.lat ?? null, lng: p.lng ?? null,
      taken_at: new Date(p.t).toISOString(), caption: p.caption || null,
    });
    if (error) throw error;
    ping('photo', { id: ph.id, day: p.day });
  },
  async photoDelete(ph) {
    const { error } = await sb().from(T('photos')).delete().eq('id', ph.id);
    if (error) throw error;
    ping('photo', { id: ph.id });
  },
  async flash(f) {
    const photo_url = f.localPhotoId ? await uploadLocalPhoto(f.localPhotoId) : null;
    const { error } = await sb().from(T('reals')).update({ answered_at: new Date(f.t).toISOString(), photo_url }).eq('id', f.id);
    if (error) throw error;
    ping('flash', { id: f.id });
  },
  async day(d) {
    const { error } = await sb().from(T('days')).upsert({ ...d, updated_at: new Date().toISOString() });
    if (error) throw error;
    ping('day', { author: d.author, day: d.day });
  },
};

// ── Lecture ───────────────────────────────────────────────
export async function fetchMembers() {
  if (!sb()) return (await kv.get('members')) || [];
  try {
    const { data, error } = await sb().from(T('members')).select('*');
    if (error) throw error;
    await kv.set('members', data);
    return data;
  } catch { return (await kv.get('members')) || []; }
}
export const cachedMembers = async () => (await kv.get('members')) || [];

export async function fetchMessages() {
  if (!sb()) return (await kv.get('messages')) || [];
  try {
    const { data, error } = await sb().from(T('messages')).select('*').order('created_at', { ascending: true }).limit(1000);
    if (error) throw error;
    await kv.set('messages', data);
    return data;
  } catch { return (await kv.get('messages')) || []; }
}
export const cachedMessages = async () => (await kv.get('messages')) || [];

export async function fetchPhotos(day) {
  const key = 'family-photos:' + day;
  if (!sb()) return [];
  try {
    const { data, error } = await sb().from(T('photos')).select('*').eq('day', day).order('taken_at');
    if (error) throw error;
    await kv.set(key, data);
    return data;
  } catch { return (await kv.get(key)) || []; }
}
export const cachedPhotos = async (day) => (await kv.get('family-photos:' + day)) || [];

export async function fetchDays(day) {
  const key = 'family-days:' + day;
  if (!sb()) return [];
  try {
    const { data, error } = await sb().from(T('days')).select('*').eq('day', day);
    if (error) throw error;
    await kv.set(key, data);
    return data;
  } catch { return (await kv.get(key)) || []; }
}
export const cachedDays = async (day) => (await kv.get('family-days:' + day)) || [];

// ── Temps réel ────────────────────────────────────────────
// Simple « sonnette » : on prévient les autres qu'il y a du nouveau,
// et chacun relit les données (protégées par le code famille).
let channel = null;
export function subscribe() {
  if (!sb() || channel) return;
  channel = sb().channel('londres-' + hashCode(code), { config: { broadcast: { self: false } } })
    .on('broadcast', { event: 'message' }, async ({ payload }) => {
      const list = await fetchMessages();
      const m = list.find((x) => x.id === payload?.id);
      if (m) emit('message', m);
    })
    .on('broadcast', { event: 'photo' }, ({ payload }) => emit('photo', payload))
    .on('broadcast', { event: 'members' }, async () => { await fetchMembers(); emit('members'); })
    .on('broadcast', { event: 'day' }, ({ payload }) => emit('day', payload))
    .on('broadcast', { event: 'flash' }, async () => { await fetchReals(); emit('flash'); })
    .subscribe((status) => emit('status', status));
}
const hashCode = (s) => [...(s || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);

// Billets stockés sur le serveur (pas dans le code public)
export async function fetchTickets() {
  if (!sb()) return (await kv.get('tickets')) || [];
  try {
    const { data, error } = await sb().from('londres_tickets').select('*');
    if (error) throw error;
    await kv.set('tickets', data);
    emit('tickets');
    return data;
  } catch { return (await kv.get('tickets')) || []; }
}
export const cachedTickets = async () => (await kv.get('tickets')) || [];

// Rafraîchit tout au retour du réseau / à l'ouverture
export async function refreshAll(day) {
  if (!sb()) return;
  await Promise.all([fetchMembers(), fetchMessages(), fetchPhotos(day), fetchDays(day), fetchTickets()]);
  emit('refreshed');
}

// ── Flash (photo surprise) ────────────────────────────────
// Les Flash déjà déclenchés (l'heure des suivants reste secrète côté serveur).
export async function fetchReals() {
  if (!sb()) return (await kv.get('reals')) || [];
  try {
    const { data, error } = await sb().from(T('reals')).select('*').order('sent_at');
    if (error) throw error;
    await kv.set('reals', data);
    return data;
  } catch { return (await kv.get('reals')) || []; }
}
export const cachedReals = async () => (await kv.get('reals')) || [];

// Enregistre l'abonnement aux notifications de ce téléphone
export async function savePushSub(memberId, sub) {
  const j = sub.toJSON();
  const { error } = await sb().from(T('push')).upsert({ endpoint: j.endpoint, member_id: memberId, p256dh: j.keys.p256dh, auth: j.keys.auth });
  if (error) throw error;
}

// Demande au serveur d'envoyer une notification de test à `memberId`
export async function testPush(memberId) {
  const r = await fetch(`${SUPABASE.url}/functions/v1/londres-push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-famille': code, apikey: SUPABASE.anonKey },
    body: JSON.stringify({ test: memberId }),
  });
  if (!r.ok) throw new Error('push ' + r.status);
  return (await r.json()).sent;
}

// Tout le voyage, pour le Wrapped
export async function fetchTrip() {
  if (!sb()) return (await kv.get('trip')) || null;
  try {
    const [days, photos, messages, reals] = await Promise.all([
      sb().from(T('days')).select('author,day,walk_m,steps,distance_m,visited'),
      sb().from(T('photos')).select('id,author,day,url,taken_at,caption'),
      sb().from(T('messages')).select('id,author,body,photo_url,created_at'),
      sb().from(T('reals')).select('*'),
    ]);
    for (const r of [days, photos, messages]) if (r.error) throw r.error;
    const trip = { at: Date.now(), days: days.data, photos: photos.data, messages: messages.data, reals: reals.error ? [] : reals.data };
    await kv.set('trip', trip);
    return trip;
  } catch { return (await kv.get('trip')) || null; }
}

// Traduction DeepL via le serveur (la clé DeepL n'est que là-bas). Renvoie null si indisponible.
export async function serverTranslate(text, to) {
  if (!connected()) return null;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(`${SUPABASE.url}/functions/v1/londres-translate`, {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', 'x-famille': code, apikey: SUPABASE.anonKey },
      body: JSON.stringify({ text, to }),
    });
    if (!r.ok) return null;
    const d = await r.json();
    return d.text ? d : null;
  } catch { return null; } finally { clearTimeout(timer); }
}
