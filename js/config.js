// ─────────────────────────────────────────────────────────────
//  Configuration du voyage — c'est ici qu'on change les prénoms,
//  les couleurs et la connexion au serveur de synchronisation.
// ─────────────────────────────────────────────────────────────

export const TRIP = {
  title: 'Londres',
  subtitle: 'Décembre 2026',
  start: '2026-12-17',
  end: '2026-12-21',
};

export const MEMBERS = [
  { id: 'simon',     name: 'Simon',     color: '#C8102E', arrival: '2026-12-18', arrivalLabel: 'arrive le vendredi 18 au matin' },
  { id: 'lea',       name: 'Léa',       color: '#D9488B', arrival: '2026-12-18', arrivalLabel: 'arrive le vendredi 18 au matin' },
  { id: 'marc',      name: 'Marc',      color: '#1F5FAD', arrival: '2026-12-17', arrivalLabel: 'arrive le jeudi 17 au soir' },
  { id: 'francoise', name: 'Françoise', color: '#13866F', arrival: '2026-12-17', arrivalLabel: 'arrive le jeudi 17 au soir' },
];

// Serveur de synchronisation (discussion, photos partagées, tracés de la famille).
// Laisser vide = l'app fonctionne entièrement en local sur chaque téléphone.
export const SUPABASE = {
  url: 'https://vlaxcnvwuyjmosbgeprf.supabase.co',
  anonKey: 'sb_publishable_qZ3M8L1uKxARo7VXthyoFw_lgR6D7yw', // clé publique (publishable) : les données sont protégées par le code famille
};

// Clé publique des notifications (Web Push / VAPID). La clé privée reste sur le serveur.
export const VAPID_PUBLIC = 'BPeb_iSi73Ma4R3lyuF3hNlBXGSOtr5BB0OGBwG1zxvhpd3HD-IYRmH9_oqCTSanW_930DPcbkTtwcbtA2jJ5YY';

// Longueur moyenne d'un pas (mètres) pour estimer les pas depuis le GPS.
export const STRIDE_M = 0.72;

export const memberById = (id) => MEMBERS.find((m) => m.id === id);
