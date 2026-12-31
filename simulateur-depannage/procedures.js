// Les gestes sur le circuit, une étape par appui : pose et dépose des manos, récupération et charge en accéléré.
// L'ordre est celui des reels du professeur. Aucune règle de note ici : moteur.js fait avancer les étapes.
// Une étape : bouton (texte), pourquoi (dit à l'élève s'il la saute), dur (secondes), fin (ce qui s'affiche à la fin).
//   P : pressions du manifold au manomètre, [[instant 0-1, BP, HP], …] ; bal : balance [de, à] en kg ; apport : charge du circuit [de, à].
// Les textes et valeurs peuvent être des fonctions de l'état e.
const Procedures = (() => {
const kg = x => x.toFixed(2).replace('.', ',').replace('-', '−'), bar = x => x.toFixed(1).replace('.', ',').replace('-', '−');
const VIDE = -1, CHARGE = 2.5, AVANT = 7.3, BOUTEILLE = 17.3, PERTE = .05;      // kg : charge de la plaque, bouteille de récupération, bouteille de charge, fluide resté dans l'huile et les flexibles
const lu = e => e.proc.P;

const POSE = [
  { id: 'fermer', bouton: 'Fermer les deux volants et les vannes des flexibles', pourquoi: 'On part d’un manifold fermé : volants et vannes des flexibles.' },
  { id: 'tiges', bouton: 'Vérifier à la clé à cliquet que les deux tiges sont en arrière toute, puis retirer les bouchons', pourquoi: 'Tiges en arrière toute, les prises sont isolées : on peut retirer les bouchons sans jet de fluide.' },
  { id: 'visser', bouton: 'Visser le flexible bleu à l’aspiration du compresseur et le rouge à la bouteille de stockage', pourquoi: 'Les flexibles se vissent avant le tirage au vide.' },
  { id: 'pompe', bouton: 'Brancher le flexible jaune sur la pompe à vide, ouvrir la vanne jaune et les deux volants, démarrer la pompe', pourquoi: 'Le manifold et les flexibles sont pleins d’air : on les tire au vide.', dur: 4, P: [[0, 0, 0], [1, VIDE, VIDE]], fin: '−1,0 bar des deux côtés : le manifold est au vide.' },
  { id: 'piege', bouton: 'Ouvrir les vannes des flexibles BP et HP', pourquoi: 'Il reste de l’air entre la vanne du flexible et la Rotalock : la pompe doit l’aspirer.', dur: 2, P: [[0, VIDE, VIDE], [.3, -.8, -.8], [1, VIDE, VIDE]], fin: 'L’air piégé jusqu’aux Rotalock est aspiré.' },
  { id: 'isoler', bouton: 'Fermer les volants et la vanne jaune, puis arrêter et débrancher la pompe', pourquoi: 'On isole la pompe avant d’ouvrir le circuit. Sinon le fluide part dans la pompe à vide.' },
  { id: 'decoller', bouton: 'Décoller les deux tiges d’un demi-tour à un tour', pourquoi: 'La lecture se fait tiges décollées, un demi-tour à un tour.', dur: 2, P: e => [[0, VIDE, VIDE], [1, e.lu.BP, e.lu.HP]], fin: 'Manos posés : la BP et la HP se lisent.' },
];

const DEPOSE = [
  { id: 'vanneHP', bouton: 'Fermer la vanne du flexible HP', pourquoi: 'On ferme d’abord la vanne du flexible HP. Sinon la bouteille se vide dans la BP par le manifold.' },
  { id: 'volants', bouton: 'Ouvrir les deux volants du manifold', pourquoi: 'Le fluide du flexible HP doit repartir à l’aspiration du compresseur.', dur: 3, P: e => [[0, lu(e).BP, lu(e).HP], [.6, lu(e).BP + .1, lu(e).BP + .3], [1, lu(e).BP, lu(e).BP]], fin: 'La HP du manifold s’est vidée dans la BP.' },
  { id: 'siege', bouton: 'Fermer la Rotalock HP de la bouteille, en siège avant', pourquoi: 'Pump down : ligne liquide fermée, le compresseur range le fluide dans la bouteille.', dur: 5, P: e => [[0, lu(e).BP, lu(e).BP], [1, e.R.bpArret, e.R.bpArret]], fin: e => `${bar(e.R.bpArret)} bar : le pressostat BP a coupé.` },
  { id: 'forcer', bouton: 'Forcer le contacteur au tournevis isolé jusqu’à 0,1 bar, et recommencer tant que la pression remonte', pourquoi: 'Le pressostat coupe trop tôt pour vider la BP : on force le contacteur jusqu’à 0,1 bar.', elec: true, dur: 6, P: e => [[0, e.R.bpArret, e.R.bpArret], [.35, .1, .1], [.6, .35, .35], [.85, .1, .1], [1, .1, .1]], fin: '0,1 bar, et la pression ne remonte plus : la BP est vide.' },
  { id: 'arriereBP', bouton: 'Fermer la vanne du flexible BP, puis mettre la Rotalock BP en arrière toute', pourquoi: 'La BP est vide : on l’isole avant de rouvrir la ligne liquide.' },
  { id: 'arriereHP', bouton: 'Mettre la Rotalock HP en arrière toute', pourquoi: 'On rouvre la ligne liquide et on isole la prise HP avant de dévisser.', fin: 'La ligne liquide est rouverte, l’installation peut redémarrer.' },
  { id: 'devisser', bouton: 'Dévisser les deux flexibles', pourquoi: 'Les prises sont isolées : on peut dévisser les flexibles.', fin: 'Côté BP, rien ne sort. Côté HP, une petite fuite est inévitable.' },
  { id: 'bouchons', bouton: 'Remettre les bouchons des prises et des tiges, puis passer le détecteur de fuite sur chacun', pourquoi: 'On finit par les bouchons et la recherche de fuite.', fin: 'Pas de fuite : la dépose est finie.' },
];

const PIECE = { id: 'piece', phase: 'Réparation', bouton: e => e.proc.piece, pourquoi: 'Le circuit est vide : c’est le moment de réparer.', dur: 3 };
const FLUIDE = [
  { id: 'r-pesee', phase: 'Récupération', bouton: e => `Prendre une bouteille de récupération réservée au ${e.fluide}, la peser et faire la tare`, pourquoi: 'On pèse la bouteille de récupération avant de la brancher : sans cette masse, pas de calcul.', fin: e => `Masse avant : ${kg(AVANT)} kg. La tare est faite, la balance affiche 0.`, bal: [0, 0] },
  { id: 'r-raccord', phase: 'Récupération', bouton: 'Raccorder, tout fermé : flexibles bleu et rouge sur les Rotalock, jaune vers INPUT avec un filtre, OUTPUT vers la vanne vapeur de la bouteille', pourquoi: 'On raccorde la station avant de tirer au vide.' },
  { id: 'r-vide', phase: 'Récupération', bouton: e => e.manos.BP ? 'Tirer au vide le flexible jaune et la station (les manos contiennent déjà du fluide)' : 'Tirer au vide le manifold, les flexibles et la station', pourquoi: 'L’air des flexibles ne doit pas partir dans la bouteille avec le fluide.', dur: 3, P: e => e.manos.BP ? null : [[0, 0, 0], [1, VIDE, VIDE]] },
  { id: 'r-tiges', phase: 'Récupération', bouton: 'Mettre les deux tiges à mi-course et ouvrir les vannes des flexibles BP et HP', pourquoi: 'Pour récupérer, les deux tiges vont à mi-course.', dur: 2, P: e => [[0, lu(e).BP, lu(e).HP], [1, e.lu.BP, e.lu.HP]] },
  { id: 'r-recup', phase: 'Récupération', bouton: 'Ouvrir la vanne vapeur de la bouteille, démarrer la station sur START, puis ouvrir les deux volants ensemble', pourquoi: 'La station démarre sur START, volants fermés. On ouvre ensuite les deux volants ensemble.', dur: 8, P: e => [[0, e.lu.BP, e.lu.HP], [.25, Math.max(1.5, e.lu.HP * .6), e.lu.HP * .75], [1, -.6, -.6]], bal: e => [0, e.proc.masse], fin: e => `La station s’arrête en basse pression. Balance : ${kg(e.proc.masse)} kg.` },
  { id: 'r-purge', phase: 'Récupération', bouton: 'Attendre et vérifier que la pression ne remonte pas, puis purger la station', pourquoi: 'L’huile rend du fluide, et il reste du liquide dans la station : on attend, puis on purge.', dur: 3, P: [[0, -.6, -.6], [.5, -.5, -.5], [1, -.6, -.6]], fin: 'La pression ne remonte pas. Station purgée, vannes fermées.' },
  { id: 'r-repesee', phase: 'Récupération', bouton: 'Débrancher et repeser la bouteille de récupération', pourquoi: 'Masse après moins masse avant : c’est la masse récupérée.', bal: null, fin: e => `${kg(AVANT + e.proc.masse)} − ${kg(AVANT)} = ${kg(e.proc.masse)} kg récupérés, pour ${kg(CHARGE)} kg sur la plaque.${e.proc.masse < CHARGE * .8 && e.proc.plein ? ' Il manque du fluide : il y a une fuite.' : ''}` },
  PIECE,
  { id: 'v-azote', phase: 'Azote et vide', bouton: 'Mettre le circuit sous azote à 10 bar, avec le détendeur, et noter la pression sur la fiche de suivi', pourquoi: 'Après la réparation, on met le circuit sous pression d’azote pour contrôler l’étanchéité.', dur: 3, P: [[0, 0, 0], [1, 10, 10]], fin: '10,0 bar notés sur la fiche de suivi.' },
  { id: 'v-lire', phase: 'Azote et vide', bouton: 'Attendre, puis comparer la pression avec la fiche de suivi', pourquoi: 'On contrôle la pression d’azote avant de la vider : si elle baisse, il y a une fuite.', dur: 3, P: e => [[0, 10, 10], [1, ...(e.proc.fuite ? [7, 7] : [9.9, 9.9])]], fin: e => e.proc.fuite ? '7,0 bar pour 10 notés : il y a une fuite.' : '9,9 bar pour 10 notés : pas de fuite.' },
  { id: 'v-fuite', phase: 'Azote et vide', si: e => e.proc.fuite, bouton: 'Chercher la fuite à l’eau savonneuse en bombe, la réparer et remettre 10 bar d’azote', pourquoi: 'La pression a baissé : on répare la fuite avant de continuer.', dur: 4, P: [[0, 7, 7], [.5, 0, 0], [.8, 10, 10], [1, 9.9, 9.9]], fin: 'Fuite réparée. La pression d’azote tient.' },
  { id: 'v-vider', phase: 'Azote et vide', bouton: 'Vider l’azote par le flexible jaune, dans un chiffon', pourquoi: 'On vide l’azote dans un chiffon avant de tirer au vide.', dur: 2, P: [[0, 9.9, 9.9], [1, 0, 0]] },
  { id: 'v-vide', phase: 'Azote et vide', bouton: 'Monter le vacuomètre et la pompe au bout du flexible jaune, et tirer au vide, volants ouverts', pourquoi: 'Avant la charge, on tire tout le circuit au vide.', dur: 5, P: [[0, 0, 0], [.6, VIDE, VIDE], [1, VIDE, VIDE]], fin: 'Le vacuomètre ne descend plus.' },
  { id: 'v-remontee', phase: 'Azote et vide', bouton: 'Fermer la vanne de la pompe et contrôler la remontée', pourquoi: 'Vanne de la pompe fermée, la remontée ne doit pas dépasser 3 à 4 mbar.', dur: 3, fin: '2 mbar : le vide tient.' },
  { id: 'v-isoler', phase: 'Azote et vide', bouton: 'Fermer les volants et la vanne jaune, puis retirer la pompe et le vacuomètre', pourquoi: 'On ferme avant de retirer la pompe : tout reste au vide.' },
  { id: 'c-pesee', phase: 'Charge', bouton: e => `Peser la bouteille de ${e.fluide} avant de la brancher`, pourquoi: 'On pèse la bouteille avant de la brancher, et on note la masse.', fin: `Masse avant : ${kg(BOUTEILLE)} kg.` },
  { id: 'c-tare', phase: 'Charge', bouton: 'Brancher le flexible jaune sur la vanne liquide de la bouteille et faire la tare', pourquoi: 'Le flexible jaune va sur la vanne liquide, puis on fait la tare.', bal: [0, 0], fin: `La balance affiche 0. Il faut s’arrêter à −${kg(CHARGE)} kg.` },
  { id: 'c-hp', phase: 'Charge', bouton: 'Charger en liquide par le volant HP, compresseur arrêté', pourquoi: 'On commence en liquide par la HP, compresseur arrêté.', dur: 5, P: e => [[0, VIDE, VIDE], [.3, VIDE, e.repos * .8], [1, VIDE, e.repos]], bal: [0, -CHARGE * .7], fin: e => `La balance ne descend plus : −${kg(CHARGE * .7)} kg, la pression est la même des deux côtés.` },
  { id: 'c-marche', phase: 'Charge', bouton: 'Fermer le volant HP, retirer le cadenas et remettre l’installation en marche', pourquoi: 'Pour compléter par la BP, il faut l’installation en marche et le volant HP fermé.' },
  { id: 'c-touches', phase: 'Charge', bouton: 'Compléter en liquide par le volant BP, par petites touches', pourquoi: 'On complète par petites touches : trop de liquide d’un coup casse le compresseur.', dur: 12, bal: [-CHARGE * .7, -CHARGE], apport: [.7, 1], fin: e => `−${kg(CHARGE)} kg. C’est la balance qui décide, pas seulement le voyant.` },
  { id: 'c-jaune', phase: 'Charge', bouton: 'Fermer la bouteille, puis faire aspirer le liquide du flexible jaune par la BP', pourquoi: 'Il reste du liquide dans le flexible jaune : le compresseur l’aspire avant qu’on débranche.', dur: 4, fin: 'Flexible vidé. Volant BP et vanne jaune fermés.' },
  { id: 'c-repesee', phase: 'Charge', bouton: 'Débrancher et repeser la bouteille', pourquoi: 'Avec les flexibles, la pesée n’est pas précise : on repèse la bouteille débranchée.', bal: null, fin: `${kg(BOUTEILLE)} − ${kg(BOUTEILLE - CHARGE + PERTE)} = ${kg(CHARGE - PERTE)} kg introduits.` },
  { id: 'c-fiches', phase: 'Charge', bouton: 'Remplir les documents', pourquoi: 'On termine par les documents.', fin: 'Fiche de suivi de l’installation, fiche de suivi du fluide frigorigène et Cerfa 15497*04 remplis.' },
];
const LISTES = { pose: POSE, depose: DEPOSE, fluide: FLUIDE };
const TITRES = { pose: 'Pose des manos', depose: 'Dépose des manos', fluide: 'Récupération et charge' };
const val = (x, e) => typeof x === 'function' ? x(e) : x;
const etapes = e => LISTES[e.proc.nom].filter(s => (!s.si || s.si(e)) && !(s.id === 'piece' && !e.proc.piece));
const suivante = e => etapes(e).find(s => !e.proc.faits.includes(s.id));
return { LISTES, TITRES, CHARGE, PERTE, val, etapes, suivante, trouver: (e, id) => LISTES[e.proc.nom].find(s => s.id === id) };
})();
if (typeof module !== 'undefined') module.exports = Procedures;
