// Suivi GPS de la journée, calcul des distances/pas et détection des monuments.
import { kv, store } from './db.js';
import { dayKey, haversine } from './util.js';
import { LANDMARKS } from './landmarks.js';
import { STRIDE_M } from './config.js';

export const bus = new EventTarget();
const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));

let watchId = null;
let wakeLock = null;
let last = null; // dernier point enregistré

export const geoSupported = () => 'geolocation' in navigator;
export const isTracking = () => watchId !== null;

export async function resumeTrackingIfNeeded() {
  if (await kv.get('tracking')) startTracking({ silent: true });
}

export async function startTracking({ silent = false } = {}) {
  if (!geoSupported() || watchId !== null) return;
  await kv.set('tracking', true);
  watchId = navigator.geolocation.watchPosition(onPosition, (err) => {
    if (err.code === err.PERMISSION_DENIED) { stopTracking(); emit('geo-denied'); }
  }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
  if (!silent) emit('tracking', true);
  if (await kv.get('keepAwake')) requestWakeLock();
}

export async function stopTracking() {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  await kv.set('tracking', false);
  releaseWakeLock();
  emit('tracking', false);
}

export async function requestWakeLock() {
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { wakeLock = null; }
}
function releaseWakeLock() { wakeLock?.release?.(); wakeLock = null; }
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && watchId !== null && (await kv.get('keepAwake'))) requestWakeLock();
});

// Un seul relevé (ouverture de l'app, « J'y suis », photo)
export function snapshot({ store: keep = true, timeout = 12000 } = {}) {
  return new Promise((resolve) => {
    if (!geoSupported()) return resolve(null);
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const p = keep ? await onPosition(pos, true) : toPoint(pos);
      resolve(p || toPoint(pos));
    }, () => resolve(null), { enableHighAccuracy: true, maximumAge: 20000, timeout });
  });
}

const toPoint = (pos) => ({
  day: dayKey(), t: Date.now(),
  lat: pos.coords.latitude, lng: pos.coords.longitude, acc: Math.round(pos.coords.accuracy || 0),
});

async function onPosition(pos, force = false) {
  const p = toPoint(pos);
  emit('position', p);
  if (p.acc > (force ? 150 : 80)) return null; // trop imprécis
  if (!last || last.day !== p.day) {
    const pts = await store.byDay('points', p.day);
    last = pts[pts.length - 1] || null;
  }
  if (last && !force) {
    const d = haversine(last, p);
    const dt = (p.t - last.t) / 1000;
    if (d < Math.max(12, p.acc * 0.6) && dt < 180) return null; // on n'a pas vraiment bougé
  }
  p.id = await store.put('points', p);
  last = p;
  emit('point', p);
  await checkLandmarks(p);
  return p;
}

// Point venant d'ailleurs (photo géolocalisée)
export async function addPoint(p) {
  p.id = await store.put('points', p);
  emit('point', p);
  await checkLandmarks(p);
  return p;
}

// ── Monuments ──────────────────────────────────────────────
export async function visitedOn(day) { return (await kv.get('visited:' + day)) || []; }

async function checkLandmarks(p) {
  const near = LANDMARKS.filter((l) => haversine(l, p) <= l.r + Math.min(p.acc, 40));
  if (!near.length) return;
  const visited = await visitedOn(p.day);
  let changed = false;
  for (const l of near) {
    if (visited.some((v) => v.id === l.id)) continue;
    visited.push({ id: l.id, t: p.t });
    changed = true;
    emit('landmark', l);
  }
  if (changed) { await kv.set('visited:' + p.day, visited); emit('visited', p.day); }
}

export async function markVisited(landmarkId, day = dayKey()) {
  const visited = await visitedOn(day);
  if (visited.some((v) => v.id === landmarkId)) return false;
  visited.push({ id: landmarkId, t: Date.now(), manual: true });
  await kv.set('visited:' + day, visited);
  emit('visited', day);
  return true;
}

// ── Statistiques ───────────────────────────────────────────
export function computeStats(points) {
  let total = 0, walk = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const d = haversine(a, b);
    const dt = Math.max(1, (b.t - a.t) / 1000);
    total += d;
    if (d / dt <= 2.3) walk += d; // > 8 km/h : métro, bus ou taxi
  }
  return { total, walk, steps: Math.round(walk / STRIDE_M) };
}

export async function dayStats(day) {
  const points = (await store.byDay('points', day)).sort((a, b) => a.t - b.t);
  const s = computeStats(points);
  const manual = await kv.get('steps:' + day);
  return { ...s, points, stepsEstimated: s.steps, steps: manual ?? s.steps, stepsManual: manual != null };
}

export async function setManualSteps(day, n) {
  if (n == null || Number.isNaN(n)) await kv.del('steps:' + day);
  else await kv.set('steps:' + day, Math.round(n));
  emit('steps', day);
}
