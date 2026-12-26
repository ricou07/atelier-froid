# L'atelier Froid du Lycée Marc Seguin

Fiches animées et commentées pour les élèves : https://ricou07.github.io/atelier-froid/

- `fiches.js` : liste des thèmes et des fiches affichées sur l'accueil.
- `<id>/index.html` : une fiche (page générée par `sources/<id>/build.py`, voix edge-tts `fr-FR-HenriNeural`).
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
