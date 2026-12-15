import { MEMBERS, memberById } from '../config.js';
import { allEvents } from '../program.js';
import { esc, fmtDay, cap } from '../util.js';
import { icon } from '../icons.js';
import { S, avatar, ticketFor } from '../core.js';
import qrcode from '../../vendor/qrcode.mjs';

const ticketEvents = () => allEvents().filter((e) => e.ticket);

export async function render(root) {
  let who = S.me.id;
  const draw = () => {
    root.innerHTML = `
    <header class="top"><div><div class="eyebrow">Prêts à être scannés</div><h1>Billets</h1></div></header>
    <div class="member-switch">
      ${MEMBERS.map((m) => `<button class="${m.id === who ? 'on' : ''}" data-who="${m.id}">${avatar(m.id, 28)}<span>${m.id === S.me.id ? 'Moi' : esc(m.name)}</span></button>`).join('')}
    </div>
    <div class="stack">
      ${ticketEvents().map((e) => {
        const t = ticketFor(e.id, who);
        return `
        <${t ? 'a' : 'div'} class="ticket-card ${t ? '' : 'empty'}" ${t ? `href="#/billet/${e.id}/${who}"` : ''}>
          <div class="ticket-left">
            <div class="eyebrow">${esc(cap(fmtDay(e.date)))}${e.tbc ? ' · à confirmer' : ''}</div>
            <div class="ticket-title">${esc(e.title)}</div>
            <div class="muted small">${esc(e.time)} · ${esc(e.place)}</div>
          </div>
          <div class="ticket-right">${t ? `${icon('ticket')}<span>Ouvrir</span>` : '<span>Bientôt</span>'}</div>
        </${t ? 'a' : 'div'}>`;
      }).join('')}
    </div>
    <p class="muted small center pad">Les billets sont enregistrés dans l’app : ils s’affichent même sans réseau.</p>`;
    root.querySelectorAll('[data-who]').forEach((b) => (b.onclick = () => { who = b.dataset.who; draw(); }));
  };
  draw();
}

export async function renderTicket(root, [eventId, memberId]) {
  const who = memberId || S.me.id;
  const e = allEvents().find((x) => x.id === eventId);
  const t = ticketFor(eventId, who);
  const m = memberById(who);
  if (!e || !t) { location.hash = '#/billets'; return; }
  const list = Array.isArray(t) ? t : [t];
  const body = list.map((tk) => {
    if (tk.type === 'qr') {
      const q = qrcode(0, 'M'); q.addData(tk.value); q.make();
      return `<div class="qr">${q.createSvgTag({ cellSize: 8, margin: 2, scalable: true })}</div>${tk.label ? `<div class="ticket-ref">${esc(tk.label)}</div>` : ''}`;
    }
    return `<img class="ticket-img" src="${esc(tk.value)}" alt="Billet">${tk.label ? `<div class="ticket-ref">${esc(tk.label)}</div>` : ''}`;
  }).join('');
  root.innerHTML = `
  <section class="ticket-full">
    <button class="icon-btn" onclick="goBack('#/billets')" aria-label="Fermer">${icon('close')}</button>
    <div class="ticket-paper">
      <div class="ticket-head">
        ${avatar(who, 44)}
        <div><div class="ticket-name">${esc(m.name)}</div><div class="muted small">${esc(cap(fmtDay(e.date)))} · ${esc(e.time)}</div></div>
      </div>
      <h2>${esc(e.title)}</h2>
      <p class="muted small">${esc(e.place)}</p>
      ${body}
      <p class="hint">${icon('sun')} Monte la luminosité au maximum pour le scan</p>
    </div>
  </section>`;
}
