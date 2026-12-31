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

Mettre un fichier `annonces.json` à la racine de l'app en ligne :
`{ "id": "2027-01-lecon5", "titre": "…", "texte": "…", "debut": "2027-01-05", "fin": "2027-01-31" }`.
Chaque personne la reçoit une fois, à son heure, entre « debut » et « fin » compris (facultatifs).
Le fichier `annonces.json` à la racine du dépôt est copié dans l'app par `build.sh`.

## Ce qui est gardé

L'adresse technique d'envoi et ses clés, l'heure, le décalage horaire, le rythme, le choix des annonces, le dernier jour d'activité et la série. Ni nom, ni e-mail. Tout est effacé quand la personne arrête les rappels.

## Tester

`npm install`, puis `npm test`.
