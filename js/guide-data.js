// ─────────────────────────────────────────────────────────────
//  Logement, transports & grèves, phrases d'anglais, balades.
// ─────────────────────────────────────────────────────────────

export const HOME = {
  name: 'London Waterloo Apartment',
  lines: ['Flat 79, Santley House', 'Frazier Street, Lambeth', 'London SE1 7RF'],
  query: 'Santley House, Frazier Street, London SE1 7RF',
  lat: 51.4998, lng: -0.1110,
  stations: [
    { name: 'Lambeth North', detail: 'métro Bakerloo · ~5 min à pied' },
    { name: 'Waterloo', detail: 'métro Jubilee, Northern, Bakerloo + trains · ~8 min' },
    { name: 'London Eye Pier', detail: 'Uber Boat sur la Tamise · ~15 min' },
  ],
};

export const mapsLink = (q, mode = 'w') => `https://maps.apple.com/?daddr=${encodeURIComponent(q)}&dirflg=${mode}`;

// Grèves du métro (RMT) annoncées. Perturbations réelles ≈ de 10h la veille à 18h le lendemain.
export const STRIKES = [
  { from: '2026-12-17T10:00', to: '2026-12-18T18:00', label: 'du jeudi 17 (midi) au vendredi 18 (midi)' },
  { from: '2026-12-19T10:00', to: '2026-12-20T18:00', label: 'du samedi 19 (midi) au dimanche 20 (midi)' },
];
export const STRIKE_DAYS = {
  '2026-12-17': 'Métro perturbé dès 10h, finir ses trajets en métro avant 21h.',
  '2026-12-18': 'Le métro redémarre tard et revient progressivement l’après-midi (normal vers 18h).',
  '2026-12-19': 'Métro perturbé dès 10h, finir ses trajets en métro avant 21h. Pas de métro de nuit.',
  '2026-12-20': 'Le métro redémarre tard et revient progressivement (normal vers 18h).',
};
export const STRIKES_UPDATED = '14 décembre 2026';

export const TRANSPORT_TIPS = [
  { t: 'Ce qui roule normalement', d: 'Les bus, l’Overground, le DLR et l’Elizabeth line. Ils seront plus chargés que d’habitude.' },
  { t: 'Uber Boat sur la Tamise', d: 'Pas concerné par la grève. Le ponton London Eye est à 15 min de l’appart : pratique pour la City, Tower Bridge, Greenwich.' },
  { t: 'À pied', d: 'Depuis l’appart, Westminster est à 15 min, Covent Garden à 25 min (par Waterloo Bridge), Borough Market à 25 min.' },
  { t: 'Payer', d: 'Pas besoin de ticket : on passe sa carte bancaire sans contact (ou son iPhone) aux portiques et dans le bus. Une carte par personne, avec un plafond par jour. Le bus ne prend pas d’espèces.' },
  { t: 'L’appli qui sauve', d: 'Citymapper (gratuite) : elle tient compte des grèves en temps réel et propose bus et bateaux.' },
  { t: 'Taxi', d: 'Les taxis noirs (lumière orange allumée = libre) et Uber fonctionnent normalement, mais les rues seront chargées.' },
];

export const ST_PANCRAS = {
  title: 'Marc & Françoise : de St Pancras à l’appart',
  warn: 'Jeudi 17 au soir, le métro est en grève : on vous conseille le taxi.',
  options: [
    { t: 'Le plus simple ce soir-là : taxi ou Uber', d: 'File des taxis noirs devant la gare (sortie Pancras Road). Montrez l’adresse au chauffeur depuis l’app (bouton « Montrer l’adresse »). Environ 25 à 35 min selon la circulation.' },
    { t: 'Sans grève : métro (~30 min)', d: 'Ligne Piccadilly (bleu foncé) direction Heathrow / Uxbridge jusqu’à Piccadilly Circus (5 arrêts), puis ligne Bakerloo (marron) direction Elephant & Castle jusqu’à Lambeth North (4 arrêts). L’appart est à 5 min à pied.' },
    { t: 'Autre option : train Thameslink', d: 'Thameslink (pas en grève) depuis St Pancras jusqu’à London Blackfriars, puis 25 min à pied ou un taxi court. Moins pratique avec les valises.' },
  ],
};

// ── Phrases d'anglais ───────────────────────────────────────
// { fr, en, ph (prononciation à la française), note }
export const PHRASES_FOR = {
  lea: { title: 'Pour Léa', items: [
    { fr: 'Une pinte de bière rouge, s’il vous plaît', en: 'A pint of red ale, please.', ph: 'e païnte ov rèd èïl, pliz', note: 'La « bière rouge » se dit red ale ou amber ale.' },
    { fr: 'Une demi-pinte de bière rouge', en: 'A half of red ale, please.', ph: 'e hâf ov rèd èïl, pliz' },
    { fr: 'Un grand verre de vin blanc', en: 'A large glass of white wine, please.', ph: 'e lâdj glâs ov waïte waïne, pliz', note: 'Small = 125 ml, medium = 175 ml, large = 250 ml.' },
    { fr: 'Vous avez un vin blanc sec ?', en: 'Do you have a dry white?', ph: 'dou you hav e draï waïte ?' },
    { fr: 'Un vin chaud, s’il vous plaît', en: 'A mulled wine, please.', ph: 'e meuld waïne, pliz', note: 'Partout à Winter Wonderland.' },
  ] },
  marc: { title: 'Pour Marc', items: [
    { fr: 'Une pinte de bière, s’il vous plaît', en: 'A pint of lager, please.', ph: 'e païnte ov lâgueur, pliz', note: 'Lager = blonde. Pour une bière anglaise traditionnelle : « a pint of bitter ».' },
    { fr: 'Qu’est-ce que vous avez à la pression ?', en: 'What have you got on tap?', ph: 'wott hav you gott onn tap ?' },
    { fr: 'Pareil, s’il vous plaît !', en: 'Same again, please!', ph: 'sèïme euguène, pliz !' },
    { fr: 'Santé !', en: 'Cheers!', ph: 'tchirz !' },
    { fr: 'Où est l’exposition de la tapisserie de Bayeux ?', en: 'Where is the Bayeux Tapestry exhibition?', ph: 'wèr iz ze baïeu tapistri èksibicheunn ?' },
  ] },
  francoise: { title: 'Pour Françoise', items: [
    { fr: 'Un thé au lait, s’il vous plaît', en: 'A cup of tea with milk, please.', ph: 'e keup ov ti wiz milk, pliz' },
    { fr: 'Un verre de vin rouge', en: 'A glass of red wine, please.', ph: 'e glâs ov rèd waïne, pliz' },
    { fr: 'Un vin chaud, s’il vous plaît', en: 'A mulled wine, please.', ph: 'e meuld waïne, pliz' },
    { fr: 'Je regarde seulement, merci', en: 'I’m just looking, thank you.', ph: 'aïm djeust louking, ssènk you' },
    { fr: 'C’est combien ?', en: 'How much is it?', ph: 'haou meutch iz it ?' },
  ] },
  simon: { title: 'Pour Simon', items: [
    { fr: 'Une pinte de Guinness', en: 'A pint of Guinness, please.', ph: 'e païnte ov guiness, pliz' },
    { fr: 'Une table pour quatre, s’il vous plaît', en: 'A table for four, please.', ph: 'e tèïbeul for for, pliz' },
    { fr: 'On peut payer par carte ?', en: 'Can we pay by card?', ph: 'kann oui pèï baï kârd ?' },
    { fr: 'Vous avez une table près de la fenêtre ?', en: 'Do you have a table by the window?', ph: 'dou you hav e tèïbeul baï ze winndo ?' },
  ] },
};

export const PHRASES_COMMON = [
  { title: 'Au pub', note: 'Au pub, on commande et on paie directement au bar : pas de service à table.', items: [
    { fr: 'Je peux voir la carte ?', en: 'Can I see the menu, please?', ph: 'kann aï si ze mènyou, pliz ?' },
    { fr: 'Vous servez à manger ?', en: 'Are you still serving food?', ph: 'âr you stil seurving foud ?' },
    { fr: 'Une eau du robinet, s’il vous plaît', en: 'A glass of tap water, please.', ph: 'e glâs ov tap wôteur, pliz', note: 'Gratuite partout.' },
  ] },
  { title: 'Au restaurant', items: [
    { fr: 'On a réservé au nom de…', en: 'We have a booking under the name…', ph: 'oui hav e bouking eundeur ze nèïm…' },
    { fr: 'L’addition, s’il vous plaît', en: 'Could we have the bill, please?', ph: 'koud oui hav ze bil, pliz ?' },
    { fr: 'Le service est compris ?', en: 'Is service included?', ph: 'iz seurviss inkloudid ?', note: 'Souvent ajouté (12,5 %) : regarder en bas de l’addition.' },
    { fr: 'Je suis allergique à…', en: 'I’m allergic to…', ph: 'aïm alleurdjik tou…' },
  ] },
  { title: 'Se déplacer', items: [
    { fr: 'Comment aller à… ?', en: 'How do I get to…?', ph: 'haou dou aï guètt tou… ?' },
    { fr: 'Ce bus va à Waterloo ?', en: 'Does this bus go to Waterloo?', ph: 'deuz zis beuss go tou wôteurlou ?' },
    { fr: 'Le métro marche aujourd’hui ?', en: 'Is the Tube running today?', ph: 'iz ze tioube reunning toudèï ?' },
    { fr: 'Vous pouvez m’emmener à cette adresse ?', en: 'Could you take me to this address?', ph: 'koud you tèïk mi tou ziss adrèss ?' },
  ] },
  { title: 'Politesse', items: [
    { fr: 'Pardon ! (on vous bouscule)', en: 'Sorry!', ph: 'sorri !', note: 'Les Anglais disent « sorry » tout le temps.' },
    { fr: 'Excusez-moi (pour demander)', en: 'Excuse me…', ph: 'èkskiouz mi…' },
    { fr: 'Merci beaucoup', en: 'Thank you very much.', ph: 'ssènk you vèri meutch' },
    { fr: 'Merci (familier)', en: 'Cheers!', ph: 'tchirz !' },
  ] },
  { title: 'En cas de souci', items: [
    { fr: 'J’ai besoin d’un médecin', en: 'I need a doctor.', ph: 'aï nid e dokteur' },
    { fr: 'Où est la pharmacie la plus proche ?', en: 'Where is the nearest pharmacy?', ph: 'wèr iz ze nirest fârmassi ?', note: 'Urgences : 999 (ou 112).' },
    { fr: 'J’ai perdu mon téléphone', en: 'I’ve lost my phone.', ph: 'aïv lost maï fone' },
  ] },
];

// ── Balades (tracés à pied, points de passage) ──────────────
export const WALKS = [
  {
    id: 'illuminations', title: 'Les illuminations de Noël', color: '#C9A227',
    km: 4.5, duration: '1h30 à 2h', when: 'À la nuit tombée (dès 16h30)',
    desc: 'Le grand classique de décembre : le sapin de Trafalgar Square, les boules géantes de Covent Garden, Carnaby Street, les anges de Regent Street, Oxford Street, Bond Street et la façade-calendrier de l’Avent de Fortnum & Mason.',
    pts: [[51.5080, -0.1281, 'Sapin de Trafalgar Square'], [51.5098, -0.1270], [51.5113, -0.1250], [51.5117, -0.1237, 'Covent Garden'], [51.5126, -0.1262], [51.5139, -0.1270, 'Seven Dials'], [51.5131, -0.1318], [51.5125, -0.1356], [51.5129, -0.1389, 'Carnaby Street'], [51.5127, -0.1404, 'Regent Street (Hamleys)'], [51.5152, -0.1418, 'Oxford Circus'], [51.5146, -0.1450, 'Oxford Street'], [51.5130, -0.1452, 'New Bond Street'], [51.5104, -0.1428], [51.5097, -0.1407, 'Burlington Arcade'], [51.5086, -0.1394], [51.5086, -0.1381, 'Fortnum & Mason'], [51.5101, -0.1342, 'Piccadilly Circus']],
  },
  {
    id: 'south-bank', title: 'La rive sud jusqu’à Saint-Paul', color: '#1F5FAD',
    km: 3.5, duration: '1h à 1h30', when: 'De jour ou de nuit, au départ de l’appart',
    desc: 'Le London Eye, le marché de Noël du Southbank Centre, les bouquinistes sous Waterloo Bridge, la Tate Modern puis le Millennium Bridge vers la cathédrale Saint-Paul.',
    pts: [[51.4998, -0.1110, 'Appart'], [51.5007, -0.1128], [51.5013, -0.1160], [51.5033, -0.1196, 'London Eye'], [51.5058, -0.1175], [51.5062, -0.1163, 'Marché de Noël du Southbank'], [51.5078, -0.1160, 'Waterloo Bridge'], [51.5074, -0.1140], [51.5083, -0.1108, 'Gabriel’s Wharf'], [51.5082, -0.1080, 'Oxo Tower'], [51.5087, -0.1040], [51.5085, -0.0996, 'Tate Modern'], [51.5095, -0.0985, 'Millennium Bridge'], [51.5118, -0.0986], [51.5138, -0.0984, 'Saint-Paul']],
  },
  {
    id: 'city', title: 'Borough Market → Sky Garden → Tower Bridge', color: '#C8102E',
    km: 3, duration: '1h30 avec les arrêts', when: 'Vendredi 18 : déjeuner, Sky Garden à 15h45, puis Tower Bridge illuminé',
    desc: 'Déjeuner à Borough Market, traversée de London Bridge, le Monument, le Sky Garden, le marché couvert de Leadenhall, la Tour de Londres et Tower Bridge. Retour possible en Uber Boat depuis Tower Pier jusqu’au London Eye.',
    pts: [[51.5055, -0.0910, 'Borough Market'], [51.5061, -0.0897, 'Cathédrale de Southwark'], [51.5066, -0.0880], [51.5092, -0.0877, 'London Bridge'], [51.5101, -0.0860, 'Monument'], [51.5106, -0.0846], [51.5112, -0.0836, 'Sky Garden'], [51.5128, -0.0834, 'Leadenhall Market'], [51.5118, -0.0800], [51.5100, -0.0770, 'Tower Hill'], [51.5081, -0.0759, 'Tour de Londres'], [51.5068, -0.0745], [51.5055, -0.0754, 'Tower Bridge'], [51.5072, -0.0808, 'Tower Pier (Uber Boat)']],
  },
  {
    id: 'westminster', title: 'Westminster royal', color: '#13866F',
    km: 4, duration: '1h30', when: 'Quand vous voulez, à 15 min de l’appart',
    desc: 'Westminster Bridge, Big Ben, l’abbaye, le parc St James avec ses pélicans, Buckingham Palace, puis le Mall jusqu’à Trafalgar Square.',
    pts: [[51.4998, -0.1110, 'Appart'], [51.5002, -0.1150], [51.5005, -0.1185], [51.5008, -0.1218, 'Westminster Bridge'], [51.5007, -0.1246, 'Big Ben'], [51.5006, -0.1265], [51.4994, -0.1273, 'Abbaye de Westminster'], [51.5009, -0.1300], [51.5025, -0.1340, 'St James’s Park'], [51.5014, -0.1405, 'Buckingham Palace'], [51.5030, -0.1380], [51.5052, -0.1325], [51.5067, -0.1284], [51.5080, -0.1281, 'Trafalgar Square']],
  },
];
export const walkById = (id) => WALKS.find((w) => w.id === id);
