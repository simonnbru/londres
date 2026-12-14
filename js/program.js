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
      { id: 'arrivee-parents', time: 'Soir', title: 'Arrivée de Marc & Françoise', place: 'Gare de St Pancras → appart', who: ['marc', 'francoise'], icon: 'plane',
        guide: 'st-pancras', note: 'Grève du métro ce soir-là : le taxi est le plus simple. Le trajet est dans l’onglet Guide.' },
    ],
  },
  {
    date: '2026-12-18',
    title: 'Tout le monde est là',
    mood: 'Borough Market, Londres vu d’en haut et Tower Bridge',
    events: [
      { id: 'arrivee-enfants', time: 'Matin', title: 'Arrivée de Simon & Léa', place: 'Londres → appart', who: ['simon', 'lea'], icon: 'plane',
        note: 'Le métro redémarre tard ce matin (fin de grève) : bus, Elizabeth line ou taxi.' },
      { id: 'borough-market', time: 'Midi', title: 'Déjeuner à Borough Market', place: 'Borough Market, Southwark',
        lat: 51.5055, lng: -0.0910, landmark: 'borough-market', icon: 'food', walk: 'city',
        note: 'À 25 min à pied de l’appart. On mange debout entre les stands, puis on traverse London Bridge vers le Sky Garden.' },
      { id: 'sky-garden', time: '15:45', title: 'Sky Garden', place: '1 Sky Garden Walk (tour « Walkie-Talkie »)',
        lat: 51.5112, lng: -0.0836, landmark: 'sky-garden', ticket: true, icon: 'ticket',
        note: 'Accès à la file à 15h45, visite d’1 heure (au-delà de 30 min de retard, l’entrée n’est plus garantie). Pièce d’identité avec photo obligatoire. Contrôle de sécurité type aéroport, pas d’alcool ni de spray. Bars sans espèces. Coucher du soleil vers 15h50 : la ville s’allume pendant la visite.' },
      { id: 'balade-18', time: 'Soir', title: 'Leadenhall, Tour de Londres et Tower Bridge illuminé', place: 'Puis retour en Uber Boat depuis Tower Pier',
        lat: 51.5055, lng: -0.0754, landmark: 'tower-bridge', icon: 'walk', walk: 'city', tbc: true },
    ],
  },
  {
    date: '2026-12-19',
    title: 'Musée, Covent Garden & illuminations',
    mood: 'La tapisserie de Bayeux pour Marc, puis les lumières de Noël',
    events: [
      { id: 'british-museum', time: 'Matin', title: 'British Museum', place: 'Great Russell Street, Bloomsbury',
        lat: 51.5194, lng: -0.1270, landmark: 'british-museum', ticket: true, icon: 'ticket', tbc: true,
        note: 'Objectif de Marc : la tapisserie de Bayeux. Grève du métro à partir de 10h : y aller tôt en métro, en bus, ou à pied (40 min par Waterloo Bridge).' },
      { id: 'covent-garden', time: 'Après-midi', title: 'Covent Garden', place: 'À 15 min à pied du British Museum',
        lat: 51.5117, lng: -0.1240, landmark: 'covent-garden', icon: 'walk', tbc: true },
      { id: 'illuminations', time: 'Soir', title: 'Balade des illuminations de Noël', place: 'Trafalgar → Regent Street → Piccadilly',
        lat: 51.5080, lng: -0.1281, landmark: 'trafalgar', icon: 'sparkle', walk: 'illuminations', tbc: true,
        note: 'Tout à pied, parfait un jour de grève. Retour à l’appart en 25 min par Westminster Bridge.' },
    ],
  },
  {
    date: '2026-12-20',
    title: 'Tamise, Camden & Winter Wonderland',
    mood: 'Bateau, marché alternatif et fête foraine de Noël',
    events: [
      { id: 'uber-boat', time: 'Matin', title: 'Balade en Uber Boat', place: 'London Eye Pier → Tower Bridge / Greenwich',
        lat: 51.5030, lng: -0.1205, landmark: 'london-eye', icon: 'boat', tbc: true,
        note: 'Pas touché par la grève du métro. On paie avec sa carte sans contact (ou un billet sur l’app Uber). Places à l’arrière en plein air pour les photos.' },
      { id: 'camden', time: 'Après-midi', title: 'Camden Market', place: 'Camden Town',
        lat: 51.5413, lng: -0.1466, landmark: 'camden', icon: 'walk', tbc: true,
        note: 'Le métro revient progressivement l’après-midi : sinon bus ou Overground (Camden Road).' },
      { id: 'winter-wonderland', time: 'Soir', title: 'Winter Wonderland', place: 'Hyde Park',
        lat: 51.5070, lng: -0.1550, landmark: 'winter-wonderland', ticket: true, icon: 'ticket', tbc: true,
        note: 'Créneau d’entrée indiqué sur le billet. Le métro est normal à partir de 18h environ.' },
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
// Les vrais billets sont sur le serveur (table londres_tickets), pas ici : ce dépôt est public.
export const TICKETS = {};

export const dayByDate = (d) => DAYS.find((x) => x.date === d);

export function eventsFor(day, memberId) {
  return day.events.filter((e) => !e.who || e.who.includes(memberId));
}

export function allEvents() {
  return DAYS.flatMap((d) => d.events.map((e) => ({ ...e, date: d.date })));
}
