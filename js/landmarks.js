// ─────────────────────────────────────────────────────────────
//  Lieux de Londres détectés par GPS (rayon `r` en mètres)
//  et leurs anecdotes. Tout est embarqué : fonctionne hors-ligne.
// ─────────────────────────────────────────────────────────────

export const LANDMARKS = [
  // ── La City ─────────────────────────────────────────────
  { id: 'sky-garden', name: 'Sky Garden', area: 'La City', lat: 51.5112, lng: -0.0836, r: 70, facts: [
    'Le gratte-ciel du 20 Fenchurch Street est surnommé le « Walkie-Talkie » à cause de sa forme qui s’évase vers le haut.',
    'En 2013, sa façade concave a concentré les rayons du soleil comme une loupe et a fait fondre des pièces d’une Jaguar garée dans la rue en contrebas. Les Londoniens l’ont rebaptisé « Walkie-Scorchie ».',
    'Le jardin public au sommet faisait partie des conditions du permis de construire : c’est pour ça que l’entrée est gratuite (sur réservation).',
  ] },
  { id: 'leadenhall', name: 'Leadenhall Market', area: 'La City', lat: 51.5128, lng: -0.0834, r: 60, facts: [
    'Ce marché couvert victorien a servi de décor au Chemin de Traverse dans « Harry Potter à l’école des sorciers ».',
    'Il est construit à l’emplacement du forum romain de Londinium, l’un des plus grands bâtiments romains au nord des Alpes.',
  ] },
  { id: 'monument', name: 'The Monument', area: 'La City', lat: 51.5101, lng: -0.0860, r: 50, facts: [
    'Cette colonne commémore le Grand Incendie de 1666. Elle mesure 61 m : exactement la distance qui la sépare de la boulangerie de Pudding Lane où le feu a démarré.',
    'On peut monter ses 311 marches… et on reçoit un certificat à la sortie.',
  ] },
  { id: 'bank', name: 'Banque d’Angleterre', area: 'La City', lat: 51.5142, lng: -0.0885, r: 70, facts: [
    'Sous vos pieds, les coffres de la Banque d’Angleterre abritent environ 400 000 lingots d’or, la deuxième réserve d’or du monde.',
    'On surnomme la banque « The Old Lady of Threadneedle Street », la vieille dame de la rue de l’Aiguille.',
  ] },
  { id: 'guildhall', name: 'Guildhall', area: 'La City', lat: 51.5157, lng: -0.0919, r: 60, facts: [
    'En 1988, des travaux sous la cour du Guildhall ont mis au jour l’amphithéâtre romain de Londres, enfoui depuis près de 2 000 ans. Une ligne sombre sur les pavés en dessine le contour.',
  ] },
  { id: 'st-pauls', name: 'Cathédrale Saint-Paul', area: 'La City', lat: 51.5138, lng: -0.0984, r: 90, facts: [
    'Reconstruite par Christopher Wren après le Grand Incendie de 1666. Son épitaphe à l’intérieur dit : « Si tu cherches son monument, regarde autour de toi ».',
    'Dans la « galerie des murmures » du dôme, un chuchotement contre le mur s’entend distinctement de l’autre côté, à plus de 30 m.',
    'Le 29 décembre 1940, en plein Blitz, la photo du dôme intact au milieu des fumées est devenue le symbole de la résistance de Londres.',
    'C’est ici que Charles et Diana se sont mariés en 1981.',
  ] },
  { id: 'millennium-bridge', name: 'Millennium Bridge', area: 'Bankside', lat: 51.5095, lng: -0.0985, r: 60, facts: [
    'Inauguré en juin 2000, il a été fermé deux jours plus tard : il tanguait sous les pas des piétons. On l’a surnommé le « Wobbly Bridge » (le pont qui tremble).',
    'Dans « Harry Potter et le Prince de sang-mêlé », ce sont les Mangemorts qui le détruisent.',
  ] },
  { id: 'tower-of-london', name: 'Tour de Londres', area: 'Tower Hill', lat: 51.5081, lng: -0.0759, r: 130, facts: [
    'La Tour Blanche, au centre, a été construite par Guillaume le Conquérant vers 1078 : c’est un château normand, cousin des donjons de Normandie.',
    'La légende dit que si les corbeaux quittent la Tour, le royaume s’effondrera. On en garde au moins six en permanence, plus un de réserve.',
    'Les Beefeaters (gardiens) vivent à l’intérieur des remparts avec leur famille.',
    'Chaque soir depuis environ 700 ans a lieu la « Cérémonie des clés » pour fermer la forteresse.',
    'Les joyaux de la Couronne y sont conservés, dont la couronne utilisée lors des couronnements.',
  ] },
  { id: 'tower-bridge', name: 'Tower Bridge', area: 'Tower Hill', lat: 51.5055, lng: -0.0754, r: 90, facts: [
    'Souvent confondu avec London Bridge, qui est le pont (bien plus banal) juste en amont.',
    'En 1952, un bus à impériale s’est retrouvé sur le tablier quand il a commencé à se lever : le chauffeur a accéléré et sauté le trou. Il a reçu 10 £ de récompense.',
    'L’ancien London Bridge a été vendu en 1968 à un Américain et remonté pierre par pierre en Arizona. La légende (démentie) dit qu’il croyait acheter Tower Bridge.',
    'Les passerelles du haut ont un plancher de verre à 42 m au-dessus de la Tamise.',
  ] },
  // ── Rive sud ────────────────────────────────────────────
  { id: 'tate-modern', name: 'Tate Modern', area: 'Bankside', lat: 51.5076, lng: -0.0994, r: 80, facts: [
    'Le musée occupe une ancienne centrale électrique dessinée par Giles Gilbert Scott… l’inventeur de la célèbre cabine téléphonique rouge.',
    'L’immense Turbine Hall accueillait les générateurs de la centrale.',
  ] },
  { id: 'globe', name: 'Shakespeare’s Globe', area: 'Bankside', lat: 51.5081, lng: -0.0972, r: 50, facts: [
    'Reconstitution du théâtre de Shakespeare ouverte en 1997, à quelques mètres du site d’origine.',
    'Son toit de chaume est le premier autorisé à Londres depuis le Grand Incendie de 1666.',
  ] },
  { id: 'borough-market', name: 'Borough Market', area: 'Southwark', lat: 51.5055, lng: -0.0910, r: 70, facts: [
    'Il revendique plus de 1 000 ans d’histoire, ce qui en ferait l’un des plus anciens marchés de Londres.',
    'Ses ruelles ont servi de décor à « Harry Potter et le Prisonnier d’Azkaban » et au « Journal de Bridget Jones ».',
  ] },
  { id: 'shard', name: 'The Shard', area: 'London Bridge', lat: 51.5045, lng: -0.0865, r: 70, facts: [
    'Avec 310 m, c’est le plus haut gratte-ciel du Royaume-Uni.',
    'L’architecte Renzo Piano en aurait esquissé la première idée sur une serviette en papier, lors d’un déjeuner.',
  ] },
  { id: 'london-eye', name: 'London Eye', area: 'South Bank', lat: 51.5033, lng: -0.1196, r: 90, facts: [
    'La grande roue mesure 135 m. Prévue pour ne rester que 5 ans après l’an 2000, elle n’est jamais repartie.',
    'Elle compte 32 cabines, une par arrondissement de Londres, numérotées de 1 à 33 : il n’y a pas de cabine 13.',
    'Un tour complet dure environ 30 minutes, elle ne s’arrête presque jamais pour l’embarquement.',
  ] },
  { id: 'southbank', name: 'Southbank Centre', area: 'South Bank', lat: 51.5058, lng: -0.1165, r: 80, facts: [
    'Le Royal Festival Hall a été construit pour le Festival of Britain de 1951, qui voulait redonner le moral au pays après la guerre.',
    'En hiver, la promenade le long de la Tamise accueille un marché de Noël avec chalets en bois.',
  ] },
  // ── Westminster ─────────────────────────────────────────
  { id: 'big-ben', name: 'Big Ben', area: 'Westminster', lat: 51.5007, lng: -0.1246, r: 60, facts: [
    '« Big Ben » est le nom de la cloche de 13,7 tonnes, pas de la tour. La tour s’appelle Elizabeth Tower depuis 2012.',
    'Pour régler l’horloge, on pose des vieilles pièces d’un penny sur le balancier : chaque pièce la fait avancer de 0,4 seconde par jour.',
    'La cloche s’est fêlée en 1859, peu après son installation. Elle sonne toujours fêlée : on l’a simplement tournée.',
  ] },
  { id: 'parliament', name: 'Palais de Westminster', area: 'Westminster', lat: 51.4993, lng: -0.1248, r: 90, facts: [
    'Westminster Hall, la plus vieille partie du palais, date de 1097 : il a été construit par Guillaume le Roux, le fils de Guillaume le Conquérant.',
    'En 1605, Guy Fawkes a tenté de faire sauter le Parlement. Aujourd’hui encore, les caves sont fouillées avant chaque ouverture solennelle de la session.',
    'Les bancs sont verts à la Chambre des communes et rouges à la Chambre des lords.',
  ] },
  { id: 'westminster-bridge', name: 'Westminster Bridge', area: 'Westminster', lat: 51.5008, lng: -0.1218, r: 50, facts: [
    'Il est peint en vert, comme les bancs de la Chambre des communes, la plus proche. Lambeth Bridge, de l’autre côté du Parlement, est rouge comme la Chambre des lords.',
  ] },
  { id: 'westminster-abbey', name: 'Abbaye de Westminster', area: 'Westminster', lat: 51.4994, lng: -0.1273, r: 70, facts: [
    'Guillaume le Conquérant y a été couronné le jour de Noël 1066, quelques semaines après la bataille d’Hastings racontée par la tapisserie de Bayeux. Presque tous les monarques depuis y ont été couronnés.',
    'Isaac Newton et Charles Darwin y sont enterrés.',
    'La tombe du Soldat inconnu est la seule de l’abbaye sur laquelle on ne marche jamais, même lors des cérémonies royales.',
  ] },
  { id: 'downing-street', name: 'Downing Street', area: 'Westminster', lat: 51.5034, lng: -0.1276, r: 50, facts: [
    'La porte du 10 Downing Street n’a pas de serrure à l’extérieur : elle ne s’ouvre que de l’intérieur, où quelqu’un est toujours présent.',
    'La rue doit son nom à George Downing, diplomate et maître-espion, qui fut l’un des tout premiers diplômés de Harvard.',
  ] },
  { id: 'horse-guards', name: 'Horse Guards', area: 'Whitehall', lat: 51.5048, lng: -0.1281, r: 60, facts: [
    'Des cavaliers de la Household Cavalry montent la garde tous les jours ; la relève a lieu chaque matin.',
  ] },
  { id: 'churchill-war-rooms', name: 'Churchill War Rooms', area: 'Westminster', lat: 51.5021, lng: -0.1291, r: 40, facts: [
    'C’est d’ici, sous terre, que Churchill dirigeait la guerre. La salle des cartes a été laissée exactement telle qu’en août 1945, quand on a éteint la lumière.',
  ] },
  { id: 'buckingham', name: 'Buckingham Palace', area: 'Westminster', lat: 51.5014, lng: -0.1419, r: 120, facts: [
    'Le palais compte 775 pièces, dont 78 salles de bains.',
    'Si l’étendard royal flotte sur le toit, le roi est là. Sinon, c’est l’Union Jack.',
    'George III l’a acheté en 1761 pour son épouse, la reine Charlotte.',
  ] },
  // ── Trafalgar / Soho / Covent Garden ────────────────────
  { id: 'trafalgar', name: 'Trafalgar Square', area: 'Westminster', lat: 51.5080, lng: -0.1281, r: 80, facts: [
    'Le grand sapin de Noël de la place est offert chaque année depuis 1947 par la ville d’Oslo, pour remercier les Britanniques de leur aide pendant la Seconde Guerre mondiale.',
    'La colonne de Nelson, vainqueur de la flotte franco-espagnole à Trafalgar en 1805, mesure environ 52 m. Les quatre lions de bronze à sa base sont l’œuvre du peintre Edwin Landseer.',
    'Le « quatrième socle », resté vide pendant 150 ans, accueille depuis 1999 des œuvres d’art contemporain qui changent régulièrement.',
  ] },
  { id: 'national-gallery', name: 'National Gallery', area: 'Westminster', lat: 51.5089, lng: -0.1283, r: 50, facts: [
    'L’entrée est gratuite. On y trouve notamment les « Tournesols » de Van Gogh.',
  ] },
  { id: 'covent-garden', name: 'Covent Garden', area: 'Covent Garden', lat: 51.5117, lng: -0.1240, r: 90, facts: [
    'Le 9 mai 1662, l’écrivain Samuel Pepys y a noté le premier spectacle de Punch (Guignol anglais) connu en Angleterre. Les artistes de rue y jouent toujours.',
    'Le nom vient de « Convent Garden » : c’était le potager de l’abbaye de Westminster.',
    'À Noël, la halle est décorée de boules géantes et d’un immense sapin.',
  ] },
  { id: 'somerset-house', name: 'Somerset House', area: 'Strand', lat: 51.5110, lng: -0.1172, r: 70, facts: [
    'Chaque hiver, sa cour néoclassique se transforme en patinoire.',
  ] },
  { id: 'leicester-square', name: 'Leicester Square', area: 'West End', lat: 51.5103, lng: -0.1301, r: 60, facts: [
    'C’est ici qu’ont lieu la plupart des avant-premières de films à Londres, tapis rouge compris.',
  ] },
  { id: 'chinatown', name: 'Chinatown', area: 'Soho', lat: 51.5115, lng: -0.1312, r: 50, facts: [
    'Les panneaux de rue y sont écrits en anglais et en chinois.',
  ] },
  { id: 'piccadilly', name: 'Piccadilly Circus', area: 'West End', lat: 51.5101, lng: -0.1342, r: 60, facts: [
    'La statue qu’on appelle « Eros » représente en réalité Antéros, son frère, dieu de l’amour partagé.',
    'Le nom vient des « piccadills », des cols à volants vendus au XVIIe siècle par un tailleur qui s’est enrichi et a bâti sa maison ici.',
  ] },
  { id: 'fortnum', name: 'Fortnum & Mason', area: 'Piccadilly', lat: 51.5086, lng: -0.1381, r: 40, facts: [
    'Fondée en 1707, l’épicerie affirme avoir inventé le Scotch egg en 1738 et avoir été la première à vendre les haricots Heinz au Royaume-Uni, en 1886.',
  ] },
  { id: 'regent-street', name: 'Regent Street', area: 'West End', lat: 51.5110, lng: -0.1375, r: 60, facts: [
    'La rue a été dessinée par l’architecte John Nash au début du XIXe siècle. Ses illuminations de Noël comptent parmi les plus célèbres de Londres.',
  ] },
  { id: 'hamleys', name: 'Hamleys', area: 'Regent Street', lat: 51.5127, lng: -0.1404, r: 35, facts: [
    'Fondé en 1760, Hamleys se présente comme le plus vieux magasin de jouets du monde. Il s’étend sur sept étages.',
  ] },
  { id: 'liberty', name: 'Liberty', area: 'Soho', lat: 51.5139, lng: -0.1400, r: 35, facts: [
    'Le bâtiment à colombages de 1924 a été construit avec le bois de deux anciens navires de guerre, le HMS Impregnable et le HMS Hindustan.',
  ] },
  { id: 'carnaby', name: 'Carnaby Street', area: 'Soho', lat: 51.5128, lng: -0.1388, r: 40, facts: [
    'Dans les années 60, c’était l’épicentre du « Swinging London », la mode des Mods et des Beatles.',
  ] },
  { id: 'oxford-circus', name: 'Oxford Street', area: 'West End', lat: 51.5152, lng: -0.1418, r: 70, facts: [
    'Oxford Street est souvent décrite comme la rue commerçante la plus fréquentée d’Europe, avec environ un demi-million de visiteurs par jour.',
  ] },
  // ── Bloomsbury / King's Cross ───────────────────────────
  { id: 'british-museum', name: 'British Museum', area: 'Bloomsbury', lat: 51.5194, lng: -0.1270, r: 110, facts: [
    'La tapisserie de Bayeux y est exposée : un prêt historique de la France. Elle n’était pas revenue en Angleterre depuis plus de 900 ans, alors qu’elle y a probablement été brodée, vers 1070.',
    'Ce n’est pas une tapisserie mais une broderie : des fils de laine sur une toile de lin d’environ 70 m de long et 50 cm de haut.',
    'Cherchez la comète de Halley : elle apparaît dans la broderie, passée au-dessus de l’Angleterre en avril 1066 et vue comme un mauvais présage pour le roi Harold.',
    'En échange, le British Museum prête à la Normandie des trésors comme celui de Sutton Hoo et les célèbres pièces d’échecs de Lewis.',
    'La pierre de Rosette, qui a permis à Champollion de déchiffrer les hiéroglyphes en 1822, est l’objet le plus visité du musée.',
    'Le toit de verre de la Great Court est composé de 3 312 vitres, toutes de formes différentes.',
    'Karl Marx a écrit une grande partie du « Capital » dans la salle de lecture du musée.',
  ] },
  { id: 'kings-cross', name: 'King’s Cross', area: 'King’s Cross', lat: 51.5320, lng: -0.1240, r: 80, facts: [
    'Dans le hall de la gare, un chariot à moitié enfoncé dans le mur marque le quai 9¾ de Harry Potter.',
  ] },
  { id: 'st-pancras', name: 'St Pancras', area: 'King’s Cross', lat: 51.5306, lng: -0.1253, r: 80, facts: [
    'Menacée de démolition dans les années 60, la gare a été sauvée notamment grâce au poète John Betjeman : sa statue regarde la verrière.',
    'Sous la grande horloge, la statue de 9 m « The Meeting Place » montre un couple qui s’enlace : un clin d’œil aux retrouvailles de l’Eurostar.',
  ] },
  { id: 'sherlock', name: '221B Baker Street', area: 'Marylebone', lat: 51.5238, lng: -0.1586, r: 40, facts: [
    'Quand Conan Doyle a écrit les aventures de Sherlock Holmes, le numéro 221 n’existait pas : Baker Street s’arrêtait bien avant.',
  ] },
  { id: 'tussauds', name: 'Madame Tussauds', area: 'Marylebone', lat: 51.5229, lng: -0.1551, r: 50, facts: [
    'Marie Tussaud était née à Strasbourg en 1761. Pendant la Révolution française, elle a moulé des masques mortuaires de guillotinés avant de s’installer à Londres.',
  ] },
  // ── Hyde Park / Kensington ──────────────────────────────
  { id: 'winter-wonderland', name: 'Winter Wonderland', area: 'Hyde Park', lat: 51.5070, lng: -0.1550, r: 260, facts: [
    'Depuis 2007, Winter Wonderland transforme chaque hiver un coin de Hyde Park en fête foraine de Noël : patinoire, grande roue, royaume de glace et marchés.',
    'Hyde Park était le terrain de chasse au cerf d’Henri VIII, qui l’avait pris aux moines de l’abbaye de Westminster en 1536.',
  ] },
  { id: 'hyde-park', name: 'Hyde Park', area: 'Hyde Park', lat: 51.5073, lng: -0.1657, r: 300, facts: [
    'En 1851, le parc a accueilli la Grande Exposition universelle dans le Crystal Palace, un palais de verre et de fonte de 564 m de long.',
    'Le lac de la Serpentine a été creusé en 1730 à la demande de la reine Caroline. Des nageurs s’y baignent même le jour de Noël.',
  ] },
  { id: 'speakers-corner', name: 'Speakers’ Corner', area: 'Hyde Park', lat: 51.5130, lng: -0.1592, r: 50, facts: [
    'N’importe qui peut monter sur une caisse et parler de n’importe quel sujet. Surtout animé le dimanche.',
  ] },
  { id: 'marble-arch', name: 'Marble Arch', area: 'Mayfair', lat: 51.5131, lng: -0.1589, r: 40, facts: [
    'Dessinée par John Nash comme entrée de Buckingham Palace, l’arche a été déplacée ici vers 1850. Tout près se trouvait le gibet de Tyburn, où l’on pendait les condamnés.',
  ] },
  { id: 'harrods', name: 'Harrods', area: 'Knightsbridge', lat: 51.4994, lng: -0.1632, r: 60, facts: [
    'En 1898, Harrods a installé le premier escalator d’Angleterre : on offrait un verre de brandy aux clients secoués par l’expérience.',
    'Le magasin vendait autrefois des animaux. En 1969, deux Australiens y ont acheté un lionceau, Christian, qu’ils ont élevé dans leur appartement de Chelsea.',
    'Sa devise : « Omnia Omnibus Ubique », tout pour tous, partout.',
  ] },
  { id: 'nhm', name: 'Natural History Museum', area: 'South Kensington', lat: 51.4967, lng: -0.1764, r: 90, facts: [
    'Sur la façade, les sculptures d’animaux vivants sont à l’ouest et celles d’espèces disparues à l’est.',
    'Le squelette de baleine bleue « Hope », suspendu dans le hall, a remplacé en 2017 le célèbre diplodocus « Dippy ».',
  ] },
  { id: 'va', name: 'Victoria & Albert Museum', area: 'South Kensington', lat: 51.4966, lng: -0.1722, r: 80, facts: [
    'Le V&A a été le premier musée au monde à ouvrir un restaurant. Ses salles décorées dans les années 1860 accueillent toujours le café.',
  ] },
  { id: 'royal-albert-hall', name: 'Royal Albert Hall', area: 'Kensington', lat: 51.5009, lng: -0.1774, r: 70, facts: [
    'Inaugurée par la reine Victoria en 1871, en mémoire de son mari Albert, elle a été financée en partie par les bénéfices de l’Exposition universelle de 1851.',
  ] },
  { id: 'kensington-palace', name: 'Kensington Palace', area: 'Kensington', lat: 51.5058, lng: -0.1877, r: 90, facts: [
    'La reine Victoria y est née et y a grandi. C’était aussi la résidence de la princesse Diana.',
  ] },
  // ── Plus loin ───────────────────────────────────────────
  { id: 'camden', name: 'Camden Market', area: 'Camden', lat: 51.5413, lng: -0.1466, r: 120, facts: [
    'Une statue d’Amy Winehouse, enfant du quartier, se trouve dans le Stables Market.',
  ] },
  { id: 'abbey-road', name: 'Abbey Road', area: 'St John’s Wood', lat: 51.5320, lng: -0.1773, r: 40, facts: [
    'Le passage piéton de la pochette des Beatles (1969) est classé monument historique depuis 2010.',
  ] },
  { id: 'portobello', name: 'Portobello Road', area: 'Notting Hill', lat: 51.5152, lng: -0.2050, r: 120, facts: [
    'Le marché d’antiquités du samedi est l’un des plus grands du monde. La célèbre porte bleue du film « Coup de foudre à Notting Hill » est tout près.',
  ] },
  { id: 'battersea', name: 'Battersea Power Station', area: 'Battersea', lat: 51.4820, lng: -0.1446, r: 120, facts: [
    'Aussi dessinée par Giles Gilbert Scott. En 1976, le cochon gonflable de la pochette de Pink Floyd « Animals » s’est détaché pendant la séance photo et a dérivé jusqu’au Kent.',
  ] },
  { id: 'greenwich', name: 'Observatoire de Greenwich', area: 'Greenwich', lat: 51.4769, lng: -0.0005, r: 120, facts: [
    'On peut poser un pied de chaque côté du méridien de Greenwich, la longitude 0°.',
    'Depuis 1833, une boule rouge tombe chaque jour à 13 h précises au sommet de l’observatoire pour que les navires sur la Tamise règlent leurs horloges.',
  ] },
  { id: 'cutty-sark', name: 'Cutty Sark', area: 'Greenwich', lat: 51.4827, lng: -0.0096, r: 60, facts: [
    'Ce clipper de 1869 transportait du thé depuis la Chine ; il était l’un des voiliers les plus rapides de son époque.',
  ] },
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);
