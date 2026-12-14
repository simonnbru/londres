// ─────────────────────────────────────────────────────────────
//  Programme du séjour. `tbc: true` = à confirmer.
//  `who` = liste des personnes concernées (absent = tout le monde).
//  `landmark` = id d'un lieu de landmarks.js (anecdotes + détection GPS).
// ─────────────────────────────────────────────────────────────

export const DAYS = [
  {
    date: '2026-12-17',
    title: 'Arrivée des parents',
    mood: 'Marc et Françoise ouvrent le bal',
    events: [
      { id: 'arrivee-parents', time: 'Soir', title: 'Arrivée de Marc & Françoise', place: 'Londres', who: ['marc', 'francoise'], icon: 'plane',
        note: 'Installation à l’hôtel et premier dîner londonien.' },
    ],
  },
  {
    date: '2026-12-18',
    title: 'Tout le monde est là',
    mood: 'Retrouvailles et Londres vu d’en haut',
    events: [
      { id: 'arrivee-enfants', time: 'Matin', title: 'Arrivée de Simon & Léa', place: 'Londres', who: ['simon', 'lea'], icon: 'plane' },
      { id: 'dejeuner-18', time: 'Midi', title: 'Retrouvailles & déjeuner', place: 'À choisir', icon: 'food', tbc: true },
      { id: 'sky-garden', time: '16:00', title: 'Sky Garden', place: '20 Fenchurch Street (« Walkie-Talkie »)',
        lat: 51.5112, lng: -0.0836, landmark: 'sky-garden', ticket: true, icon: 'ticket',
        note: 'Le soleil se couche vers 15h50 : on arrive à la nuit tombante, idéal pour voir la ville s’allumer. Pièce d’identité demandée à l’entrée.' },
      { id: 'balade-18', time: 'Soir', title: 'Balade jusqu’à Tower Bridge illuminé', place: 'Leadenhall Market → Tour de Londres → Tower Bridge',
        lat: 51.5055, lng: -0.0754, landmark: 'tower-bridge', icon: 'walk', tbc: true },
    ],
  },
  {
    date: '2026-12-19',
    title: 'Musée & centre de Londres',
    mood: 'La tapisserie de Bayeux pour Marc',
    events: [
      { id: 'british-museum', time: 'Matin', title: 'British Museum', place: 'Great Russell Street, Bloomsbury',
        lat: 51.5194, lng: -0.1270, landmark: 'british-museum', ticket: true, icon: 'ticket', tbc: true,
        note: 'Objectif de Marc : la tapisserie de Bayeux, prêtée au British Museum. Jour à confirmer.' },
      { id: 'covent-garden', time: 'Après-midi', title: 'Covent Garden & Noël à Londres', place: 'Covent Garden → Regent Street',
        lat: 51.5117, lng: -0.1240, landmark: 'covent-garden', icon: 'walk', tbc: true },
    ],
  },
  {
    date: '2026-12-20',
    title: 'Winter Wonderland',
    mood: 'Marché de Noël géant à Hyde Park',
    events: [
      { id: 'winter-wonderland', time: 'À définir', title: 'Winter Wonderland', place: 'Hyde Park',
        lat: 51.5070, lng: -0.1550, landmark: 'winter-wonderland', ticket: true, icon: 'ticket', tbc: true,
        note: 'Créneau d’entrée indiqué sur le billet.' },
    ],
  },
  {
    date: '2026-12-21',
    title: 'Dernier jour',
    mood: 'Derniers souvenirs avant le retour',
    events: [
      { id: 'depart', time: 'À définir', title: 'Départ', place: 'Londres', icon: 'plane', tbc: true },
    ],
  },
];

// Billets : TICKETS[eventId][memberId] = { type: 'qr' | 'image', value, label }
//  - type 'qr'    → value = texte encodé dans le QR code (l'app le redessine, net et scannable)
//  - type 'image' → value = chemin d'une image (ex. 'tickets/sky-garden-simon.png')
export const TICKETS = {
  'sky-garden': {},
  'british-museum': {},
  'winter-wonderland': {},
};

export const dayByDate = (d) => DAYS.find((x) => x.date === d);

export function eventsFor(day, memberId) {
  return day.events.filter((e) => !e.who || e.who.includes(memberId));
}

export function allEvents() {
  return DAYS.flatMap((d) => d.events.map((e) => ({ ...e, date: d.date })));
}
