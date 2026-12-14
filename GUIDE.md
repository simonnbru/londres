# Londres en famille : guide

Lien de l'app : https://simonnbru.github.io/londres/

Web-app installable sur iPhone (PWA). Pas besoin d'App Store : on ouvre un lien dans Safari, puis on l'ajoute à l'écran d'accueil.

## Installer sur un iPhone (Marc, Françoise, Léa, Simon)
1. Ouvrir le lien de l'app dans **Safari** (pas Chrome ni WhatsApp : copier le lien dans Safari).
2. Bouton **Partager**, puis **Sur l'écran d'accueil**, puis **Ajouter**.
3. Ouvrir l'icône **Londres**, taper le **code famille** (envoyé à part, jamais publié), choisir son prénom et ajouter une photo si on veut.
4. Accepter la **localisation** quand l'app la demande.

> Important : il faut faire le choix du prénom **dans l'app installée**, pas dans Safari. Ce sont deux espaces séparés sur iPhone.

## Ce qui marche sans réseau
Le programme, les billets, les anecdotes, le suivi GPS, les photos et le récap fonctionnent hors-ligne.
Les messages et les photos partagées attendent dans une boîte d'envoi et partent dès que la 4G/5G ou le wifi revient.
Les quartiers déjà affichés sur la carte restent visibles sans réseau.

## Limites d'iOS à connaître
- **GPS** : iOS ne laisse pas une web-app suivre la position quand elle est fermée. Le tracé est précis quand l'app est ouverte (option « garder l'écran allumé » dans le profil). Sinon, la position est notée à chaque réouverture de l'app, à chaque photo et à chaque « J'y suis ».
- **Pas** : une web-app n'a pas accès à l'app Santé. Les pas sont estimés à partir de la distance à pied (le métro, le bus et le taxi sont exclus). Pour le chiffre exact : Carte, puis « Corriger mes pas avec l'app Santé ».

## Modifier le programme et ajouter les billets
- Programme : `js/program.js` (heures, lieux, notes, `tbc: true` = à confirmer).
- Billets : `TICKETS` dans `js/program.js`, par événement et par personne :
  ```js
  'sky-garden': {
    simon: { type: 'qr', value: 'TEXTE-DU-QR-CODE', label: 'Réf. ABC123' },
    marc:  { type: 'image', value: 'tickets/sky-garden-marc.png' },
  },
  ```
  `qr` redessine le QR code en net (le mieux pour le scan). `image` affiche une capture du billet (PNG/JPG dans `tickets/`).
- Prénoms et couleurs : `js/config.js`.
- Après chaque modification : `node tools/stamp.mjs`, puis `git commit` et `git push` (GitHub Pages republie en 1 minute). Les téléphones se mettent à jour tout seuls à la prochaine ouverture avec du réseau.

## Serveur (discussion, photos partagées, tracés de la famille, billets)
Les données sont dans le projet Supabase « simonnbru's Project », dans des tables isolées `londres_*` et l'espace de stockage `londres-photos`.
Tout est protégé par le code famille (stocké hors du dépôt, dans `~/.config/londres-app/secrets.env`).
Les billets vont dans la table `londres_tickets` (pas dans le code, qui est public).
Après le voyage, `supabase/cleanup.sql` supprime tout.

## Tester en local
```bash
cd ~/londres-app && python3 -m http.server 8765
```
Puis ouvrir http://localhost:8765
