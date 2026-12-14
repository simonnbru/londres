import { MEMBERS, memberById } from '../config.js';
import { esc, uuid, fmtDay, cap, dayKey, fmtTime } from '../util.js';
import { icon } from '../icons.js';
import { S, avatar, addPhotos, filePicker, photoViewer } from '../core.js';
import * as sync from '../sync.js';
import { store, kv } from '../db.js';

const linkify = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, '<br>');

export async function unreadCount() {
  const since = (await kv.get('chat-read')) || 0;
  return (await sync.cachedMessages()).filter((m) => m.author !== S.me?.id && new Date(m.created_at).getTime() > since).length;
}

export async function render(root) {
  root.classList.add('view-chat');
  root.innerHTML = `
  <header class="chat-head">
    <div class="stacked">${MEMBERS.map((m) => avatar(m.id, 36)).join('')}</div>
    <div><h1>La famille à Londres</h1><div class="muted small" id="status">${MEMBERS.map((m) => esc(m.name)).join(', ')}</div></div>
  </header>
  ${sync.syncEnabled() ? '' : `<div class="banner">${icon('offline')} La discussion n’est pas encore reliée au serveur : tes messages partiront dès qu’elle le sera.</div>`}
  <div class="messages" id="msgs"></div>
  <form class="composer" id="form">
    <button type="button" class="icon-btn" id="photo" aria-label="Envoyer une photo">${icon('camera')}</button>
    <textarea id="text" rows="1" placeholder="Message…" enterkeyhint="send"></textarea>
    <button class="send" aria-label="Envoyer">${icon('send')}</button>
  </form>`;

  const msgsEl = root.querySelector('#msgs');
  const text = root.querySelector('#text');

  async function draw(scroll = true) {
    const remote = await sync.cachedMessages();
    const outbox = (await sync.pending()).filter((i) => i.type === 'message').map((i) => i.payload);
    const ids = new Set(remote.map((m) => m.id));
    const list = [
      ...remote.map((m) => ({ ...m, t: new Date(m.created_at).getTime() })),
      ...outbox.filter((m) => !ids.has(m.id)).map((m) => ({ ...m, pending: true })),
    ].sort((a, b) => a.t - b.t);

    let html = '', lastDay = '', lastAuthor = '';
    for (const m of list) {
      const d = dayKey(new Date(m.t));
      if (d !== lastDay) { html += `<div class="day-sep">${esc(cap(fmtDay(d)))}</div>`; lastDay = d; lastAuthor = ''; }
      const mine = m.author === S.me.id;
      const first = m.author !== lastAuthor;
      lastAuthor = m.author;
      let img = '';
      if (m.photo_url) img = `<img class="msg-img" src="${esc(m.photo_url)}" data-view="${esc(m.photo_url)}" alt="">`;
      else if (m.localPhotoId) {
        const p = await store.get('photos', m.localPhotoId);
        if (p?.blob) { const u = URL.createObjectURL(p.blob); img = `<img class="msg-img" src="${u}" data-view="${u}" alt="">`; }
      }
      html += `
      <div class="msg ${mine ? 'mine' : ''} ${first ? 'first' : ''}" style="--c:${memberById(m.author)?.color || '#888'}">
        ${!mine ? `<div class="msg-av">${first ? avatar(m.author, 32) : ''}</div>` : ''}
        <div class="bubble-wrap">
          ${first && !mine ? `<div class="msg-name">${esc(memberById(m.author)?.name || m.author)}</div>` : ''}
          <div class="bubble ${img && !m.body ? 'photo-only' : ''}">${img}${m.body ? `<div>${linkify(m.body)}</div>` : ''}</div>
          <div class="msg-time">${fmtTime(m.t)}${m.pending ? ' · en attente' : ''}</div>
        </div>
      </div>`;
    }
    msgsEl.innerHTML = html || `<div class="empty-chat">${icon('chat')}<p>Premier message du voyage ?<br>Dis bonjour à la famille !</p></div>`;
    msgsEl.querySelectorAll('[data-view]').forEach((i) => (i.onclick = () => photoViewer(i.dataset.view)));
    if (scroll) requestAnimationFrame(() => (msgsEl.scrollTop = msgsEl.scrollHeight));
    kv.set('chat-read', Date.now());
    document.dispatchEvent(new Event('chat-read'));
  }

  async function send(body, localPhotoId) {
    const m = { id: uuid(), author: S.me.id, body: body || null, localPhotoId: localPhotoId || null, t: Date.now() };
    await sync.enqueue('message', m, m.id);
    draw();
  }

  root.querySelector('#form').onsubmit = (e) => {
    e.preventDefault();
    const v = text.value.trim();
    if (!v) return;
    text.value = '';
    text.style.height = '';
    send(v);
  };
  text.addEventListener('input', () => { text.style.height = ''; text.style.height = Math.min(text.scrollHeight, 120) + 'px'; });
  text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); root.querySelector('#form').requestSubmit(); } });
  root.querySelector('#photo').onclick = () => filePicker({ multiple: false, onFiles: async (f) => {
    const [p] = await addPhotos(f);
    if (p) send(null, p.id);
  } });

  await draw();
  sync.fetchMessages().then(() => draw());
  const onMsg = () => draw();
  sync.bus.addEventListener('message', onMsg);
  sync.bus.addEventListener('outbox', onMsg);
  sync.bus.addEventListener('members', onMsg);
  return () => {
    root.classList.remove('view-chat');
    sync.bus.removeEventListener('message', onMsg);
    sync.bus.removeEventListener('outbox', onMsg);
    sync.bus.removeEventListener('members', onMsg);
  };
}
