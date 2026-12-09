// Liste des thèmes et des fiches du site.
// Pour ajouter une fiche : un objet de plus dans "fiches" (le dossier porte le même nom que "id").
// Ce bloc est aussi lu par outils/qr.py : il doit rester du JSON valide entre les deux accolades.
const SITE = {
  "url": "https://ricou07.github.io/atelier-froid/",
  "themes": [
    {"id": "cuivre", "nom": "Façonnage cuivre", "texte": "Couper, cintrer, évaser, piquer et braser le tube cuivre."},
    {"id": "frigo", "nom": "Les systèmes frigorifiques", "texte": "Manifold, tirage au vide, charge, mise en service et dépannage."},
    {"id": "elec", "nom": "Électricité industrielle", "texte": "Schémas, câblage, appareillage et mesures sur les installations."}
  ],
  "fiches": [
    {
      "id": "extrudeur-virax",
      "theme": "cuivre",
      "titre": "Piqué-tiré avec l’extrudeur Virax",
      "resume": "Piquer une branche sur un tube principal, sans raccord en té.",
      "etapes": 6,
      "vignette": "assets/vignettes/extrudeur-virax.png",
      "mots": "extrudeur virax 2527 piqué tiré piquage collet branche foret recuit brasure"
    },
    {
      "id": "manifold-climatiseur",
      "theme": "frigo",
      "titre": "Brancher le manifold sur un climatiseur",
      "resume": "Connecteur rapide à robinet, tirage au vide des flexibles, lecture de la pression.",
      "etapes": 5,
      "vignette": "assets/vignettes/manifold-climatiseur.png",
      "mots": "manifold manomètre manos climatiseur clim pompe à chaleur split connecteur rapide robinet prise de pression 5/16 flexible vanne tirage au vide pompe à vide air piégé R32 BP HP"
    },
    {
      "id": "debranchement-climatiseur",
      "theme": "frigo",
      "titre": "Débrancher les manifolds d'un climatiseur",
      "resume": "Pump down en mode froid, sans perte de fluide, puis recherche de fuite.",
      "etapes": 6,
      "vignette": "assets/vignettes/debranchement-climatiseur.png",
      "mots": "débrancher débranchement manifold manifolds manomètre manos climatiseur clim pompe à chaleur PAC split pump down mode froid vanne liquide petit diamètre clé 6 pans 0 bar connecteur rapide robinet bouchon fuite détecteur"
    },
    {
      "id": "manifold-rotalock",
      "theme": "frigo",
      "titre": "Brancher les manos sur vannes Rotalock",
      "resume": "Installation industrielle : tiges en arrière, flexibles à vanne, tirage au vide, lecture BP / HP.",
      "etapes": 7,
      "vignette": "assets/vignettes/manifold-rotalock.png",
      "mots": "manifold manomètre manos rotalock vanne de service tige contre-siège siège arrière clé à cliquet flexible tirage au vide bouteille de stockage compresseur BP HP"
    },
    {
      "id": "debranchement-rotalock",
      "theme": "frigo",
      "titre": "Débrancher les manos sur vannes Rotalock",
      "resume": "Pump down, contacteur forcé, Rotalock en arrière toute, débranchement et recherche de fuite.",
      "etapes": 8,
      "vignette": "assets/vignettes/debranchement-rotalock.png",
      "mots": "débrancher débranchement manifold manomètre manos rotalock pump down pressostat BP contacteur tournevis siège avant arrière toute bouteille de stockage fuite détecteur bouchon plastique"
    }
  ]
};
