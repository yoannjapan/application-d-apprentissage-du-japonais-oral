# application-d-apprentissage-du-japonais-oral

**Hanasō (話そう)** : une application pour apprendre le japonais oral, en français, avec une lecture facilitée.

## Les fichiers

- `index.html` : toute l'application (React, Tailwind, Lucide). Un double-clic suffit pour l'ouvrir, avec internet.
- `build.sh` : fabrique la version installable sur téléphone, dans `hanaso-github/`.
- `build_github.py` et `icon.cjs` : utilisés par `build.sh`.
- `tests/` : les tests automatiques.
- `versions/` : les deux versions précédentes.

## Fabriquer la version téléphone

```sh
./build.sh
```

Le dossier `hanaso-github/` contient alors le site complet. Il s'ouvre sans internet après la première visite.

## Mettre en ligne

La branche `gh-pages` contient seulement le site fabriqué. Dans GitHub : **Settings**, **Pages**, **Deploy from a branch**, `gh-pages`, `/ (root)`.

## Lancer les tests

À lancer depuis ce dossier, après `npm ci`. Il faut Playwright avec Chromium.

```sh
mkdir -p captures
for i in 1 2 3 4 5 6 7 8; do node tests/test.cjs captures $i; done
node tests/persist.cjs
node tests/pwa.cjs captures   # après ./build.sh
```

## Prévu pour la prochaine mise à jour

- Tracer les kana au doigt.

## Les bases

`BASES` (`index.html`) contient dix étapes : premiers mots, sons, écritures, ordre des mots, particules, verbes, politesse. `UTILES` dit quelles bases chaque leçon fait utiliser, `BUTS` donne son but.
La première réponse de `o` est la bonne ; l'app mélange. Test : `node tests/bases.cjs captures`, après `./build.sh`.

La mention « Bêta » : chercher `data-beta` et `BETA`.

## Les exercices compacts

En plein écran (`.plein`), chaque exercice tient sur un écran de téléphone, sans défiler. Le bouton principal reste en bas (`.actions`), les explications s'ouvrent par-dessus (`.feuille`).
Après un changement de texte ou d'exercice : `node tests/compact.cjs captures`, après `./build.sh`. Avec le texte agrandi, on défile encore, mais les boutons du bas restent visibles.

## Ouvrir de nouvelles leçons

Les leçons 5 à 14 sont écrites dans `SUITE` (`index.html`). Les leçons 5 à 8 sont ouvertes, les autres fermées. Dans « Mes progrès », on voit seulement leur nom, sous « Bientôt ».

1. Dans `index.html`, augmenter `OUVERTES` (aujourd’hui 8 ; 14 = toutes).
2. Refaire les voix japonaises et françaises (voir plus bas).
3. `./build.sh`, puis tous les tests. `node tests/suite.cjs captures` vérifie le contenu des 14 leçons, même fermées.

## Le jeu « Pluie de sakura »
**Caché pour l’instant.** Pour l’ouvrir à tout le monde : `JEU_OUVERT = true` dans `index.html`. Pour y jouer en secret : toucher cinq fois le mot « Bêta », en haut de l’app.
Sur le Parcours. Trois temps : découvrir quatre mots, attraper les bonnes fleurs, retrouver les mots.
Une erreur ne coûte rien. Trois parties par jour donnent des sakura, ensuite on joue pour apprendre.
Les sakura ouvrent quatre cadeaux : 30, 120, 250 et 500.
Pour ajouter des mots : la liste `THEMES` dans `index.html`, puis refaire les voix (les listes `voix/liste*.cjs` les prennent toutes seules).
Test : `node tests/jeu.cjs captures`.

## Sans internet

L'app, les voix japonaises et la voix du professeur choisi se gardent seules sur le téléphone. « Tout télécharger » (réglages, et fenêtre montrée une fois) ajoute l'oreille du micro, puis vérifie que rien ne manque (`manqueHL`).
Test, réseau coupé : `node tests/horsligne.cjs captures`, après `./build.sh`.

## Les voix

Les phrases japonaises sont enregistrées : **VOICEVOX:冥鳴ひまり** (Yumi) et **VOICEVOX:玄野武宏** (Ken).
Un texte sans enregistrement est lu par la voix du téléphone. Après un changement de phrase dans `index.html` :

1. `node voix/liste.cjs liste.json` dresse la liste des phrases.
2. `python voix/voix.py <dossier VOICEVOX> liste.json verifier` compare les lectures aux furigana.
3. La même commande sans `verifier` fabrique les sons (plusieurs minutes).

`voix/corrections.json` impose une lecture, `voix/accents.json` impose une mélodie. Test : `node tests/voix.cjs captures`, après `./build.sh`.

### Le son de démarrage

`python voix/depart.py <dossier VOICEVOX>` crée `voix/depart.mp3`, à remettre en base64 dans `DEPART` (`index.html`). Sur iPhone, un son n'est permis qu'après un toucher : d'où le bouton « C'est parti ! ».

### Les professeurs (voix françaises)

Au premier lancement, on choisit **Siwis**, **Jessica**, **Pierre** ou la voix du téléphone. Seule la voix choisie est téléchargée.

1. `node voix/liste-fr.cjs liste-fr.json` dresse la liste des phrases.
2. `python voix/profs.py <dossier> liste-fr.json siwis` (puis `jessica`, `pierre`) fabrique les sons.
3. La même commande suivie d'un nombre de secondes les fait écouter par Whisper et refait les phrases peu claires.
4. `python voix/profs.py <dossier> liste-fr.json assembler` crée les fichiers de l'app.

Test : `node tests/profs.cjs captures`, après `./build.sh`. Avant de vendre l'app, lire la note sur Jessica et Pierre dans `LICENCES-TIERCES.txt`.

## Droits d'auteur

© 2026 YoannJapan. Tous droits réservés. Copie, modification et réutilisation interdites sans accord écrit : voir `LICENSE`.
Les outils et polices de tiers gardent leurs licences : voir `LICENCES-TIERCES.txt`.

## Le site de présentation

- Texte et style : `site/modele.html`. Dessins, captures et sons viennent de l'app.
- Le fabriquer : `./build.sh`, puis `node site/faire.cjs`. Résultat dans `hanaso-site/`.
- Le vérifier : `node tests/site.cjs captures`.
- Inscriptions : mettre l'adresse du formulaire Brevo dans `INSCRIPTION`. Tant qu'elle est vide, l'inscription est fermée.
- Il lui faut sa propre adresse : le mode hors ligne de l'app s'étend à tout son dossier.

## La vidéo de présentation

`video/hanaso-30s.mp4` : 30 secondes, verticale. Pour la refaire : `./build.sh`, `node site/faire.cjs`, `python video/voix.py <dossier contenant ko/>` (musique), `python video/voix2.py` (voix française, Supertonic 3), puis `node video/faire.cjs <travail> - <dossier de la voix> <vidéo>`.

`video/hanaso-teaser-15s.mp4` : 15 secondes, verticale, sans paroles. Musique trap japonaise entièrement calculée, sans extrait. Pour la refaire : `./build.sh`, `python video/teaser-musique.py`, `node video/teaser-captures.cjs <captures>`, puis `node video/teaser.cjs <captures> <travail>`. Avec `BIENTOT=1` devant : `video/hanaso-teaser-bientot.mp4`, qui finit par « Ça arrive bientôt ». Avec `SUIVRE=1` (et `python video/teaser-musique.py suivre`) : `video/hanaso-teaser-suivre.mp4`, 18 secondes, qui invite à suivre @yoannjapan. Avec `BETA=1` : `video/hanaso-beta.mp4`, 18 secondes, l'appel à rejoindre la bêta (même musique que `SUIVRE`).

`video/mot-*.mp4` : « Le mot du jour », 17 secondes. Un mot = un fichier `video/mots/<mot>.json` ; puis `python video/mot-son.py <dossier VOICEVOX> <travail> <mot>` et `node video/mot.cjs <travail> <mot>`. Les voix demandent la mention VOICEVOX, affichée à la fin.

## Application Android (APK)

Le dossier `android/` contient une petite application qui ouvre Hanasō depuis le site : les mises à jour du site arrivent donc toutes seules, sans refaire l’APK. Il faut Java 17 ou plus, Gradle 8.14 et le SDK Android 35.

`cd android && HANASO_CLE=<hanaso.keystore> HANASO_MDP=<mot de passe> gradle :app:testDebugUnitTest :app:assembleRelease`

L’APK arrive dans `android/app/build/outputs/apk/release/`. La clé de signature ne doit jamais entrer dans ce dépôt, qui est public. Pour une nouvelle version, garder la même clé et augmenter `versionCode`.

## Page d’installation

`installer/index.html` : un seul lien à partager, `…/installer/`. Elle reconnaît l’iPhone, Android et les navigateurs d’Instagram ou TikTok. Test : `node tests/installer.cjs`. Après un nouvel APK signé, le copier dans `installer/Hanaso.apk`.
