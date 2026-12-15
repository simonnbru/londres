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
- Billets : envoyer les PDF/captures à Claude, qui les range dans la table `londres_tickets` (une ligne par événement et par personne : `type` = `qr` avec le texte du QR code, ou `image` avec l'URL de la capture). Ils ne vont jamais dans le dépôt, qui est public.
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


## Nouveautés 1.4

- **Traducteur dans l'app** (Guide › Anglais, en haut) : français → anglais ou anglais → français (bouton bleu pour inverser). « Écouter » lit la traduction, « Montrer » l'affiche en très grand pour la montrer à quelqu'un, « Copier » la colle où on veut. Les 20 dernières traductions restent disponibles, même sans réseau.
- Traduction par DeepL dès que la clé est installée sur le serveur (`supabase secrets set DEEPL_KEY=…`), sinon par le service gratuit MyMemory.
- British Museum : entrée à 11h10 dans le programme.

## Nouveautés 1.3 (15 décembre)
- **Météo** (Open-Meteo) sur l'écran Jour et dans le programme.
- **Audioguide du British Museum** (3 min, voix française générée avec Piper, texte dans `js/audio-data.js`, mp3 dans `audio/`).
- **Flash** : une photo + un selfie par jour, à une heure surprise différente pour chacun. Serveur : `supabase/flash.sql` (tables `londres_push`, `londres_reals`, tâche pg_cron) et la fonction `supabase/functions/londres-push` (clés VAPID et secret dans `~/.config/londres-app/secrets.env`).
- **Wrapped** : le bilan du voyage en stories, à partir du lundi 21 à 17h (`#/wrapped`).
- Retour au même endroit quand on ferme un billet ou l'adresse.
