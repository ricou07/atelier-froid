# L'atelier Froid du Lycée Marc Seguin

Fiches animées et commentées pour les élèves : https://ricou07.github.io/atelier-froid/

- `fiches.js` : liste des thèmes et des fiches affichées sur l'accueil. Un thème avec `"partie": "simulation"` va dans la partie « Simulation », les autres dans « Cours ». Un nouveau simulateur prend `"theme": "interventions"` (pose des manos, mise en service, récupération) ou `"theme": "depannage"` (frigorifique et électrique). L’adresse `#simulateur`, celle du QR code « Tous les simulateurs », montre les deux.
- `<id>/index.html` : une fiche (page générée par `sources/<id>/build.py`, voix edge-tts `fr-FR-HenriNeural`).
- `symboles-frigorifiques/` : page, affiche A3 et fiche A4, toutes générées par `sources/symboles-frigorifiques/build.py`. Dans `fiches.js`, une fiche sans vidéo prend `"type": "affiche"` et n’a pas d’`etapes`.
- `outils/qr.py` : régénère les QR codes de `qr/` (accueil + une par fiche).
- `imprimer-qr.html` : planche de QR codes à imprimer.

## Version ordinateur

Même adresse que la version téléphone, elle s'active toute seule sur un écran large (1000 px et plus).

- `assets/ordinateur.js` + `ordinateur.css` : fiches vidéo. Le reel vertical est découpé : schéma en grand à gauche, titre, étapes et dialogue à droite.
- `outils/fiche_video.py` repère les zones de la vidéo tout seul (`ECRAN` dans la page). Pour une mise en page différente, les donner dans `sources/<id>/fiche.json`, clé `ecran` (exemple : `cycle-frigorifique`).
- `assets/ordinateur-extrudeur.css` : la fiche extrudeur, qui n'est pas une vidéo.
- Accueil : bloc `@media` à la fin du style de `index.html`.

## Vidéo de présentation (accueil)

`assets/presentation.mp4`, `.jpg` (image du bouton) et `.vtt` (sous-titres). Elle est chargée seulement au clic. Montage des 5 plans Google Flow : `monter.py`, dans `Ai video Editor/reel_manifold/presentation_site`.

## Simulateur des manomètres

`simulateur-manometres/` : page écrite à la main (pas de `build.py`).

- `moteur.js` : pressions, erreurs, note et consignes. Le barème, les pressions et les durées sont regroupés en haut du fichier.
- `scene.js` : dessin. `app.js` : gestes, outils, bilan. `sons.js` : bruitages.
- Tests : `node --test sources/simulateur-manometres/moteur.test.js`. Les relancer après chaque réglage.
- Lien direct vers un exercice : `simulateur-manometres/?exercice=depose` (`pose`, `depose` ou `tout`).

## Simulateur des vannes Rotalock

`simulateur-rotalock/` : même principe, avec la méthode des fiches `manifold-rotalock` (7 étapes) et `debranchement-rotalock` (8 étapes).

- `moteur.js`, `scene.js`, `app.js`, `style.css` lui sont propres. Barème, pressions et durées en haut de `moteur.js`.
- Il reprend `style.css`, `sons.js` et les pièces communes de `scene.js` dans `simulateur-manometres/` : après un changement là-bas, vérifier les deux.
- Tests : `node --test sources/simulateur-rotalock/moteur.test.js`. `robot.js` (même dossier) joue une partie guidée dans le navigateur.
- Lien direct : `simulateur-rotalock/?exercice=depose` (`pose`, `depose` ou `tout`).

## Simulateur de mise en service

`simulateur-mise-en-service/` : les 10 étapes de la fiche `mise-en-service-clim`, en deux parties ou à la suite.

- `moteur.js` : température de référence, pression d’essai, barème et durées sont regroupés en haut du fichier.
- Il reprend `style.css`, `sons.js` et les pièces communes de `scene.js` dans `simulateur-manometres/`.
- Tests : `node --test sources/simulateur-mise-en-service/moteur.test.js`. `robot.js` (même dossier) joue une partie guidée dans le navigateur.
- Lien direct : `simulateur-mise-en-service/?exercice=service` (`vide`, `service` ou `tout`).

## Simulateurs de récupération du fluide

`simulateur-recuperation-clim/` (R32, fiche `recuperation-fluide`, 7 étapes) et `simulateur-recuperation-rotalock/` (R134a, fiche `recuperation-rotalock`, 8 étapes) : deux entrées très courtes vers le même code, dans `simulateur-recuperation/`.

- `moteur.js` : charges, pressions, erreurs, note et consignes. Tout est regroupé en haut du fichier.
- `scene.js` : dessin des deux installations et façade de la station. `app.js` : gestes, fenêtres, bilan.
- Ils reprennent `style.css`, `sons.js` et les pièces communes de `scene.js` dans `simulateur-manometres/`.
- Tests : `node --test sources/simulateur-recuperation/moteur.test.js`. `robot.js` (même dossier) joue une partie guidée dans le navigateur.

## Simulateur de dépannage

`simulateur-depannage/` : chambre froide positive en pump down, avec son armoire électrique, 24 pannes et un fonctionnement normal. Cinq fluides au choix : R134a, R513A, R448A, R449A, R404A.

- `elec.js` : tous les fils, contacts et récepteurs, calculés en 50 Hz (tension, intensité, P, Q, S, ohms). Le câblage est la liste `FILS` en haut du fichier.
- `froid.js` : cycle frigorifique (pressions, débits, températures). `fluides.js` : pressions de bulle et de rosée, écrites par `py -3.14 sources/simulateur-depannage/fluides.py` (CoolProp). BP lue sur la rosée, HP sur la bulle.
- `procedures.js` : étapes de la pose et de la dépose des manos, de la récupération et de la charge en accéléré, avec leurs textes. Toute pièce du circuit changée passe par là.
- `pannes.js` : les 24 pannes, avec l’appel du client, les indices et la réparation. C’est aussi le corrigé du professeur.
- `moteur.js` : barème, réglages des pressostats (donnés au R134a, convertis pour les autres fluides) et du thermostat, règles de sécurité, déroulement des étapes.
- `scene.js`, `schemas.js` : dessins. Façades d’après les appareils du professeur : Vario (Q1), LS1D32 (Q2), STI (F2), LC1D09 (KM1) et LRD10 embroché dessous (F1). Câblage : phase en noir, neutre en bleu, commande en rouge ; tout monte et descend par la goulotte centrale, et les fils de 14 et A2 de KM1 passent sous le cache de F1. `app.js` : appareils, fiches, carnet, bilan.
- Il reprend `style.css`, `sons.js` et les dégradés de `scene.js` dans `simulateur-manometres/`.
- Tests : `node --test sources/simulateur-depannage/moteur.test.js`. `robot.js` (même dossier) répare les 24 pannes et joue le fonctionnement normal dans le navigateur.
- Lien direct : `simulateur-depannage/?panne=7&mode=evaluation&fluide=R448A` (`1` à `24`, `hasard`, `frigo`, `elec`, ou `aucune` pour le fonctionnement normal).

## Simulateur de centrale de traitement d’air

`simulateur-cta/` : caisson de mélange, préfiltre G4 et filtre F7, batterie froide à détente directe, humidificateur à vapeur, batterie chaude, ventilateurs. L’élève mesure V, Ts et HR à l’anémomètre à fil chaud, puis calcule S et qv.

- `moteur.js` : air humide à 100 000 Pa (notations du cours), centrale, anémomètre, vérification des réponses, note. Plaques signalétiques (`PLAQUE`), réglages et situations sont en haut du fichier.
- `scene.js` : dessin en coupe et section du conduit. `app.js` : réglages, sonde, carnet, corrigé, exercice sur 20.
- Il reprend `style.css`, `sons.js` et les dégradés de `scene.js` dans `simulateur-manometres/`.
- Tests : `node --test sources/simulateur-cta/moteur.test.js`. `robot.js` (même dossier) joue un exercice complet dans le navigateur.
- En mode libre, la pièce évolue avec l’air soufflé (`evoluer`, `equilibre` ; volume, pertes et inertie dans `PLAQUE.piece`). Dans l’exercice noté, elle reste fixe. Les réglages `horsLien` ne sont pas dans le lien : ne pas changer `ORDRE`, des liens existent déjà.
- Lien pour les élèves : bouton « Lien pour mes élèves », qui donne `simulateur-cta/?ex=…` avec les réglages affichés, bloqués.
