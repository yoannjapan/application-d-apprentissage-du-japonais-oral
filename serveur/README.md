# Le serveur des notifications

Un petit programme Cloudflare Workers. Toutes les 5 minutes, il envoie les rappels dont l'heure est venue.

- `src/index.js` : inscriptions et envois.
- `src/messages.js` : les messages et leur rythme.
- `src/push.js` : le chiffrement.

**Aucun secret à copier** : le serveur crée ses clés au premier démarrage et les garde chez Cloudflare.
Ne supprime pas le Worker : tout le monde devrait se réabonner.

## Le mettre en ligne

Cloudflare est relié à ce dépôt. Réglages : branche `main`, dossier (« Path » ou « Root directory ») `serveur`, commande de déploiement `npx wrangler deploy`.
Chaque envoi sur `main` le met à jour.

## Envoyer une annonce

Le fichier `annonces.json`, à la racine du dépôt, est une liste. `build.sh` le copie dans l'app :
`[{ "id": "2027-01-lecon5", "texte": "…", "debut": "2027-01-05", "fin": "2027-01-31" }]`.

- **Toujours signée « Yoann Sensei 🎌 »** : ne pas mettre de titre, le serveur l'ajoute.
- Chaque personne la reçoit une fois, à son heure, entre « debut » et « fin » compris.
- Avec `"ouvre": "vote"`, toucher la notification montre la fenêtre du sondage.
- Avec `"maintenant": true`, elle part tout de suite (entre 8 h et 21 h chez la personne) et remplace le rappel du jour. Toujours mettre « debut » et « fin ».

## Ce qui est gardé

L'adresse technique d'envoi et ses clés, l'heure, le décalage horaire, le rythme, le choix des annonces, le dernier jour d'activité et la série. Ni nom, ni e-mail. Tout est effacé quand la personne arrête les rappels.

Pour « Ça m'intéresse » (vrais professeurs) : un numéro tiré au hasard, effacé si la personne change d'avis.
Les totaux s'affichent à l'adresse du serveur : `abonnes` et `interesses`.

## Le compteur anonyme

L'app envoie « une ouverture de plus », une fois par jour, et « une leçon terminée ». Elle dit elle-même si c'est sa première ouverture de la semaine, du mois, ou de toujours. Le serveur ne garde que des totaux par jour : aucun numéro, aucune adresse. On peut refuser dans les réglages de l'app.

Les chiffres se lisent sur `/chiffres`, ou dans l’app en touchant cinq fois le logo 話そう. Toujours avec un code. Dans Cloudflare : Workers, le projet, Settings, Variables and Secrets, Add, type **Secret**, nom `CODE`, 8 caractères au moins. Ne jamais l'écrire dans ce dépôt.

## Tester

`npm install`, puis `npm test`.
