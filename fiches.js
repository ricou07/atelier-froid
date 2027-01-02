// Liste des thèmes et des fiches du site.
// Pour ajouter une fiche : un objet de plus dans "fiches" (le dossier porte le même nom que "id").
// Ce bloc est aussi lu par outils/qr.py : il doit rester du JSON valide entre les deux accolades.
const SITE = {
  "url": "https://ricou07.github.io/atelier-froid/",
  "themes": [
    {"id": "cuivre", "nom": "Façonnage cuivre", "texte": "Couper, cintrer, évaser, piquer et braser le tube cuivre."},
    {"id": "frigo", "nom": "Les systèmes frigorifiques", "texte": "Manifold, tirage au vide, charge, mise en service et dépannage."},
    {"id": "elec", "nom": "Électricité industrielle", "texte": "Schémas, câblage, appareillage et mesures sur les installations."},
    {"id": "interventions", "partie": "simulation", "nom": "Interventions sur les systèmes frigorifiques", "texte": "Poser et déposer les manos, mettre en service, récupérer le fluide, mesurer l’air d’une centrale : pour s’entraîner ou noté sur 20."},
    {"id": "depannage", "partie": "simulation", "nom": "Dépannage frigorifique et électrique", "texte": "Mesurer, chercher et réparer la panne, sur l’installation et dans l’armoire électrique : en mode guidé ou noté sur 20."}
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
      "id": "coupe-tube",
      "theme": "cuivre",
      "titre": "Couper un tube au coupe-tube",
      "resume": "Tracer, placer, serrer doucement, tourner et ébavurer pour une coupe nette.",
      "etapes": 5,
      "vignette": "assets/vignettes/coupe-tube.png",
      "mots": "coupe-tube couper coupe tube cuivre molette rouleaux pommeau quart de tour ébavurer ébavureur bavure copeaux limaille collet battu emboîture crayon traçage équerre"
    },
    {
      "id": "pince-emboiture",
      "theme": "cuivre",
      "titre": "La pince à emboîture",
      "resume": "Recuire, monter la bonne tête, puis agrandir le bout d’un tube pour l’emboîter.",
      "etapes": 4,
      "vignette": "assets/vignettes/pince-emboiture.png",
      "mots": "pince à emboîture virax expandeur emboîture manchon agrandir évaser tête expansible cône segments ébavurer recuire recuit chalumeau rouge sombre eau coupe-tube butée brasure tube cuivre"
    },
    {
      "id": "collet-battu",
      "theme": "cuivre",
      "titre": "Le collet battu à la matrice",
      "resume": "Écrou enfilé, tube recuit, évaser à la toupie puis aplatir au marteau, bien à plat.",
      "etapes": 5,
      "vignette": "assets/vignettes/collet-battu.png",
      "mots": "collet battu matrice toupie marteau écrou 15x21 raccord robinet joint dépassement côté évasé côté plat évaser aplatir recuire recuit chalumeau rouge sombre eau étau ébavurer tube cuivre"
    },
    {
      "id": "brasage-frigo-azote",
      "theme": "cuivre",
      "titre": "Braser des tubes frigorifiques (sous flux d’azote)",
      "resume": "Au chalumeau OA : nettoyer, passer l’azote, régler la flamme, chauffer et apporter la baguette à l’argent.",
      "etapes": 6,
      "vignette": "assets/vignettes/brasage-frigo-azote.png",
      "mots": "brasage brasure braser souder soudure chalumeau oxyacétylénique OA oxygène acétylène détendeur flamme neutre dard baguette argent capillarité flux d'azote frigorifique frigo 0,3 bar 1,5 bar 0,5 bar calamine emboîture tampon abrasif rouge sombre cordon anti-retour pare-flammes allume-gaz tube cuivre"
    },
    {
      "id": "brasage-sanitaire",
      "theme": "cuivre",
      "titre": "Braser des tubes sanitaires",
      "resume": "Au chalumeau OA, sans azote : nettoyer, régler la flamme, chauffer, braser et refroidir.",
      "etapes": 5,
      "vignette": "assets/vignettes/brasage-sanitaire.png",
      "mots": "brasage brasure braser souder soudure sanitaire plomberie eau chalumeau oxyacétylénique OA oxygène acétylène flamme neutre dard baguette cuivre-phosphore décapant capillarité emboîture tampon abrasif rouge sombre cordon refroidir tremper bac pince allume-gaz tube cuivre 1,5 bar 0,5 bar"
    },
    {
      "id": "longueur-developpee",
      "theme": "cuivre",
      "titre": "La longueur développée",
      "resume": "Calculer la longueur de tube à couper pour un seul cintrage à 90°.",
      "etapes": 5,
      "vignette": "assets/vignettes/longueur-developpee.png",
      "mots": "longueur développée cintrage 90° cintreuse tube cuivre rayon de cintrage RC 1,57 cote a cote b axe à axe quart de cercle périmètre pi calcul coupe débit"
    },
    {
      "id": "cintreuse-etabli",
      "theme": "cuivre",
      "titre": "La cintreuse d’établi",
      "resume": "Monter la cintreuse sur l’étau, placer le tube et cintrer à 90°.",
      "etapes": 6,
      "vignette": "assets/vignettes/cintreuse-etabli.png",
      "mots": "cintreuse d'établi virax 2502 cintrer cintrage 90° étau parallèle bossages mors forme glissière gorge coulisseau rouleaux vis d'avance pivot levier plat crochet pommeau zéro trait recuit équerre retour élastique"
    },
    {
      "id": "baionnette",
      "theme": "cuivre",
      "titre": "La baïonnette",
      "resume": "Décaler un tube Ø12 à la cintreuse d’établi : deux cintrages à 45° et un demi-tour.",
      "etapes": 7,
      "vignette": "assets/vignettes/baionnette.png",
      "mots": "baïonnette baionnette déport décalage décaler dévoiement cintrage 45° cintreuse d'établi cintrer tube cuivre 12 demi-tour 180° écart entre les traits 1,4 traçage T1 T2 zéro crochet pommeau vis d'avance levier recuit ébavurer retour élastique parallèle vrillé"
    },
    {
      "id": "chapeau-gendarme",
      "theme": "cuivre",
      "titre": "Le chapeau de gendarme",
      "resume": "Passer un tube cuivre par-dessus un tuyau : cote X, recuit, traçage et cintrage.",
      "etapes": 8,
      "vignette": "assets/vignettes/chapeau-gendarme.png",
      "mots": "chapeau de gendarme cintrage cintreuse cintrer tube cuivre obstacle tuyau PVC cote X recuit chalumeau traçage axe T1 T2 forme crochet zéro"
    },
    {
      "id": "cycle-frigorifique",
      "theme": "frigo",
      "titre": "Le cycle frigorifique",
      "resume": "Jean-Baptiste et M. Duranton expliquent d’où vient le froid, en moins d’une minute.",
      "etapes": 4,
      "vignette": "assets/vignettes/cycle-frigorifique.png",
      "mots": "cycle frigorifique frigo réfrigérateur froid chaleur compresseur condenseur détendeur évaporateur fluide frigorigène haute pression basse pression HP BP vapeur liquide boucle"
    },
    {
      "id": "compresseurs",
      "theme": "frigo",
      "titre": "Les compresseurs : familles et technologies",
      "resume": "Ouvert, semi-hermétique ou hermétique ; piston, palettes, scroll ou vis : photos et animations.",
      "etapes": 7,
      "vignette": "assets/vignettes/compresseurs.png",
      "mots": "compresseur compresseurs famille technologie rôle ouvert semi-hermétique hermétique accessible moteur carter boulonné cloche soudée joint tournant accouplement courroie poulie culasse piston bielle vilebrequin clapet aspiration refoulement palettes rotatif rotor stator excentré scroll spirale orbite vis lobes sifflement rendement basse vitesse BP HP basse pression haute pression coup de liquide Bitzer Danfoss"
    },
    {
      "id": "symboles-frigorifiques",
      "theme": "frigo",
      "type": "affiche",
      "titre": "Les symboles frigorifiques",
      "resume": "Les 50 symboles des schémas fluidiques, avec leur nom et leur rôle. Affiche et fiche à imprimer.",
      "vignette": "assets/vignettes/symboles-frigorifiques.png",
      "mots": "symbole symboles normalisés norme NF EN 1861 schéma fluidique frigorifique dessin légende affiche compresseur pompe ventilateur condenseur évaporateur échangeur plaques bouteille liquide séparateur huile filtre déshydrateur voyant vanne rotalock électrovanne clapet soupape 4 voies détendeur thermostatique régulateur pression manomètre pressostat thermostat PI TI LI PSL PZL PSH PZH TS TC PC"
    },
    {
      "id": "diagramme-enthalpique",
      "theme": "frigo",
      "titre": "Le diagramme enthalpique",
      "resume": "Les axes, la cloche et les courbes, puis trois points à lire au R32 : liquide, mélange, vapeur.",
      "etapes": 7,
      "vignette": "assets/vignettes/diagramme-enthalpique.png",
      "mots": "diagramme enthalpique Mollier enthalpie pression absolue relative log P h courbe de saturation cloche point critique liquide vapeur mélange titre isotherme isobare isotitre titre vapeur isenthalpe chaise glissement glide zéotrope R407C R410A interpoler interpolation isentrope isochore volume massique entropie R32 kJ/kg"
    },
    {
      "id": "cycle-9-points",
      "theme": "frigo",
      "titre": "Tracer le cycle frigorifique en 9 points",
      "resume": "Chaque point placé sur le diagramme et montré sur l’installation, avec un exemple au R134a.",
      "etapes": 9,
      "vignette": "assets/vignettes/cycle-9-points.png",
      "mots": "tracer tracé cycle frigorifique 9 points neuf points diagramme enthalpique Mollier installation chambre froide R134a HP BP pression absolue manomètre delta T total ΔT surchauffe sous-refroidissement désurchauffe condensation évaporation détente compression isentrope isobare isotherme isenthalpe température de refoulement mesurée compresseur condenseur détendeur évaporateur bouteille liquide bulbe"
    },
    {
      "id": "diagramme-air-humide",
      "theme": "frigo",
      "titre": "Le diagramme de l’air humide",
      "resume": "Les courbes et leurs unités, puis les 7 grandeurs d’un point à 21 °C et 50 %.",
      "etapes": 10,
      "vignette": "assets/vignettes/diagramme-air-humide.png",
      "mots": "diagramme air humide psychrométrique psychrométrie température sèche Ts température humide Th température de rosée Tr point de rosée humidité relative HR hygrométrie humidité spécifique rs teneur en eau enthalpie spécifique Hs volume spécifique Vs saturation brouillard condensation buée kg as air sec isotherme isenthalpe psychromètre hygromètre thermomètre climatisation CTA traitement d'air"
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
      "id": "simulateur-manometres",
      "theme": "interventions",
      "type": "simulateur",
      "titre": "Simulateur : poser et déposer les manos",
      "resume": "À toi de jouer : branche puis débranche le manifold d’un climatiseur, guidé ou noté sur 20.",
      "etapes": 14,
      "vignette": "assets/vignettes/simulateur-manometres.png",
      "mots": "simulateur entraînement exercice évaluation note jeu manifold manomètre manos climatiseur clim poser déposer brancher débrancher débranchement connecteur rapide robinet tirage au vide pompe à vide air piégé pump down vanne liquide clé 6 pans R32 BP HP"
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
    },
    {
      "id": "simulateur-rotalock",
      "theme": "interventions",
      "type": "simulateur",
      "titre": "Simulateur : les manos sur vannes Rotalock",
      "resume": "À toi de jouer : branche puis débranche le manifold d’une installation industrielle, guidé ou noté sur 20.",
      "etapes": 15,
      "vignette": "assets/vignettes/simulateur-rotalock.png",
      "mots": "simulateur entraînement exercice évaluation note jeu rotalock rotalok vanne de service tige siège arrière siège avant clé à cliquet manifold électronique manomètre manos poser déposer brancher débrancher débranchement compresseur bouteille de stockage tirage au vide pompe à vide air piégé pump down pressostat BP contacteur forcé tournevis isolé fuite détecteur BP HP"
    },
    {
      "id": "mise-en-service-clim",
      "theme": "frigo",
      "titre": "Mise en service d’un climatiseur",
      "resume": "Test à l’azote, tirage au vide, libération du fluide, recherche de fuite et documents.",
      "etapes": 10,
      "vignette": "assets/vignettes/mise-en-service-clim.png",
      "mots": "mise en service climatiseur clim split liaisons dudgeon flare clé dynamométrique azote détendeur pression d'essai eau savonneuse dégazage chiffon tirage au vide vacuomètre pompe à vide remontée mbar vanne liquide vanne gaz clé 6 pans détecteur de fuite contrôles surchauffe sous-refroidissement Cerfa 15497 fiche d'intervention"
    },
    {
      "id": "simulateur-mise-en-service",
      "theme": "interventions",
      "type": "simulateur",
      "titre": "Simulateur : mettre en service un climatiseur",
      "resume": "À toi de jouer : azote, tirage au vide, libération du fluide, contrôles et documents, guidé ou noté sur 20.",
      "etapes": 10,
      "vignette": "assets/vignettes/simulateur-mise-en-service.png",
      "mots": "simulateur mise en service climatiseur entraînement exercice évaluation note jeu clim split liaisons flare clé dynamométrique azote détendeur pression d'essai manodétendeur réglette eau savonneuse dégazage chiffon tirage au vide vacuomètre pompe à vide remontée mbar vanne liquide vanne gaz clé 6 pans détecteur de fuite surchauffe sous-refroidissement pump down Cerfa 15497 R32"
    },
    {
      "id": "recuperation-fluide",
      "theme": "frigo",
      "titre": "Récupérer le fluide d’un climatiseur",
      "resume": "Avec la station Value VRR12L-R32 : bouteille sur la balance, tirage au vide, récupération, purge et pesée.",
      "etapes": 7,
      "vignette": "assets/vignettes/recuperation-fluide.png",
      "mots": "récupération récupérer fluide frigorigène station de récupération groupe de transfert Value VRR12L R32 climatiseur clim split bouteille de récupération 48 bar balance tare 7,4 kg 80 % flotteur OFP INPUT OUTPUT START RECOVER PURGE filtre déshydrateur connecteur rapide volant BP vanne vapeur tirage au vide pompe à vide flexibles purge autopurge coup de liquide haute pression 38,5 bar basse pression pump down dégazage interdit PRG 675 CO2 inflammable A2L Cerfa 15497 fiche d'intervention fiche de suivi"
    },
    {
      "id": "simulateur-recuperation-clim",
      "theme": "interventions",
      "type": "simulateur",
      "titre": "Simulateur : récupérer le fluide d’un climatiseur",
      "resume": "À toi de jouer : bouteille, tirage au vide, station, purge et pesée du R32, guidé ou noté sur 20.",
      "etapes": 7,
      "vignette": "assets/vignettes/simulateur-recuperation-clim.png",
      "mots": "simulateur récupérer simulateur récupération entraînement exercice évaluation note jeu fluide frigorigène station de récupération groupe de transfert Value VRR12L R32 climatiseur clim split bouteille balance tare connecteur rapide robinet tirage au vide pompe à vide INPUT OUTPUT START purge filtre coup de liquide Cerfa 15497 fiche de suivi"
    },
    {
      "id": "recuperation-rotalock",
      "theme": "frigo",
      "titre": "Récupérer le fluide d’une chambre froide (Rotalock)",
      "resume": "Flexibles sur les deux Rotalock, tiges à mi-course, volants BP et HP ensemble, purge de la station et pesée.",
      "etapes": 8,
      "vignette": "assets/vignettes/recuperation-rotalock.png",
      "mots": "récupération récupérer fluide frigorigène chambre froide froid commercial vanne Rotalock rotalok tige arrière toute clé à cliquet prise de service bouteille de stockage réservoir de liquide compresseur aspiration station de récupération groupe de transfert Value VRR12L R134a bouteille de récupération balance tare 10,1 kg 80 % flotteur INPUT OUTPUT START RECOVER PURGE filtre déshydrateur manifold volants BP HP vanne vapeur tirage au vide du manifold et de la station pompe à vide coup de liquide 38,5 bar basse pression pump down dégazage interdit PRG 1430 CO2 Cerfa 15497 fiche d'intervention fiche de suivi réparation"
    },
    {
      "id": "charge-rotalock",
      "theme": "frigo",
      "titre": "Charger en fluide une chambre froide (Rotalock)",
      "resume": "Contrôler l’azote, tirer au vide, charger en liquide (HP, puis BP par petites touches), lire le voyant et repeser la bouteille.",
      "etapes": 10,
      "vignette": "assets/vignettes/charge-rotalock.png",
      "mots": "charge charger en fluide frigorigène R134a chambre froide froid commercial vanne Rotalock tige mi-course azote 10 bar chiffon étanchéité fuite tirage au vide vacuomètre mbar pompe à vide balance tare pesée masse avant après petites touches bouteille vanne liquide vanne vapeur voyant liquide bulles pastille humidité filtre déshydrateur ligne liquide flexible jaune volant BP HP compresseur coup de liquide surchauffe sous-refroidissement manque de fluide excès de fluide pump down fiche de suivi installation fluide Cerfa 15497"
    },
    {
      "id": "charge-clim",
      "theme": "frigo",
      "titre": "Charger en fluide un climatiseur (split R32)",
      "resume": "Contrôler l’azote, tirer au vide, charger directement en liquide, compléter par petites touches, débrancher en pump down et repeser la bouteille.",
      "etapes": 10,
      "vignette": "assets/vignettes/charge-clim.png",
      "mots": "charge charger en fluide frigorigène R32 climatiseur climatisation split unité extérieure plaque azote 10 bar chiffon étanchéité fuite tirage au vide vacuomètre mbar pompe à vide balance tare pesée masse avant après petites touches temporisation température mano bouteille vanne liquide vanne gaz prise de pression Schrader connecteur rapide robinet flexible jaune volant BP HP compresseur coup de liquide surchauffe soufflage intensité manque de fluide excès de fluide pump down clé 6 pans inflammable A2L fiche de suivi installation fluide Cerfa 15497"
    },
    {
      "id": "detecteur-fuite",
      "theme": "frigo",
      "titre": "Chercher une fuite au détecteur électronique",
      "resume": "Avec le Mastercool 55800 : attendre READY, tester avec le flacon, choisir la sensibilité, faire le tour des raccords et confirmer.",
      "etapes": 8,
      "vignette": "assets/vignettes/detecteur-fuite.png",
      "mots": "détecteur de fuite électronique Mastercool 55800 fuite recherche de fuite étanchéité contrôle fluide frigorigène sonde capteur flacon de test sensibilité H M L basse moyenne haute WAIT READY INT CA CL PEAK HOLD MUTE eau savonneuse bombe bulles azote huile raccord dudgeon brasure vanne prise de pression Schrader bouchon 9 mm R32 R134a R410A R1234yf R407C climatiseur manque de fluide Cerfa 15497 fiche de suivi"
    },
    {
      "id": "simulateur-recuperation-rotalock",
      "theme": "interventions",
      "type": "simulateur",
      "titre": "Simulateur : récupérer le fluide d’une chambre froide",
      "resume": "À toi de jouer : tiges Rotalock, station de récupération, purge et pesée du R134a, guidé ou noté sur 20.",
      "etapes": 8,
      "vignette": "assets/vignettes/simulateur-recuperation-rotalock.png",
      "mots": "simulateur récupérer simulateur récupération entraînement exercice évaluation note jeu fluide frigorigène chambre froide froid commercial rotalock rotalok tige clé à cliquet bouteille de stockage compresseur station de récupération groupe de transfert Value VRR12L R134a balance tare tirage au vide pompe à vide INPUT OUTPUT START purge filtre coup de liquide volants BP HP Cerfa 15497 fiche de suivi"
    },
    {
      "id": "simulateur-cta",
      "theme": "interventions",
      "type": "simulateur",
      "titre": "Simulateur : mesurer l’air d’une centrale de traitement d’air",
      "resume": "À toi de jouer : règle la centrale, mesure la vitesse, la température et l’humidité de l’air, puis calcule la section et le débit.",
      "etapes": 9,
      "vignette": "assets/vignettes/simulateur-cta.png",
      "mots": "simulateur centrale de traitement d'air CTA entraînement exercice évaluation note jeu anémomètre à fil chaud vitesse de l'air m/s température humidité relative hygrométrie débit m3/h section conduit gaine surface caisson de mélange registre air neuf air repris air soufflé air rejeté batterie froide détente directe humidificateur vapeur batterie chaude vanne 3 voies filtre G4 F7 préfiltre encrassement ventilateur soufflage reprise air humide enthalpie puissance aéraulique climatisation"
    },
    {
      "id": "simulateur-depannage",
      "theme": "depannage",
      "type": "simulateur",
      "titre": "Simulateur : dépanner une chambre froide",
      "resume": "À toi de jouer : fonctionnement normal à mesurer ou 24 pannes à trouver, avec cinq fluides et tous les appareils de mesure.",
      "etapes": 5,
      "vignette": "assets/vignettes/simulateur-depannage.png",
      "mots": "simulateur dépannage dépanner panne diagnostic recherche de panne entraînement exercice évaluation note jeu chambre froide positive R134a R513A R448A R449A R404A fonctionnement normal diagramme enthalpique 9 points récupération charge manos pump down armoire électrique bornier schéma puissance commande mesure pression température tension intensité puissance active réactive apparente P Q S cos phi wattmètre pince ampèremétrique multimètre ohmmètre voltmètre thermomètre manomètre surchauffe sous-refroidissement électrovanne EV1 contacteur KM1 relais thermique F1 pressostat HP BP thermostat compresseur ventilateur condenseur évaporateur détendeur filtre déshydrateur voyant fuite consignation VAT"
    },
    {
      "id": "contacteur",
      "theme": "elec",
      "titre": "Le contacteur",
      "resume": "Les bornes d’un Schneider LC1D, ce qu’il y a dedans, son symbole et son fonctionnement.",
      "etapes": 6,
      "vignette": "assets/vignettes/contacteur.png",
      "mots": "contacteur Schneider Telemecanique TeSys LC1D LC1D09 P7 B7 KM1 KM bobine A1 A2 armature fixe armature mobile ressort de rappel circuit magnétique électroaimant pôles de puissance contacts auxiliaires NO NC 13-14 21-22 normalement ouvert normalement fermé symbole schéma commande puissance 230 V 24 V 400 V triphasé moteur compresseur thermostat voyant disjoncteur moteur relais thermique consignation"
    },
    {
      "id": "relais-thermique",
      "theme": "elec",
      "titre": "Le relais thermique",
      "resume": "Un Schneider LRD14 vu de l’intérieur : les bilames, le déclenchement, le réglage et le réarmement.",
      "etapes": 8,
      "vignette": "assets/vignettes/relais-thermique.png",
      "mots": "relais thermique Schneider Telemecanique TeSys LRD LRD14 LR2D F1 bilame bilames résistance chauffante réglette surcharge intensité nominale plaque signalétique moteur molette réglage déclenchement déclenché réarmement réarmer RESET STOP TEST manuel automatique 95-96 97-98 2T1 4T2 6T3 NO NC contacteur KM1 LC1D manque de phase coupure de phase différentiel classe 10 A courbe voyant défaut fusible aM court-circuit compresseur condenseur encrassé consignation"
    },
    {
      "id": "sectionneur-porte-fusibles",
      "theme": "elec",
      "titre": "Le sectionneur porte-fusibles",
      "resume": "Un Schneider LS1D32 vu de l’intérieur : les fusibles aM et gG, la manœuvre à vide, la précoupure et la consignation.",
      "etapes": 7,
      "vignette": "assets/vignettes/sectionneur-porte-fusibles.png",
      "mots": "sectionneur porte-fusibles porte fusible Schneider Telemecanique TeSys LS1 LS1D LS1D32 LS1D25 GK1 DF103 Q1 isoler isolement séparation poignée de manœuvre mâchoires cartouche fusible aM gG 10x38 12 A 32 A calibre accompagnement moteur court-circuit surcharge ohmmètre tester un fusible fondu manœuvre à vide en charge arc électrique pouvoir de coupure précoupure contact auxiliaire 13-14 23-24 GV AE20 GV AE11 bobine KM1 contacteur relais thermique F1 LRD14 consignation cadenas pancarte condamner VAT absence de tension habilitation"
    },
    {
      "id": "disjoncteur-moteur",
      "theme": "elec",
      "titre": "Le disjoncteur moteur",
      "resume": "Un Schneider GV2ME14 vu de l’intérieur : le bilame, l’électro-aimant, le réglage et le réarmement.",
      "etapes": 9,
      "vignette": "assets/vignettes/disjoncteur-moteur.png",
      "mots": "disjoncteur moteur magnéto-thermique magnétothermique Schneider Telemecanique TeSys GV2 GV2ME GV2ME10 GV2ME14 GV2ME16 GVAE11 GV2V01 Q1 bilame électro-aimant accrochage surcharge court-circuit déclenchement déclencher courbe pointe de démarrage 138 A manque de phase molette réglage plage 6 à 10 A intensité nominale plaque signalétique bouton START STOP TEST réarmement réarmer isoler sectionnement contacts auxiliaires NO NC 13-14 21-22 voyant défaut bobine KM1 contacteur relais thermique fusible aM différentiel condenseur encrassé isolement consignation cadenas condamner VAT absence de tension habilitation"
    },
    {
      "id": "consignation-electrique",
      "theme": "elec",
      "titre": "La consignation électrique",
      "resume": "Un contacteur à changer : séparer, condamner, identifier, vérifier l’absence de tension, puis déconsigner.",
      "etapes": 10,
      "vignette": "assets/vignettes/consignation-electrique.png",
      "mots": "consignation consigner déconsigner déconsignation habilitation électrique BC BR B1V NF C 18-510 séparer séparation condamner condamnation identifier identification pré-identification vérifier VAT vérificateur vérification absence de tension Catu MS-917 MS917 Detex autotest auto test voyants piles multimètre cadenas pancarte clé gants isolants casque écran facial EPI mise à la terre court-circuit MALT CCT énergies résiduelles condensateur variateur groupe électrogène onduleur sectionneur Q1 disjoncteur Q2 contacteur KM1 KM2 sectionnement armoire sécurité électrisation"
    },
    {
      "id": "mise-en-service-armoire",
      "theme": "elec",
      "titre": "Mettre en service une armoire",
      "resume": "L’armoire est câblée : la terre, l’isolement, les courts-circuits, la tension, puis les essais de la commande et du moteur.",
      "etapes": 5,
      "vignette": "assets/vignettes/mise-en-service-armoire.png",
      "mots": "mise en service mettre en service armoire électrique industrielle câblage industriel platine coffret essais essai moteur triphasé ventilateur démarrage direct conducteur de protection terre PE masse barre de terre tresse porte continuité ohmmètre multimètre OL isolement mégohmmètre 500 V 1 MΩ court-circuit enroulements bobine A1 A2 couplage étoile triangle plaque signalétique tension 400 V 230 V manque de phase ordre des phases sens de rotation inverser deux phases pince ampèremétrique intensité sectionneur Q1 fusibles aM disjoncteur Q2 contacteur KM1 relais thermique F1 S1 TEST arrêt d’urgence contrôle visuel deux fils par borne repérage goulotte consignation VAT gants casque écran facial tapis isolant EPI NF EN 60204-1"
    }
  ]
};
