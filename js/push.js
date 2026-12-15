// Notifications (Web Push). Sur iPhone : seulement dans l'app installée sur l'écran d'accueil (iOS 16.4+).
import { VAPID_PUBLIC } from './config.js';
import { S } from './core.js';
import * as sync from './sync.js';

const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);

export function pushState() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return isIOS() && !standalone() ? 'install' : 'unsupported';
  }
  return Notification.permission; // 'granted' | 'denied' | 'default'
}

function b64ToBytes(b64) {
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function subscription() {
  const reg = await navigator.serviceWorker.ready;
  return (await reg.pushManager.getSubscription())
    || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC) });
}

// À appeler depuis un appui sur un bouton (obligatoire sur iPhone).
export async function enablePush() {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return perm;
  await sync.savePushSub(S.me.id, await subscription());
  return 'granted';
}

// Au démarrage : si c'est déjà autorisé, on s'assure que le serveur connaît ce téléphone.
export async function refreshPush() {
  if (pushState() !== 'granted' || !sync.connected()) return;
  try { await sync.savePushSub(S.me.id, await subscription()); } catch { /* plus tard */ }
}
