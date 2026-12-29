// Moteur des simulateurs de récupération : vannes, pressions, masses, erreurs, note, consignes.
// Aucun accès à la page : tout se teste avec  node --test sources/simulateur-recuperation/moteur.test.js
const Moteur = (() => {

// ============ RÉGLAGES FACILES À CHANGER ============
// Barème : points retirés sur 20 (chaque erreur ne compte qu'une fois).
const ERREURS = {
  epi: { points: 6, titre: 'Gants et lunettes oubliés', texte: 'Le fluide brûle par le froid. On met les gants et les lunettes avant de toucher à l’installation.' },
  aerer: { points: 2, titre: 'Local pas aéré', texte: 'Le fluide prend la place de l’air, et certains comme le R32 sont inflammables. On aère avant de commencer.' },
  consigne: { points: 3, titre: 'Installation non consignée', texte: 'On arrête l’installation, puis on ouvre et on condamne le disjoncteur avant de brancher.' },
  mauvaisFluide: { points: 6, titre: 'Mauvaise bouteille', texte: 'Tu as mélangé deux fluides dans la même bouteille : le mélange n’est plus réutilisable. Chaque bouteille est réservée à un seul fluide.' },
  tropPleine: { points: 6, titre: 'Bouteille trop remplie', texte: 'La bouteille dépasse sa masse maximale. Le liquide se dilate en chauffant : elle peut éclater.' },
  masseAvant: { points: 3, titre: 'Masse de départ non notée', texte: 'Sans la masse de la bouteille avant, on ne peut pas calculer la masse récupérée.' },
  tare: { points: 2, titre: 'Tare oubliée', texte: 'Avec la tare, la balance repart de zéro : on suit la masse récupérée en direct.' },
  filtre: { points: 2, titre: 'Pas de filtre à l’entrée', texte: 'Le filtre déshydrateur, juste avant la station, arrête les saletés et l’humidité.' },
  priseLiquide: { points: 2, titre: 'Flexible sur la vanne liquide', texte: 'Le flexible de sortie se branche sur la vanne vapeur de la bouteille.' },
  air: { points: 6, titre: 'Pas de tirage au vide', texte: 'Il restait de l’air dans les flexibles, le manifold ou la station. Cet air part avec le fluide dans la bouteille.' },
  airPiege: { points: 3, titre: 'Air piégé non aspiré', texte: 'Il restait de l’air entre la vanne du flexible et la Rotalock. Pompe en marche, on ouvre cette vanne puis on la referme.' },
  fluidePompe: { points: 6, titre: 'Fluide envoyé dans la pompe à vide', texte: 'La pompe à vide rejette ce qu’elle aspire dans l’air. On ne tire jamais au vide une partie qui contient du fluide.' },
  pompeOuverte: { points: 3, titre: 'L’air est revenu', texte: 'On ferme la vanne du flexible avant d’arrêter ou de débrancher la pompe à vide. Sinon le vide est perdu.' },
  connecteurOuvert: { points: 3, titre: 'Connecteur vissé robinet ouvert', texte: 'Robinet ouvert, le fluide part tout de suite dans le flexible. On visse toujours le connecteur robinet fermé.' },
  tige: { points: 3, titre: 'Tige non vérifiée', texte: 'Avant de retirer un bouchon, on vérifie à la clé à cliquet que la tige est en arrière toute. Sinon la prise est sous pression.' },
  tigeTrop: { points: 3, titre: 'Tige trop vissée', texte: 'Pour récupérer le fluide, on met la tige vers la moitié de sa course. En vissant trop, on ferme le passage vers l’installation.' },
  jet: { points: 6, titre: 'Fluide lâché dans l’air', texte: 'Tu as ouvert une partie sous pression : le fluide est parti dans l’air. C’est interdit et dangereux.' },
  depart: { points: 3, titre: 'Démarrage hors de START', texte: 'La station se démarre avec le bouton sur START, entre 1 et 2. Ailleurs, le compresseur force.' },
  volantAvant: { points: 3, titre: 'Volant ouvert avant le démarrage', texte: 'On démarre la station d’abord. On ouvre le volant seulement après.' },
  liquide: { points: 3, titre: 'La station a avalé du liquide', texte: 'Quand elle cogne, on revient tout de suite vers START, jusqu’à ce que ça s’arrête. Le liquide casse le compresseur.' },
  hp38: { points: 3, titre: 'Coupure haute pression', texte: 'La station refoule et rien ne sort : elle se coupe à 38,5 bar. La vanne du flexible de sortie et la vanne vapeur de la bouteille doivent être ouvertes.' },
  unSeulVolant: { points: 3, titre: 'Un seul côté ouvert', texte: 'Sur la chambre froide, on ouvre les deux volants, BP et HP, ensemble. Sinon la récupération est longue et incomplète.' },
  vanneFermee: { points: 3, titre: 'Vanne du climatiseur fermée', texte: 'Il y a une seule prise de pression. Si on ferme la vanne liquide ou la vanne gaz, il reste du fluide derrière.' },
  reste: { points: 3, titre: 'Il reste du fluide dans le circuit', texte: 'Après l’arrêt, on attend quelques minutes : l’huile rend du fluide. Si la pression remonte, on recommence.' },
  purgeOuverte: { points: 3, titre: 'Purge avec le circuit ouvert', texte: 'Avant de purger la station, on isole son entrée : robinet du connecteur ou vannes des flexibles fermés.' },
  sansPurge: { points: 3, titre: 'Station non purgée', texte: 'Il reste du liquide dans la station. On la purge, bouton sur 3, après chaque utilisation.' },
  robinetOuvert: { points: 3, titre: 'Connecteur dévissé robinet ouvert', texte: 'On ferme le robinet du connecteur avant de le dévisser.' },
  rangement: { points: 3, titre: 'Matériel mal isolé à la fin', texte: 'À la fin, la station est arrêtée, bouton sur 0, la pompe est arrêtée, les vannes de la bouteille sont fermées et les flexibles débranchés.' },
  bouchon: { points: 2, titre: 'Bouchon non remis', texte: 'On remet les bouchons de la bouteille, et celui de la prise de pression du climatiseur.' },
  calcul: { points: 2, titre: 'Masse récupérée fausse', texte: 'Masse de la bouteille après, moins masse avant : c’est la masse exacte du fluide récupéré.' },
  documents: { points: 2, titre: 'Mauvais documents', texte: 'On remplit la fiche de suivi de fluide, la fiche de suivi de l’installation et la fiche d’intervention, le Cerfa 15497*04.' },
  nonRecupere: { points: 14, titre: 'Fluide non récupéré', texte: 'Le fluide est encore dans l’installation. L’exercice se termine quand le circuit est vide et la bouteille pesée.' },
};
// Une faute qui en contient une autre : seule la plus lourde compte.
const CONTIENT = { air: ['airPiege'], jet: ['tige', 'robinetOuvert', 'connecteurOuvert'], mauvaisFluide: ['tropPleine'], nonRecupere: ['reste', 'sansPurge'] };

// pSat : pression du fluide à 20 °C au manomètre. charge = plaque. Les masses sont en kg, debit en kg/s (temps accéléré).
const INSTALL = {
  clim: { nom: 'climatiseur', fluide: 'R32', autre: 'R410A', pSat: 13.7, charge: 0.90, recupere: 0.85, max: 7.4, trop: 6.9, departs: [0, 0.6, 1.25],
    huileFixe: 0.03, huile: 0.015, stReste: 0.016, stRetenue: 0.06, mGaz: 0.12, debit: 0.04, etapes: 7, cotes: ['BP'], prises: ['prise'] },
  rotalock: { nom: 'chambre froide', fluide: 'R134a', autre: 'R404A', pSat: 4.7, charge: 6.00, recupere: 5.90, max: 10.1, trop: 7.2, departs: [0, 0.8, 1.55],
    huileFixe: 0.06, huile: 0.11, stReste: 0.034, stRetenue: 0.15, mGaz: 0.3, debit: 0.2, etapes: 8, cotes: ['BP', 'HP'], prises: ['priseBP', 'priseHP'] },
};
const BOUTEILLE_VIDE = 7.30;      // kg
const COUPURE_HP = 38.5;          // bar au manomètre
const LIQUIDE = 0.65;             // au-dessus de cette part de la charge, il arrive encore du liquide
const LIMITE_COGNE = 1.72;        // position du bouton à ne pas dépasser tant qu'il y a du liquide
const PATIENCE = 6;               // secondes de cognement tolérées avant la faute
const START = [1.3, 1.75];
const TIGE = [2.5, 3.5];          // tours : mi-course, la position pour récupérer (course de 6 tours)
const TIGE_TROP = 5;              // tours : au-dessus, la tige est trop vissée, elle va fermer le passage
const DOCS = { suivi: 'Fiche de suivi de fluide', installation: 'Fiche de suivi de l’installation', cerfa: 'Fiche d’intervention, Cerfa 15497*04', garantie: 'Bon de garantie', feu: 'Permis de feu', devis: 'Devis de remplacement' };
const BONS_DOCS = ['cerfa', 'installation', 'suivi'];
// =====================================================

const TOURS = { volBP: 1, volHP: 1, robinet: 1, liq: 4, gaz: 4, vapeur: 1, liquide: 1, connecteur: 3, racBP: 3, racHP: 3, tigeBP: 6, tigeHP: 6 };
const VOL = { bp: 0.05, hp: 0.05, basBP: 0.02, basHP: 0.02, centre: 0.06, station: 0.08, sortie: 0.05 };   // litres
const PASSAGE = 0.15, DEBIT_POMPE = 0.3, SOUS_VIDE = 0.035;
const air = () => ({ air: 1, flu: 0 }), fluide = p => ({ air: 0, flu: p });
const abs = v => v.air + v.flu;
const arrondi = x => Math.round(x * 100) / 100;
const I = e => INSTALL[e.install];

/** install : clim | rotalock ; mode : guide | evaluation. */
function nouvelEtat(install, mode, alea = Math.random) {
  const P = INSTALL[install], o = () => alea() < 0.5 ? 1 : 0, pris = l => l[Math.min(l.length - 1, Math.floor(alea() * l.length))];
  const clim = install === 'clim', stationVide = alea() < 0.5, p = P.pSat + 1;
  const rack = [{ fluide: P.fluide, contenu: pris(P.departs) }, { fluide: P.autre, contenu: pris(P.departs) }, { fluide: P.fluide, contenu: P.trop }];
  for (let i = 2; i > 0; i--) { const j = Math.min(i, Math.floor(alea() * (i + 1))); [rack[i], rack[j]] = [rack[j], rack[i]]; }
  return {
    install, mode, t: 0, fini: false, gants: false, lunettes: false, aere: false,
    enService: true, consigne: false, stationVide, rack, bouteille: null, tare: 0, masses: { avant: null, apres: null },
    // 0 = fermé, 1 = ouvert
    ouv: { volBP: o(), volHP: o(), vJ: o(), vN: 0, vapeur: 0, liquide: 0, ...(clim ? { robinet: o(), liq: 1, gaz: 1 } : { vBP: o(), vHP: o() }) },
    vis: clim ? { connecteur: 0 } : { racBP: 0, racHP: 0 }, monte: { BP: false, HP: false },
    tige: { BP: clim ? 0 : pris([0, 0.6]), HP: clim ? 0 : pris([0, 0.6]) }, verifie: { BP: false, HP: false },
    bouchons: { vapeur: true, liquide: true, ...Object.fromEntries(P.prises.map(x => [x, true])) },
    filtre: false, ofp: true, jaune: null, noir: null, pompe: false,      // jaune : pompe | input ; noir : pompe | vapeur | liquide
    marche: false, bouton: 0, alarme: null, demarre: false, tMarche: 0, aspire: false, passes: 0, cogne: false, aCogne: false, tCogne: 0, purge: false,
    m: P.charge - P.huileFixe - P.huile, huile: P.huile, retenue: 0, recu: 0, perdu: 0, fiche: null,
    v: { bp: air(), hp: air(), basBP: air(), basHP: air(), centre: air(), station: stationVide ? air() : fluide(p), sortie: stationVide ? air() : fluide(p) },
    relies: [], jet: 0, jetOu: null, erreurs: [],
  };
}

function signaler(e, code) { if (!e.erreurs.some(x => x.code === code)) e.erreurs.push({ code, t: e.t }); }
function jet(e, ou) { e.jet = 1.6; e.jetOu = ou; signaler(e, 'jet'); }

// ---------- lectures
/** Pression lue, en bar au manomètre : bp, hp (manifold), station (INPUT), sortie (OUTPUT). */
const bar = (e, ou) => abs(e.v[ou]) - 1;
/** Fluide que la prise peut atteindre : une vanne du climatiseur fermée en garde une partie. */
const accessible = e => Math.max(0, e.m - (e.install === 'clim' && (e.ouv.liq < 0.5 || e.ouv.gaz < 0.5) ? 0.55 * I(e).charge : 0));
const pCircuit = e => (I(e).pSat + 1) * Math.min(1, accessible(e) / I(e).mGaz);
const brut = e => e.bouteille === null ? 0 : BOUTEILLE_VIDE + e.rack[e.bouteille].contenu + e.recu;
const balance = e => arrondi(arrondi(brut(e)) - e.tare);
const pBouteille = e => (INSTALL[e.install].pSat + 1) * Math.min(1, (e.rack[e.bouteille].contenu + e.recu) / 0.15);
/** La sortie de la station communique avec la bouteille. */
const lien = e => (e.noir === 'vapeur' && e.ouv.vapeur > 0.3 || e.noir === 'liquide' && e.ouv.liquide > 0.3) && e.ouv.vN === 1;
const inventaire = e => e.m + e.huile + I(e).huileFixe + e.retenue + e.recu + e.perdu;

/** Passages ouverts entre volumes : [a, b, ouverture]. « circ » = le circuit de l'installation. */
function passages(e) {
  const o = e.ouv, l = [];
  if (e.install === 'clim') { if (e.monte.BP) l.push(['circ', 'bp', o.robinet]); }
  else for (const c of ['BP', 'HP']) {
    if (e.monte[c]) l.push(['circ', 'bas' + c, e.tige[c] > 0.15 && e.tige[c] < 5.5 ? Math.min(1, e.tige[c] * 2) : 0]);
    l.push(['bas' + c, c.toLowerCase(), o['v' + c]]);
  }
  l.push(['bp', 'centre', o.volBP], ['hp', 'centre', o.volHP]);
  if (e.jaune === 'input') l.push(['centre', 'station', o.vJ]);
  return l.filter(x => x[2] > 0);
}
function atteints(e, depart = 'circ') {
  const vus = [depart], P = passages(e);
  for (let i = 0; i < vus.length; i++) for (const [a, b] of P) { if (a === vus[i] && !vus.includes(b)) vus.push(b); if (b === vus[i] && !vus.includes(a)) vus.push(a); }
  return vus.slice(1);
}
/** Nombre de côtés (BP, HP) ouverts entre le circuit et l'entrée de la station. */
function chemins(e) {
  if (e.jaune !== 'input' || !e.ouv.vJ) return 0;
  const P = passages(e), a = (x, y) => P.some(p => p[0] === x && p[1] === y);
  if (e.install === 'clim') return a('circ', 'bp') && a('bp', 'centre') ? 1 : 0;
  return ['BP', 'HP'].filter(c => a('circ', 'bas' + c) && a('bas' + c, c.toLowerCase()) && a(c.toLowerCase(), 'centre')).length;
}

// ---------- actions de l'élève
const refus = raison => ({ ok: false, raison }), OK = { ok: true };
const SANS_EPI = ['epi', 'noter', 'tare', 'fiche'];

function agir(e, a) {
  if (e.fini) return refus('L’exercice est terminé.');
  const r = appliquer(e, a);
  if (r.ok && !SANS_EPI.includes(a.type) && !(a.type === 'tourner' && a.delta === 0)) {
    if (!(e.gants && e.lunettes)) signaler(e, 'epi');
    if (!e.aere) signaler(e, 'aerer');
    contacts(e);
  }
  return r;
}

function appliquer(e, a) {
  const o = e.ouv;
  switch (a.type) {
    case 'epi': e[a.quoi] = !e[a.quoi]; return OK;
    case 'arret':
      if (!e.enService) return refus(e.consigne ? 'L’installation est consignée : on ne la remet pas en marche.' : 'L’installation est déjà arrêtée.');
      e.enService = false; return OK;
    case 'disj':
      if (e.enService) return refus('Arrête d’abord l’installation, puis ouvre le disjoncteur.');
      if (e.consigne) return refus('Le disjoncteur est déjà ouvert et condamné.');
      e.consigne = true; return OK;
    case 'bouteille':
      if (e.noir === 'vapeur' || e.noir === 'liquide') return refus('Débranche d’abord le flexible de la bouteille.');
      if (e.recu > 0) return refus('Le fluide récupéré est dans cette bouteille : garde-la.');
      if (a.i !== null && !e.rack[a.i]) return refus('Cette bouteille n’existe pas.');
      e.bouteille = a.i; e.tare = 0; e.masses.avant = null; o.vapeur = o.liquide = 0; e.bouchons.vapeur = e.bouchons.liquide = true; return OK;
    case 'noter':
      if (e.bouteille === null) return refus('Pose d’abord une bouteille sur la balance.');
      if (e.noir === 'vapeur' || e.noir === 'liquide') return refus('Un flexible accroché fausse la pesée : débranche-le.');
      if (e.tare) return refus('La tare est active : l’écran n’affiche pas la masse de la bouteille. Appuie sur TARE pour l’annuler.');
      e.masses[e.recu > 0 ? 'apres' : 'avant'] = balance(e); return OK;
    case 'tare':
      if (e.bouteille === null) return refus('Pose d’abord une bouteille sur la balance.');
      e.tare = e.tare ? 0 : arrondi(brut(e)); return OK;
    case 'quart': o[a.piece] = o[a.piece] ? 0 : 1; return OK;
    case 'tourner': return tourner(e, a.piece, a.delta);
    case 'bouchon': return bouchon(e, a.ou);
    case 'filtre':
      if (e.jaune === 'input') return refus('Le flexible jaune est déjà sur INPUT : débranche-le pour placer le filtre.');
      e.filtre = !e.filtre; return OK;
    case 'ofp': e.ofp = !e.ofp; if (!e.ofp && e.alarme === 'plein') e.alarme = null; return OK;
    case 'jaune': return brancher(e, 'jaune', a.vers);
    case 'noir': return brancher(e, 'noir', a.vers);
    case 'pompe': if (e.pompe) perteVide(e); e.pompe = !e.pompe; return OK;
    case 'bouton': e.bouton = Math.max(0, Math.min(3, a.valeur)); return OK;
    case 'marche': return marche(e);
    case 'fiche': e.fiche = { masse: a.masse, docs: [...a.docs].sort() }; return OK;
  }
  return refus('Geste inconnu.');
}

/** Pompe à vide arrêtée ou débranchée alors que la vanne du flexible est ouverte : l'air revient. */
function perteVide(e) {
  if (e.jaune === 'pompe' && e.ouv.vJ && abs(e.v.centre) < 0.5 || e.noir === 'pompe' && e.ouv.vN && abs(e.v.sortie) < 0.5) signaler(e, 'pompeOuverte');
}
function brancher(e, quoi, vers) {
  const autre = quoi === 'jaune' ? 'noir' : 'jaune';
  if (vers === 'pompe' && e[autre] === 'pompe') return refus('Il y a déjà un flexible sur la pompe à vide.');
  if (vers === 'vapeur' || vers === 'liquide') {
    if (e.bouteille === null) return refus('Pose d’abord une bouteille sur la balance.');
    if (e.bouchons[vers]) return refus('Retire d’abord le bouchon de cette vanne.');
  }
  if (e[quoi] === 'pompe') perteVide(e);
  if (quoi === 'noir' && (e.noir === 'vapeur' || e.noir === 'liquide')) {
    if (e.ouv[e.noir] > 0) { const g = Math.min(0.05, e.rack[e.bouteille].contenu + e.recu); if (g > 0.01 && pBouteille(e) > 1.5) { jet(e, 'bouteille'); perdre(e, g); } }
    else if (e.ouv.vN && abs(e.v.sortie) > 1.5) jet(e, 'noir');
  }
  e[quoi] = vers || null;
  return OK;
}
function perdre(e, g) { const x = Math.min(g, e.recu); e.recu -= x; e.perdu += x; }

function marche(e) {
  if (e.marche) { e.marche = false; e.cogne = false; return OK; }
  if (e.ofp) { e.alarme = 'plein'; return refus('Voyant 80 % : le câble O.F.P. est branché, mais la bouteille n’a pas de flotteur. Retire le câble.'); }
  if (e.bouton < 0.5) return refus('Le bouton est sur 0 : la station ne démarre pas.');
  if (!e.demarre && (e.bouton < START[0] || e.bouton > START[1])) signaler(e, 'depart');
  e.marche = true; e.demarre = true; e.alarme = null; e.tMarche = 0; e.aspire = false;
  return OK;
}

// delta en tours, positif = vers la droite. Visser ferme, sauf la molette du connecteur : vissée, elle ouvre.
function tourner(e, piece, delta) {
  const P = I(e), max = TOURS[piece];
  if (piece in e.vis) {
    const c = piece === 'racHP' ? 'HP' : 'BP', prise = e.install === 'clim' ? 'prise' : 'prise' + c;
    if (e.bouchons[prise]) return refus('Retire d’abord le bouchon de la prise, avec la clé.');
    const v = e.vis[piece] = butee(e.vis[piece] + delta, max, delta);
    if (!e.monte[c] && v === max) {
      e.monte[c] = true;
      if (!e.consigne) signaler(e, 'consigne');
      if (e.install === 'clim' && e.ouv.robinet) signaler(e, 'connecteurOuvert');
    } else if (e.monte[c] && v < max - 0.5) devisser(e, c);
    return OK;
  }
  if (piece.startsWith('tige')) {
    const c = piece.slice(-2), t = e.tige[c] = butee(e.tige[c] + delta, max, delta);
    if (delta < 0 && t === 0) e.verifie[c] = true;
    if (t > 0.15 && !e.monte[c] && !e.bouchons['prise' + c]) { jet(e, 'prise' + c); fuite(e); }
    if (t > TIGE_TROP) signaler(e, 'tigeTrop');
    return OK;
  }
  if ((piece === 'vapeur' || piece === 'liquide') && e.bouteille === null) return refus('Pose d’abord une bouteille sur la balance.');
  const sens = piece === 'robinet' ? 1 : -1, pas = sens * delta / max, avant = e.ouv[piece];
  const v = e.ouv[piece] = butee(avant + pas, 1, pas);
  if ((piece === 'liq' || piece === 'gaz') && v < 0.5 && avant >= 0.5 && e.m > 0.06 * P.charge) signaler(e, 'vanneFermee');
  if ((piece === 'vapeur' || piece === 'liquide') && v > 0 && !e.bouchons[piece] && e.noir !== piece && pBouteille(e) > 1.5) { jet(e, 'bouteille'); perdre(e, 0.05); }
  if (piece === 'robinet' && v > 0 && !e.monte.BP && !e.bouchons.prise && abs(e.v.bp) > 1.5) jet(e, 'prise');
  return OK;
}
// La fin de course « accroche » : l'élève n'a pas à tomber pile sur la butée.
function butee(x, max, sens) {
  if (sens > 0 && x > max * 0.97) return max;
  if (sens < 0 && x < max * 0.03) return 0;
  return x;
}
const fuite = e => { const g = Math.min(0.05, e.m); e.m -= g; e.perdu += g; };

function devisser(e, c) {
  e.monte[c] = false;
  if (e.install === 'clim') {
    if (e.ouv.robinet) { if (pCircuit(e) > 1.5) { jet(e, 'prise'); fuite(e); } else signaler(e, 'robinetOuvert'); }
    return;
  }
  if (e.tige[c] > 0.15 && pCircuit(e) > 1.5) { jet(e, 'prise' + c); fuite(e); } else if (abs(e.v['bas' + c]) > 1.5) jet(e, 'prise' + c);
  e.v['bas' + c] = air();
}

function bouchon(e, ou) {
  if (ou === 'vapeur' || ou === 'liquide') {
    if (e.bouteille === null) return refus('Pose d’abord une bouteille sur la balance.');
    if (e.noir === ou) return refus('Le flexible est branché sur cette vanne.');
  } else {
    const c = ou === 'priseHP' ? 'HP' : 'BP', vis = e.install === 'clim' ? e.vis.connecteur : e.vis['rac' + c];
    if (!e.bouchons[ou] && vis > 0) return refus('Le flexible est vissé sur cette prise.');
    if (e.bouchons[ou] && e.install === 'rotalock') {
      if (e.tige[c] > 0.15) { if (pCircuit(e) > 1.5) { jet(e, ou); fuite(e); } } else if (!e.verifie[c]) signaler(e, 'tige');
    }
  }
  e.bouchons[ou] = !e.bouchons[ou];
  return OK;
}

/** Ce qui se mélange quand on ouvre une vanne : air et fluide, fluide et pompe. */
function contacts(e) {
  const l = atteints(e);
  for (const n of l) if (!e.relies.includes(n) && e.v[n].air > 0.1) signaler(e, n.startsWith('bas') ? 'airPiege' : 'air');
  e.relies = l;
  if (l.includes('centre') && e.jaune === 'input' && !e.demarre) signaler(e, 'volantAvant');
  if (l.includes('centre') && e.pompe && (e.jaune === 'pompe' && e.ouv.vJ)) signaler(e, 'fluidePompe');
  if (lien(e) && e.v.sortie.air > 0.1) signaler(e, 'air');
}

// ---------- pressions
function echange(e, a, b, ouverture, h) {
  if (a === 'circ') {
    const B = e.v[b], k = 1 - Math.exp(-PASSAGE * ouverture / VOL[b] * h), p = pCircuit(e);
    B.air *= 1 - k; B.flu += (p - B.flu) * k; return;
  }
  const A = e.v[a], B = e.v[b], inv = 1 / VOL[a] + 1 / VOL[b];
  const q = (abs(A) - abs(B)) * (1 - Math.exp(-PASSAGE * ouverture * inv * h)) / inv;   // bar·litre de a vers b
  const [S, D, vs, vd] = q > 0 ? [A, B, VOL[a], VOL[b]] : [B, A, VOL[b], VOL[a]], total = abs(S);
  if (total <= 0) return;
  for (const g of ['air', 'flu']) { const n = Math.abs(q) * S[g] / total; S[g] -= n / vs; D[g] += n / vd; }
}
function airLibre(e, n, h, ou) {
  const V = e.v[n], p = abs(V), k = 1 - Math.exp(-PASSAGE / VOL[n] * h);
  if (p > 1.5 && V.flu > 0.5) jet(e, ou);
  if (p > 1) { const f = 1 - k * (p - 1) / p; V.air *= f; V.flu *= f; } else V.air += (1 - p) * k;
}
function aspirer(V, plancher, taux, h) {
  const p = abs(V); if (p <= plancher) return;
  const f = (plancher + (p - plancher) * Math.exp(-taux * h)) / p; V.air *= f; V.flu *= f;
}
/** Vitesse d'aspiration selon le bouton : lente sur 1, moyenne sur START, rapide sur 2. */
const vitesse = b => b < 0.3 ? 0 : b <= 1 ? 0.3 * b : b <= 1.5 ? 0.3 + 0.5 * (b - 1) : b <= 2 ? 0.55 + 0.9 * (b - 1.5) : 1;

function avancer(e, dt) {
  if (e.fini) return;
  const n = Math.max(1, Math.ceil(dt / 0.025));
  for (let i = 0; i < n; i++) pas(e, dt / n);
  e.t += dt; e.jet = Math.max(0, e.jet - dt);
}

function pas(e, h) {
  const P = I(e), o = e.ouv, v = e.v;
  // le fluide dissous dans l'huile ressort pendant l'attente
  if (!e.marche && e.passes > 0 && e.huile > 0) { const g = Math.min(e.huile, P.huile / 7 * h); e.huile = e.huile - g < 1e-5 ? 0 : e.huile - g; e.m += g; }
  for (const [a, b, ouv] of passages(e)) echange(e, a, b, ouv, h);
  // vers l'air
  if (e.install === 'clim') { if (!e.monte.BP && o.robinet) airLibre(e, 'bp', h, 'prise'); }
  else for (const c of ['BP', 'HP']) if (!e.monte[c]) airLibre(e, 'bas' + c, h, 'prise' + c);
  if (e.jaune === null && o.vJ) airLibre(e, 'centre', h, 'jaune');
  if (e.noir === null && o.vN) airLibre(e, 'sortie', h, 'noir');
  // clapet de la station : le gaz passe de l'entrée vers la sortie, jamais l'inverse
  if (abs(v.station) > abs(v.sortie)) echange(e, 'station', 'sortie', 1, h);
  // pompe à vide
  for (const [flex, vanne, n] of [['jaune', 'vJ', 'centre'], ['noir', 'vN', 'sortie']]) if (e[flex] === 'pompe' && o[vanne]) {
    if (e.pompe) { if (v[n].flu > 0.8) signaler(e, 'fluidePompe'); aspirer(v[n], 0.003, DEBIT_POMPE / VOL[n], h); }
    else airLibre(e, n, h, flex);
  }
  station(e, P, h);
}

function station(e, P, h) {
  const { v } = e, ouvert = lien(e), pB = ouvert ? pBouteille(e) : 0, nb = chemins(e), b = e.bouton;
  const f = e.marche ? vitesse(b) : 0, purge = e.marche && b >= 2.7;
  if (ouvert) { const k = 1 - Math.exp(-3 * h); v.sortie.air *= 1 - k; v.sortie.flu += (pB + (f && (nb || purge) ? 2 * f : 0) - v.sortie.flu) * k; }
  e.cogne = false;
  if (!e.marche) return;
  e.tMarche += h;
  const gaz = v.station.flu > 0.6 || purge && e.retenue > P.stReste + 0.002;
  if (!ouvert && f && gaz) {
    v.sortie.flu += 9 * f * h;
    if (bar(e, 'sortie') > COUPURE_HP) { e.marche = false; e.alarme = 'hp'; signaler(e, 'hp38'); return; }
  }
  aspirer(v.station, purge ? 0.18 : 0.4, purge ? 0.9 : nb ? 0.15 * f : 0.8 * f, h);
  if (purge) {
    if (nb) signaler(e, 'purgeOuverte');
    if (ouvert && e.retenue > P.stReste) { const g = (e.retenue - P.stReste) * (1 - Math.exp(-0.8 * h)); e.retenue -= g; verser(e, g, P); }
    if (!nb && e.recu > 0 && e.retenue < P.stReste + 0.002 && abs(v.station) < 0.26) e.purge = true;
    return;
  }
  if (nb && f && ouvert) {
    e.aspire = true; e.purge = false;
    const dispo = accessible(e), g = Math.min(dispo, P.debit * f * nb / P.cotes.length * Math.min(1, dispo / P.mGaz) * h);
    const garde = Math.min(g, P.stRetenue - e.retenue, g * 0.4);
    e.m -= g; e.retenue += garde; verser(e, g - garde, P);
    if (nb < P.cotes.length && P.charge - e.m > 0.3 * P.charge) signaler(e, 'unSeulVolant');
    if (e.m > LIQUIDE * P.charge && b > LIMITE_COGNE) { e.cogne = e.aCogne = true; e.tCogne += h; if (e.tCogne > PATIENCE) signaler(e, 'liquide'); }
  }
  if (!e.cogne) e.tCogne = Math.max(0, e.tCogne - h);
  // circuit vide : la station s'arrête toute seule, en basse pression
  if (f && abs(v.station) < 0.55 && (e.aspire ? !nb || pCircuit(e) < 0.8 : e.tMarche > 25)) {
    e.marche = false; e.alarme = 'bp'; if (nb && e.aspire) e.passes++;
  }
}
function verser(e, g, P) {
  if (g <= 0) return;
  if (e.masses.avant === null) signaler(e, 'masseAvant');
  if (!e.tare) signaler(e, 'tare');
  if (!e.filtre) signaler(e, 'filtre');
  if (e.noir === 'liquide') signaler(e, 'priseLiquide');
  const B = e.rack[e.bouteille]; e.recu += g;
  if (B.fluide !== P.fluide) signaler(e, 'mauvaisFluide');
  if (B.contenu + e.recu > P.max) signaler(e, 'tropPleine');
}

// ---------- contrôle final
function terminer(e) {
  if (e.fini) return;
  const P = I(e), o = e.ouv, sorti = e.recu + e.retenue;
  if (!e.consigne) signaler(e, 'consigne');
  if (e.masses.avant === null) signaler(e, 'masseAvant');
  if (sorti < 0.8 * P.recupere) signaler(e, 'nonRecupere');
  if (e.huile > 0.1 * P.huile || pCircuit(e) > 1.2) signaler(e, 'reste');
  if (!e.purge) signaler(e, 'sansPurge');
  if (e.marche || e.pompe || e.bouton > 0.2 || e.noir === 'vapeur' || e.noir === 'liquide' || o.vapeur || o.liquide || e.vis.connecteur > 0) signaler(e, 'rangement');
  if (!e.bouchons.vapeur || !e.bouchons.liquide || e.bouchons.prise === false) signaler(e, 'bouchon');
  const { avant, apres } = e.masses;
  if (!e.fiche || avant === null || apres === null || Math.abs(e.fiche.masse - (apres - avant)) > 0.0151) signaler(e, 'calcul');
  if (!e.fiche || e.fiche.docs.join() !== BONS_DOCS.join()) signaler(e, 'documents');
  e.fini = true;
}
/** Erreurs qui comptent dans la note (sans celles contenues dans une plus lourde). */
function retenues(e) {
  const caches = e.erreurs.flatMap(x => CONTIENT[x.code] || []);
  return e.erreurs.filter(x => !caches.includes(x.code));
}
const note = e => Math.max(0, 20 - retenues(e).reduce((s, x) => s + ERREURS[x.code].points, 0));

// ---------- consignes du mode guidé : la première chose qui reste à faire
const T = (piece, delta) => ({ type: 'tourner', piece, delta }), Q = piece => ({ type: 'quart', piece });
const NOM = { volBP: 'le volant BP', volHP: 'le volant HP', robinet: 'le robinet du connecteur', vBP: 'la vanne du flexible BP', vHP: 'la vanne du flexible HP', vJ: 'la vanne du flexible jaune',
  vN: 'la vanne du flexible de sortie', vapeur: 'la vanne vapeur de la bouteille', liquide: 'la vanne liquide de la bouteille' };
const geste = (v, ouvrir) => v.startsWith('v') && v.length < 4 ? Q(v) : T(v, (v === 'robinet') === ouvrir ? 1 : -1);

function consigne(e) {
  const P = I(e), clim = e.install === 'clim', o = e.ouv, n = clim ? 0 : 1, dit = (etape, texte, action) => ({ etape, total: P.etapes, texte, action, fini: false });
  const ferme = (etape, v, suite = '') => dit(etape, `Ferme ${NOM[v]}${suite}.`, geste(v, false));
  const ouvre = (etape, v, suite = '') => dit(etape, `Ouvre ${NOM[v]}${suite}.`, geste(v, true));
  const VOLANTS = clim ? ['volBP'] : ['volBP', 'volHP'], BAS = clim ? [] : ['BP', 'HP'];
  const RECUP = 5 + n, PURGE = 6 + n, PESEE = 7 + n;

  // sécurité
  if (!e.gants) return dit(0, 'Mets les gants : le fluide brûle par le froid.', { type: 'epi', quoi: 'gants' });
  if (!e.lunettes) return dit(0, 'Mets les lunettes de protection.', { type: 'epi', quoi: 'lunettes' });
  if (!e.aere) return dit(0, clim ? 'Aère le local : le R32 est inflammable.' : 'Aère le local : le fluide prend la place de l’air.', { type: 'epi', quoi: 'aere' });
  // 1 : arrêter
  if (e.enService) return dit(1, clim ? 'Arrête le climatiseur : touche l’unité extérieure.' : 'Arrête l’installation : touche la régulation.', { type: 'arret' });
  if (!e.consigne) return dit(1, 'Consigne : ouvre et condamne le disjoncteur.', { type: 'disj' });
  if (e.recu === 0) for (const c of BAS) if (!e.verifie[c]) return dit(1, `Vérifie à la clé à cliquet que la tige ${c} est en arrière toute : tourne à gauche jusqu’en butée.`, T('tige' + c, -6));
  if (clim) for (const [v, nom] of [['liq', 'liquide'], ['gaz', 'gaz']]) if (o[v] < 1) return dit(e.demarre ? RECUP : 1, `Rouvre la vanne ${nom} à la clé 6 pans : sinon il reste du fluide derrière.`, T(v, -4));
  // 2 : la bouteille
  if (!e.demarre) {
    const B = e.rack[e.bouteille], bonne = e.rack.findIndex(b => b.fluide === P.fluide && b.contenu + P.charge <= P.max);
    if (!B) return dit(2, `Prends une bouteille de récupération réservée au ${P.fluide}, avec assez de place pour ${P.charge.toFixed(2).replace('.', ',')} kg.`, { type: 'bouteille', i: bonne });
    if (e.bouteille !== bonne && !e.force) return dit(2, B.fluide !== P.fluide ? `Cette bouteille contient du ${B.fluide} : change-la, on ne mélange pas les fluides.` : `Cette bouteille est trop remplie : ${P.max.toFixed(1).replace('.', ',')} kg de fluide au maximum. Change-la.`,
      e.noir === 'vapeur' || e.noir === 'liquide' ? { type: 'noir', vers: null } : { type: 'bouteille', i: bonne });
    if (e.masses.avant === null) return e.tare ? dit(2, 'Appuie sur TARE pour annuler la tare : il faut la masse de la bouteille.', { type: 'tare' }) : dit(2, 'Touche la balance et note la masse de la bouteille.', { type: 'noter' });
    if (!e.tare) return dit(2, 'Fais la TARE : l’écran repart de zéro.', { type: 'tare' });
    return raccorder() || vide() || rotalock() || demarrer();
  }
  return recuperer() || purger() || peser();

  // 3 : raccorder, tout fermé
  function raccorder() {
    const monte = clim ? e.monte.BP : e.monte.BP && e.monte.HP;
    if (!monte) {
      if (!e.monte.BP) for (const v of ['volBP', 'volHP', clim ? 'robinet' : 'vBP', 'vHP', 'vJ', 'vN', 'vapeur', 'liquide']) if (o[v]) return ferme(3, v, ' : on raccorde avec tout fermé');
      if (clim) return e.bouchons.prise ? dit(3, 'Avec la clé, retire le bouchon de la prise de pression.', { type: 'bouchon', ou: 'prise' })
        : dit(3, 'Visse le connecteur rapide sur la prise de pression, robinet fermé.', T('connecteur', 3));
      for (const [c, ou] of [['BP', 'sur la Rotalock d’aspiration'], ['HP', 'sur la Rotalock de la bouteille de stockage']]) if (!e.monte[c]) {
        if (e.tige[c] > 0) return dit(3, `Remets la tige ${c} en arrière toute avant de brancher.`, T('tige' + c, -6));
        return e.bouchons['prise' + c] ? dit(3, `Avec la clé, retire le bouchon de la prise ${c}.`, { type: 'bouchon', ou: 'prise' + c })
          : dit(3, `Visse le flexible ${c === 'BP' ? 'bleu' : 'rouge'} ${ou}.`, T('rac' + c, 3));
      }
    }
    if (!e.filtre) return e.jaune === 'input' ? dit(3, 'Débranche le flexible jaune d’INPUT : il manque le filtre.', { type: 'jaune', vers: null })
      : dit(3, 'Place le filtre déshydrateur sur l’entrée INPUT de la station.', { type: 'filtre' });
    if (e.ofp) return dit(3, 'Touche la station et retire le câble 80 % : notre bouteille n’a pas de flotteur.', { type: 'ofp' });
    if (e.stationVide) return e.jaune === null ? dit(3, 'Branche le flexible jaune sur l’entrée INPUT, après le filtre.', { type: 'jaune', vers: 'input' }) : null;
    return versBouteille(3);
  }
  function versBouteille(etape) {
    if (e.noir === 'vapeur') return null;
    if (o.vN) return ferme(etape, 'vN');
    if (e.noir === 'liquide') return o.liquide ? ferme(etape, 'liquide') : dit(etape, 'Ce flexible va sur la vanne vapeur : débranche-le.', { type: 'noir', vers: null });
    if (e.bouchons.vapeur) return dit(etape, 'Retire le bouchon de la vanne vapeur de la bouteille.', { type: 'bouchon', ou: 'vapeur' });
    return dit(etape, 'Branche le flexible de sortie sur la vanne vapeur de la bouteille.', { type: 'noir', vers: 'vapeur' });
  }
  // 4 : tirer au vide
  function vide() {
    const flex = e.stationVide ? 'noir' : 'jaune', vanne = e.stationVide ? 'vN' : 'vJ', nomFlex = e.stationVide ? 'flexible de sortie' : 'flexible jaune';
    const seuil = e[flex] === 'pompe' ? SOUS_VIDE : 0.1, plein = x => e.v[x].air >= seuil, volumes = clim ? ['bp', 'centre'] : ['bp', 'hp', 'centre']; if (e.stationVide) volumes.push('station', 'sortie');
    const bas = BAS.filter(c => plein('bas' + c));
    if (volumes.some(plein) || bas.length) {
      if (clim ? o.robinet : e.tige.BP > 0.15 || e.tige.HP > 0.15) return clim ? ferme(4, 'robinet') : dit(4, 'Remets la tige en arrière toute pendant le vide.', T(e.tige.BP > 0.15 ? 'tigeBP' : 'tigeHP', -6));
      if (e.stationVide && e.jaune !== 'input') return dit(4, 'Branche le flexible jaune sur l’entrée INPUT.', { type: 'jaune', vers: 'input' });
      if (e[flex] !== 'pompe') {
        if (o[vanne]) return ferme(4, vanne);
        return dit(4, e.stationVide ? 'Les manomètres de la station sont à 0 bar : elle est vide. Branche le flexible de sortie sur la pompe à vide, pour tout tirer ensemble.'
          : `La station est sous pression : elle contient déjà du ${P.fluide}, on ne la tire pas au vide. Branche le flexible jaune sur la pompe à vide, pour le manifold seul.`, { type: flex, vers: 'pompe' });
      }
      if (!o.vJ) return ouvre(4, 'vJ');
      for (const v of VOLANTS) if (o[v] < 1) return ouvre(4, v);
      if (!o[vanne]) return dit(4, `Ouvre aussi ${NOM[vanne]}, côté pompe.`, Q(vanne));
      if (!e.pompe) return dit(4, 'Démarre la pompe à vide.', { type: 'pompe' });
      if (BAS.some(c => o['v' + c])) for (const c of bas) if (!o['v' + c]) return dit(4, `Ouvre la vanne du flexible ${c} pour aspirer l’air piégé.`, Q('v' + c));
      if (volumes.some(plein)) return dit(4, `Attends : ${clim ? 'l’aiguille BP doit' : 'les deux aiguilles doivent'} descendre à −1 bar.`);
      for (const c of bas) if (!o['v' + c]) return dit(4, `Ouvre la vanne du flexible ${c} pour aspirer l’air piégé.`, Q('v' + c));
      return dit(4, 'La pompe aspire l’air piégé sous les vannes.');
    }
    if (e[flex] === 'pompe') {
      for (const c of BAS) if (o['v' + c]) return ferme(4, 'v' + c);
      for (const v of VOLANTS) if (o[v]) return ferme(4, v, ' : le manifold reste au vide');
      if (o[vanne]) return ferme(4, vanne, ' avant d’arrêter la pompe');
      if (e.pompe) return dit(4, 'Arrête la pompe à vide.', { type: 'pompe' });
      return dit(4, `Retire le ${nomFlex} de la pompe à vide.`, { type: flex, vers: null });
    }
    if (e.pompe) return dit(4, 'Arrête la pompe à vide.', { type: 'pompe' });
    if (e.jaune !== 'input') return dit(4, 'Branche le flexible jaune sur l’entrée INPUT, après le filtre.', { type: 'jaune', vers: 'input' });
    return versBouteille(4);
  }
  // 5, chambre froide : ouvrir les Rotalock
  function rotalock() {
    for (const c of BAS) if (e.tige[c] < TIGE[0]) return dit(5, `Avec la clé à cliquet, décolle la tige ${c} et mets-la à mi-course : 3 tours vers la droite.`, T('tige' + c, 3 - e.tige[c]));
    for (const c of BAS) if (e.tige[c] > TIGE[1]) return dit(5, `Reviens en arrière : la tige ${c} se met à mi-course, vers 3 tours.`, T('tige' + c, 3 - e.tige[c]));
    for (const c of BAS) if (!o['v' + c]) return ouvre(5, 'v' + c, ` : le manifold affiche la ${c}`);
  }
  // 5 ou 6 : récupérer
  function sortie(etape) {
    if (!o.vN) return ouvre(etape, 'vN');
    if (e.noir && e.noir !== 'pompe' && o[e.noir] < 1) return ouvre(etape, e.noir);
  }
  function demarrer() {
    for (const v of VOLANTS) if (o[v]) return ferme(RECUP, v, ' : on l’ouvre seulement après le démarrage');
    if (clim && o.robinet < 1) return ouvre(RECUP, 'robinet');
    const s = sortie(RECUP); if (s) return s;
    if (!o.vJ) return ouvre(RECUP, 'vJ');
    if (e.bouton < START[0] || e.bouton > START[1]) return dit(RECUP, 'Touche la station et mets le bouton sur START.', { type: 'bouton', valeur: 1.5 });
    return dit(RECUP, 'Appuie sur marche.', { type: 'marche' });
  }
  function recuperer() {
    const p = pCircuit(e) - 1, coupe = p < -0.1 && e.huile === 0, isole = chemins(e) === 0;
    if (coupe && (isole || !e.marche)) return null;
    if (e.alarme === 'hp') { const s = sortie(RECUP); if (s) return s; }
    if (!e.marche && e.passes && e.huile > 0) return dit(RECUP, 'Circuit vide : la station s’est arrêtée toute seule. Attends quelques minutes et regarde si la pression remonte.');
    if (clim && o.robinet < 1) return ouvre(RECUP, 'robinet');
    for (const c of BAS) { if (e.tige[c] < TIGE[0] || e.tige[c] > TIGE[1]) return dit(RECUP, `Remets la tige ${c} à mi-course, vers 3 tours.`, T('tige' + c, 3 - e.tige[c])); if (!o['v' + c]) return ouvre(RECUP, 'v' + c); }
    const s = sortie(RECUP); if (s) return s;
    if (!o.vJ) return ouvre(RECUP, 'vJ');
    if (e.bouton < 0.9 || e.bouton > 2.5) return dit(RECUP, 'Mets le bouton sur START.', { type: 'bouton', valeur: 1.5 });
    if (!e.marche) return dit(RECUP, e.passes ? 'La pression est revenue : l’huile a rendu du fluide. Remets la station en marche.' : 'Remets la station en marche.', { type: 'marche' });
    for (const v of VOLANTS) if (o[v] < 1) return ouvre(RECUP, v, clim ? '' : v === 'volBP' ? ', puis le volant HP' : ' aussi : les deux ensemble');
    if (e.cogne) return dit(RECUP, 'Ça cogne : la station avale du liquide. Reviens vers START !', { type: 'bouton', valeur: 1.5 });
    if (p < -0.1) return dit(RECUP, 'Le circuit est vide : la station va s’arrêter toute seule.');
    if (e.m > LIQUIDE * P.charge) return e.bouton < 1.58 && !e.aCogne ? dit(RECUP, 'Tourne doucement vers 2. Si ça cogne, reviens vers START.', { type: 'bouton', valeur: 1.65 })
      : dit(RECUP, 'Laisse passer le liquide, bouton près de START. Surveille la balance et la pression de sortie.');
    if (e.bouton < 1.95) return dit(RECUP, 'Il n’arrive plus que du gaz : mets le bouton sur 2, rapide.', { type: 'bouton', valeur: 2 });
    return dit(RECUP, 'La pression descend et la balance monte. Surveille la pression de sortie.');
  }
  // 6 ou 7 : purger la station
  function purger() {
    if (e.purge) return null;
    if (clim && o.robinet) return dit(PURGE, 'La pression ne remonte plus. Ferme le robinet du connecteur pour isoler la station.', geste('robinet', false));
    if (!clim) { if (o.vBP) return dit(PURGE, 'La pression ne remonte plus. Ferme la vanne du flexible BP.', Q('vBP')); if (o.vHP) return ferme(PURGE, 'vHP'); }
    const s = sortie(PURGE); if (s) return s;
    if (!e.marche) return e.bouton < 0.5 ? dit(PURGE, 'Mets le bouton sur START.', { type: 'bouton', valeur: 1.5 }) : dit(PURGE, 'Il reste du liquide dans la station : remets-la en marche.', { type: 'marche' });
    if (e.bouton < 2.7) return dit(PURGE, 'Tourne doucement le bouton sur 3, la purge.', { type: 'bouton', valeur: 3 });
    return dit(PURGE, 'La station se vide dans la bouteille. Attends que le manomètre INPUT soit au vide.');
  }
  // 7 ou 8 : peser et noter
  function peser() {
    if (!e.fiche) {
      if (e.marche) return e.bouton > 0.2 ? dit(PURGE, 'INPUT est au vide : remets le bouton sur 0.', { type: 'bouton', valeur: 0 }) : dit(PURGE, 'Arrête la station.', { type: 'marche' });
      if (e.bouton > 0.2) return dit(PURGE, 'Remets le bouton sur 0.', { type: 'bouton', valeur: 0 });
      if (o.vN) return ferme(PURGE, 'vN');
      for (const v of ['vapeur', 'liquide']) if (o[v]) return ferme(PURGE, v);
      if (e.noir) return dit(PESEE, 'Débranche le flexible de sortie de la bouteille.', { type: 'noir', vers: null });
    }
    for (const v of ['vapeur', 'liquide']) if (!e.bouchons[v]) return dit(PESEE, `Remets le bouchon de la vanne ${v} de la bouteille.`, { type: 'bouchon', ou: v });
    if (clim && e.vis.connecteur > 0) return dit(PESEE, 'Dévisse le connecteur du climatiseur.', T('connecteur', -3));
    if (e.bouchons.prise === false) return dit(PESEE, 'Avec la clé, remets le bouchon de la prise de pression.', { type: 'bouchon', ou: 'prise' });
    if (e.masses.apres === null) return e.tare ? dit(PESEE, 'Touche la balance et appuie sur TARE pour annuler la tare.', { type: 'tare' }) : dit(PESEE, 'Note la masse de la bouteille après récupération.', { type: 'noter' });
    if (!e.fiche) return dit(PESEE, 'Touche le bloc-notes : calcule la masse récupérée et choisis les documents.', { type: 'fiche', masse: arrondi(e.masses.apres - (e.masses.avant || 0)), docs: BONS_DOCS });
    return { etape: PESEE, total: P.etapes, texte: clim ? 'Le climatiseur est vide. Touche « J’ai terminé ».' : 'Le circuit est vide, on peut changer la bouteille de stockage. Touche « J’ai terminé ».', fini: true };
  }
}

return { ERREURS, INSTALL, START, TOURS, DOCS, BONS_DOCS, BOUTEILLE_VIDE, TIGE, TIGE_TROP, nouvelEtat, agir, avancer, bar, abs, balance, lien, chemins, inventaire, pCircuit, consigne, terminer, note, retenues };
})();
if (typeof module !== 'undefined') module.exports = Moteur;
