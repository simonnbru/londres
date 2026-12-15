// Météo de Londres (Open-Meteo : gratuit, sans clé). Gardée sur le téléphone pour le hors-ligne.
import { kv } from './db.js';
import { TRIP } from './config.js';
import { icon } from './icons.js';
import { esc } from './util.js';

const URL_API = 'https://api.open-meteo.com/v1/forecast?latitude=51.5074&longitude=-0.1278'
  + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunset'
  + '&hourly=temperature_2m,precipitation_probability,weather_code'
  + `&timezone=Europe%2FLondon&start_date=${TRIP.start}&end_date=${TRIP.end}`;
const MAX_AGE = 60 * 60 * 1000;

let mem = null;
export const bus = new EventTarget();

// Codes météo WMO → libellé + icône
export function describe(code) {
  if (code === 0) return { label: 'Grand soleil', ico: 'sun' };
  if (code <= 2) return { label: 'Éclaircies', ico: 'partly' };
  if (code === 3) return { label: 'Couvert', ico: 'cloud' };
  if (code <= 48) return { label: 'Brouillard', ico: 'fog' };
  if (code <= 57) return { label: 'Bruine', ico: 'rain' };
  if (code <= 67) return { label: 'Pluie', ico: 'rain' };
  if (code <= 77) return { label: 'Neige', ico: 'snow' };
  if (code <= 82) return { label: 'Averses', ico: 'rain' };
  if (code <= 86) return { label: 'Averses de neige', ico: 'snow' };
  return { label: 'Orage', ico: 'storm' };
}

export async function cached() {
  if (!mem) mem = (await kv.get('weather')) || null;
  return mem;
}

// Rafraîchit si la dernière version a plus d'une heure (ou `force`).
export async function refresh(force = false) {
  const c = await cached();
  if (!force && c && Date.now() - c.at < MAX_AGE) return c;
  if (!navigator.onLine) return c;
  try {
    const r = await fetch(URL_API);
    if (!r.ok) return c;
    const j = await r.json();
    mem = { at: Date.now(), daily: j.daily, hourly: j.hourly };
    await kv.set('weather', mem);
    bus.dispatchEvent(new Event('update'));
  } catch { /* hors-ligne : on garde l'ancienne */ }
  return mem;
}

// Prévision d'un jour (YYYY-MM-DD) : { code, max, min, rain, sunset, label, ico }
export function forDay(w, date) {
  const i = w?.daily?.time?.indexOf(date) ?? -1;
  if (i < 0) return null;
  const d = w.daily;
  return { code: d.weather_code[i], max: Math.round(d.temperature_2m_max[i]), min: Math.round(d.temperature_2m_min[i]),
    rain: d.precipitation_probability_max[i], sunset: d.sunset[i]?.slice(11, 16), ...describe(d.weather_code[i]) };
}

// Heures à venir du jour (heure de Londres = heure du téléphone pendant le séjour)
export function hoursOf(w, date, fromHour = 0) {
  if (!w?.hourly) return [];
  const h = w.hourly;
  return h.time.map((t, i) => ({ t, hour: +t.slice(11, 13), temp: Math.round(h.temperature_2m[i]), rain: h.precipitation_probability[i], ...describe(h.weather_code[i]) }))
    .filter((x) => x.t.startsWith(date) && x.hour >= fromHour && x.hour <= 22 && x.hour % 2 === fromHour % 2);
}

export function advice(f) {
  if (!f) return '';
  if (f.ico === 'snow') return 'Neige annoncée : chaussures qui ne glissent pas.';
  if (f.rain >= 60) return 'Parapluie obligatoire aujourd’hui.';
  if (f.rain >= 30) return 'Un petit parapluie dans le sac, au cas où.';
  if (f.max <= 4) return 'Ça pique : bonnet, gants, écharpe.';
  return 'Pas de pluie prévue : parfait pour marcher.';
}

// Petit badge pour l'en-tête d'un jour du programme
export function badge(f) {
  if (!f) return '';
  return `<span class="wx-badge">${icon(f.ico)} ${f.max}° / ${f.min}°${f.rain >= 30 ? ` · ${icon('drop')} ${f.rain} %` : ''}</span>`;
}

// Carte complète pour l'écran Jour
export function card(w, date, nowHour) {
  const f = forDay(w, date);
  if (!f) return '';
  const hours = hoursOf(w, date, Math.max(8, nowHour + (nowHour % 2 ? 1 : 0))).slice(0, 7);
  return `
  <section class="card wx">
    <div class="wx-main">
      <div class="wx-ico">${icon(f.ico)}</div>
      <div><b>${f.max}° <small>/ ${f.min}°</small></b><span>${esc(f.label)}${f.rain >= 20 ? ` · pluie ${f.rain} %` : ''} · nuit à ${esc(f.sunset || '')}</span></div>
    </div>
    ${hours.length ? `<div class="wx-hours">${hours.map((h) => `<div><span>${h.hour}h</span>${icon(h.ico)}<b>${h.temp}°</b>${h.rain >= 30 ? `<i>${h.rain}%</i>` : '<i></i>'}</div>`).join('')}</div>` : ''}
    <p class="muted small">${esc(advice(f))}</p>
  </section>`;
}

// Les 5 jours (écran avant le départ)
export function strip(w, days) {
  const items = days.map((d) => ({ d, f: forDay(w, d.date) })).filter((x) => x.f);
  if (!items.length) return '';
  return `
  <section class="card">
    <h3>${icon('partly')} La météo du séjour</h3>
    <div class="wx-days">${items.map(({ d, f }) => {
      const dt = new Date(d.date + 'T12:00');
      return `<div><span>${dt.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')} ${dt.getDate()}</span>${icon(f.ico)}<b>${f.max}°</b><small>${f.min}°</small>${f.rain >= 30 ? `<i>${icon('drop')}${f.rain}%</i>` : '<i></i>'}</div>`;
    }).join('')}</div>
    <p class="muted small">Prévisions Open-Meteo, mises à jour à chaque ouverture de l’app.</p>
  </section>`;
}
