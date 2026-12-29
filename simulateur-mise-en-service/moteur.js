// Moteur du simulateur de mise en service : état, pressions, erreurs, note, consignes.
// Aucun accès à la page : tout se teste avec  node --test sources/simulateur-mise-en-service/moteur.test.js
const Moteur = (() => {

// ============ RÉGLAGES FACILES À CHANGER ============
const T_REF = 31, DT_TOTAL = 15, MARGE = 15;   // P essai = P saturante R32 à (T réf + ΔT total + marge)
const P_ESSAI = 39.2;        // R32 à 61 °C, bar au manomètre. À changer avec T_REF (voir REGLETTE).
const TOLERANCE = 2;         // bar acceptés en plus ou en moins
// Barème : points retirés sur 20 (chaque erreur ne compte qu'une fois).
const ERREURS = {
  epi: { points: 6, titre: 'Gants et lunettes oubliés', texte: 'Le fluide brûle par le froid et l’azote est sous forte pression. On met les gants et les lunettes avant de commencer.' },
  tropSerre: { points: 3, titre: 'Écrou trop serré', texte: 'Au déclic de la clé dynamométrique, on s’arrête. Trop serré, le collet s’écrase et finira par fuir.' },
  surpression: { points: 3, titre: 'Pression d’essai dépassée', texte: 'Le manodétendeur est réglé trop haut : on risque d’abîmer l’installation. On règle à la pression d’essai, pas plus.' },
  pressionEssai: { points: 3, titre: 'Raccords contrôlés à la mauvaise pression', texte: 'L’eau savonneuse se pulvérise quand l’installation est à la pression d’essai. Trop bas, une petite fuite ne se voit pas.' },
  sansTest: { points: 6, titre: 'Pas de test d’étanchéité complet', texte: 'Avant le tirage au vide, on met l’installation sous azote à la pression d’essai et on contrôle les 4 raccords à l’eau savonneuse.' },
  bouteilleOuverte: { points: 3, titre: 'Flexible débranché, bouteille ouverte', texte: 'On ferme la bouteille d’azote avant de débrancher le flexible jaune.' },
  jetAzote: { points: 3, titre: 'Azote lâché sans chiffon', texte: 'L’azote sort très vite et peut projeter des saletés. On dégaze doucement, dans un chiffon.' },
  azotePompe: { points: 3, titre: 'Pression envoyée vers la pompe à vide', texte: 'Il restait de l’azote sous pression : il abîme le vacuomètre et la pompe. On dégaze d’abord jusqu’à 0 bar.' },
  retourAir: { points: 3, titre: 'L’air est revenu', texte: 'On ferme les vannes avant d’arrêter ou de débrancher la pompe à vide. Sinon le vide est perdu.' },
  sansControle: { points: 3, titre: 'Remontée de pression non contrôlée', texte: 'Vanne de la pompe fermée, on surveille le vacuomètre : la remontée ne doit pas dépasser 3 à 4 mbar.' },
  hpOublie: { points: 3, titre: 'Flexible HP non tiré au vide', texte: 'On tire au vide tout le manifold et aussi le flexible HP : le volant HP est ouvert, la vanne du flexible HP fermée.' },
  sansVide: { points: 6, titre: 'Fluide libéré sans un bon vide', texte: 'Il reste de l’air ou de l’azote dans les liaisons : il se mélange au fluide. On tire au vide, puis on contrôle la remontée.' },
  elecOubliee: { points: 2, titre: 'Raccordement électrique oublié', texte: 'On fait le raccordement électrique pendant le tirage au vide, pour gagner du temps.' },
  sousTension: { points: 6, titre: 'Câble manipulé sous tension', texte: 'Danger d’électrocution. Le disjoncteur doit être coupé pendant le raccordement électrique.' },
  ordre: { points: 2, titre: 'Vanne gaz ouverte en premier', texte: 'On ouvre d’abord la vanne liquide (petit diamètre), puis la vanne gaz (gros diamètre).' },
  fuiteFluide: { points: 6, titre: 'Fluide perdu par un raccord', texte: 'Un écrou flare n’est pas serré au couple : le fluide part dans l’air.' },
  jet: { points: 6, titre: 'Jet de fluide', texte: 'Tu as ouvert une partie sous pression : le fluide est parti dans l’air. C’est interdit et dangereux.' },
  fluidePompe: { points: 6, titre: 'Circuit ouvert vers la pompe à vide', texte: 'Le fluide part dans la pompe à vide. On ferme la vanne BP du manifold et on retire la pompe avant de libérer le fluide.' },
  climVannes: { points: 6, titre: 'Démarrage vannes fermées', texte: 'Le compresseur tourne sans fluide : il chauffe et casse. On ouvre à fond les deux vannes avant la mise en marche.' },
  fuite1: { points: 2, titre: 'Recherche de fuite incomplète', texte: 'Après la mise en marche, on passe le détecteur électronique sur les 4 raccords.' },
  controles: { points: 3, titre: 'Contrôles de fonctionnement incomplets', texte: 'On relève la pression BP, la surchauffe, le sous-refroidissement, la température de soufflage et l’intensité.' },
  robinetTropTot: { points: 3, titre: 'Robinet fermé avant 0 bar', texte: 'Il reste du fluide sous pression dans le flexible. On attend 0 bar au manomètre BP.' },
  sansPumpDown: { points: 6, titre: 'Débranchement sans pump down', texte: 'Le flexible était encore plein de fluide : il est parti dans l’air. On ferme d’abord la vanne liquide et on attend 0 bar.' },
  robinetTropTard: { points: 3, titre: 'Robinet fermé trop tard', texte: 'La BP est passée sous 0 bar : le compresseur tourne en vide et de l’air peut entrer. On ferme le robinet dès 0 bar.' },
  robinetOuvert: { points: 3, titre: 'Connecteur dévissé robinet ouvert', texte: 'À 0 bar, on ferme le robinet du connecteur avant de le dévisser.' },
  mauvaiseVanne: { points: 3, titre: 'Mauvaise vanne fermée', texte: 'Tu as fermé la vanne gaz (gros diamètre). Pour le pump down, on ferme la vanne liquide, celle du petit diamètre.' },
  liqFermee: { points: 6, titre: 'Vanne du climatiseur pas ouverte à fond', texte: 'Le fluide circule mal : le climatiseur ne refroidit pas et le compresseur chauffe. Les deux vannes doivent finir ouvertes à fond.' },
  bouchon: { points: 2, titre: 'Bouchon non remis', texte: 'Les bouchons protègent les vannes et complètent l’étanchéité. On les remet tous les trois.' },
  fuite2: { points: 2, titre: 'Dernière recherche de fuite oubliée', texte: 'Une fois le connecteur débranché, on repasse le détecteur sur la prise de pression et sur la vanne liquide.' },
  documents: { points: 3, titre: 'Documents mal remplis', texte: 'Il faut la fiche d’intervention Cerfa 15497*04 et la fiche de suivi de l’installation, et rien d’autre ici.' },
  rangement: { points: 3, titre: 'Pompe ou manifold mal isolés', texte: 'Après le contrôle du vide, on ferme la vanne BP du manifold et la vanne jaune, puis on arrête et on retire la pompe.' },
  inacheve: { points: 12, titre: 'Exercice inachevé', texte: 'Étapes 1 à 5 : le vide est fait et contrôlé. Étapes 6 à 10 : le climatiseur marche et le connecteur est débranché.' },
};
// Pressions en bar absolu (bar lu au manomètre + 1), R32.
const P_ARRET = 14.7;        // à l'arrêt, 20 °C : 13,7 bar au manomètre
const P_FROID = 9.5;         // BP en marche, mode froid : 8,5 bar au manomètre
const VITESSE_PUMP_DOWN = 0.132;   // 20 secondes de 8,5 à 0 bar
const DEBIT_POMPE = 0.6;     // vide en 30 secondes environ (temps accéléré)
const VIDE_FAIT = 0.001;     // 1 mbar au vacuomètre : le vide ne descend presque plus
const REMONTEE_MAX = 0.004;  // 4 mbar
const DUREE_CONTROLE = 8;    // secondes d'observation, vanne de la pompe fermée
const SEUIL_TOT = 0.5, SEUIL_TARD = -0.3;  // bar au manomètre : robinet fermé trop tôt / trop tard
const FUITE = 0.012;         // débit d'un écrou flare mal serré
const BAR_PAR_TOUR = 10;     // vis du manodétendeur
// tours possibles sur chaque pièce ; écrous flare : déclic à 3 tours, au-delà c'est trop serré
const TOURS = { volBP: 1, volHP: 1, robinet: 1, liq: 4, gaz: 4, connecteur: 3, detente: 6, iL: 3.5, iG: 3.5, eL: 3.5, eG: 3.5 };
const DECLIC = 3, COUPLE = { iL: 16, eL: 16, iG: 38, eG: 38 };   // N·m
const REGLETTE = { 5: 8.5, 10: 10.1, 15: 11.8, 20: 13.7, 25: 15.9, 30: 18.3, 35: 20.9, 40: 23.8, 45: 26.9, 50: 30.4, 52: 31.9, 54: 33.4, 56: 35, 58: 36.6, 60: 38.3, 61: 39.2, 62: 40.1, 63: 41, 64: 41.9, 65: 42.8 };
const DOCUMENTS = { cerfa: ['Fiche d’intervention Cerfa 15497*04', true], suivi: ['Fiche de suivi de l’installation', true], bsff: ['Bordereau de suivi de déchets (BSFF)', false], feu: ['Permis de feu', false] };
// =====================================================

const RACCORDS = ['iL', 'iG', 'eL', 'eG'], CONTROLES = ['bp', 'surchauffe', 'sousRef', 'soufflage', 'intensite'];
// Une faute qui en contient une autre : seule la plus lourde compte.
const CONTIENT = { sansVide: ['sansControle', 'hpOublie'], sansPumpDown: ['robinetTropTot'], jet: ['robinetOuvert'], sansTest: ['pressionEssai'] };
const VOL = { circ: 0.8, bp: 0.06, centre: 0.06, hp: 0.06, vac: 0.02 };   // litres
const PASSAGE = 2, GAZ = ['air', 'n2', 'flu'];

const melange = (air = 0, n2 = 0, flu = 0) => ({ air, n2, flu });
const abs = v => v.air + v.n2 + v.flu, sale = v => v.air + v.n2;
const bar = (e, ou) => abs(e.v[ou]) - 1;
const epiMis = e => e.gants && e.lunettes;

/** exercice : vide (étapes 1-5) | service (6-10) | tout ; mode : guide | evaluation. */
function nouvelEtat(exercice, mode, alea = Math.random) {
  const s = exercice === 'service', o = () => alea() < 0.5 ? 1 : 0, serre = s ? DECLIC : 0;
  const plein = () => s ? melange(0.0025) : melange(1);
  return {
    exercice, mode, t: 0, fini: false, gants: false, lunettes: false,
    // 0 = fermé, 1 = ouvert
    ouv: s ? { volBP: 0, volHP: 0, vHP: 0, vJ: 0, vP: 0, robinet: 1, liq: 0, gaz: 0, bouteille: 0 }
      : { volBP: o(), volHP: o(), vHP: 1, vJ: o(), vP: 0, robinet: 1, liq: 0, gaz: 0, bouteille: 0 },
    serre: { iL: serre, iG: serre, eL: serre, eG: serre }, detente: 0,   // tours
    connecteur: s ? 3 : 0, monte: s, bouchons: { prise: !s, liq: true, gaz: true },
    vacuo: false, jaune: null, chiffon: false, pompe: false,
    cable: s, disj: false, clim: 'arret',
    savon: {}, bulles: {}, mousse: {}, test: s, iso: 0, controle: s, residu: 0.001,
    libere: false, pumpDown: false, detecte: {}, detecteFin: {}, mesures: {}, docs: null,
    v: { circ: plein(), bp: plein(), centre: plein(), hp: plein(), vac: melange(1) },
    jet: 0, jetOu: null, erreurs: [],
  };
}

function signaler(e, code) {
  if (!e.erreurs.some(x => x.code === code)) e.erreurs.push({ code, t: e.t });
}
function jet(e, ou) { e.jet = 1.6; e.jetOu = ou; }

// ---------- écrous flare
const debitFuite = s => s >= DECLIC ? 0 : s < 1 ? 2 : FUITE * (DECLIC - s);
const fuites = e => RACCORDS.filter(n => debitFuite(e.serre[n]) > 0);
const vide = e => sale(e.v.circ) <= REMONTEE_MAX;
/** la pompe et le vacuomètre voient-ils toute l'installation ? */
const chaine = e => e.jaune === 'pompe' && e.ouv.vJ && e.ouv.volBP > 0 && e.monte && e.ouv.robinet > 0;

// ---------- actions de l'élève
const refus = raison => ({ ok: false, raison });
const OK = { ok: true };

function agir(e, a) {
  if (e.fini) return refus('L’exercice est terminé.');
  if (a.type === 'epi') { e[a.quoi] = !e[a.quoi]; return OK; }
  const r = appliquer(e, a);
  if (r.ok) { if (!epiMis(e) && a.type !== 'docs') signaler(e, 'epi'); contacts(e); }
  return r;
}

function appliquer(e, a) {
  const o = e.ouv;
  switch (a.type) {
    case 'quart': return quart(e, a.piece);
    case 'tourner': return tourner(e, a.piece, a.delta);
    case 'bouchon':
      if (a.ou === 'prise' && !e.bouchons.prise && e.connecteur > 0) return refus('Le connecteur est vissé sur la prise de pression.');
      e.bouchons[a.ou] = !e.bouchons[a.ou];
      return OK;
    case 'vacuo': e.vacuo = true; return OK;
    case 'jaune': return jaune(e, a.vers);
    case 'chiffon':
      if (e.jaune) return refus('Le flexible jaune est branché. Le chiffon se met sur son bout libre.');
      e.chiffon = !e.chiffon;
      return OK;
    case 'pompe':
      if (e.pompe && e.jaune === 'pompe' && o.vP && abs(e.v.vac) < 0.5) signaler(e, 'retourAir');
      e.pompe = !e.pompe;
      return OK;
    case 'savon': return savonner(e, a.ou);
    case 'essuyer':
      if (!e.mousse[a.ou]) return refus('Il n’y a pas d’eau savonneuse à essuyer ici.');
      e.mousse[a.ou] = false; e.bulles[a.ou] = false;
      return OK;
    case 'cable':
      if (e.clim === 'froid') return refus('Le climatiseur est en marche.');
      if (e.disj) signaler(e, 'sousTension');
      e.cable = !e.cable;
      return OK;
    case 'disj':
      if (e.clim === 'froid') return refus('Le climatiseur doit rester en marche.');
      e.disj = !e.disj;
      return OK;
    case 'clim':
      if (e.clim === 'froid') return refus('Le climatiseur doit rester en marche, en mode froid.');
      if (!e.cable) return refus('Rien ne se passe : le câble électrique n’est pas raccordé.');
      if (!e.disj) return refus('Rien ne se passe : le disjoncteur est coupé.');
      if (o.liq < 1 || o.gaz < 1) { signaler(e, 'climVannes'); return OK; }   // le compresseur se met en défaut
      e.clim = 'froid';
      return OK;
    case 'detecter':
      if (!e.libere) return refus('Le détecteur électronique sert quand le fluide est dans le circuit.');
      if (RACCORDS.includes(a.ou)) { if (e.clim !== 'froid') return refus('Mets d’abord le climatiseur en marche.'); e.detecte[a.ou] = true; return OK; }
      if (e.connecteur > 0) return refus('Débranche d’abord le connecteur, puis cherche les fuites ici.');
      e.detecteFin[a.ou] = true;
      return OK;
    case 'mesurer':
      if (e.clim !== 'froid' || o.liq < 1 || o.gaz < 1 || Math.abs(abs(e.v.circ) - P_FROID) > 0.5) return refus('Les mesures se font climatiseur en marche, pressions stables.');
      if (a.quoi === 'bp' && !(e.monte && o.robinet)) return refus('Le manomètre BP n’est plus relié au climatiseur.');
      e.mesures[a.quoi] = true;
      return OK;
    case 'docs': e.docs = [...a.choix]; return OK;
  }
  return refus('Geste inconnu.');
}

function quart(e, piece) {
  const o = e.ouv;
  if (piece === 'vP' && !e.vacuo) return refus('Monte d’abord le vacuomètre sur la pompe.');
  o[piece] = o[piece] ? 0 : 1;
  return OK;
}

function jaune(e, vers) {
  const o = e.ouv;
  if (vers && e.jaune) return refus('Le flexible jaune est déjà branché. Touche son bout pour le débrancher.');
  if (vers === 'pompe' && !e.vacuo) return refus('Le vacuomètre se monte d’abord, en série entre la pompe et le flexible.');
  if (!vers && !e.jaune) return refus('Le flexible jaune n’est pas branché.');
  if (e.jaune === 'azote' && o.bouteille) { signaler(e, 'bouteilleOuverte'); jet(e, 'azote'); }
  if (e.jaune === 'pompe') {
    if (o.vJ && abs(e.v.centre) < 0.5) signaler(e, 'retourAir');
    e.v.vac = melange(1);
  }
  e.jaune = vers || null; if (vers) e.chiffon = false;
  return OK;
}

function savonner(e, n) {
  const p = bar(e, 'circ');
  if (e.v.circ.flu > 0.5) return refus('Le fluide est dans le circuit : prends le détecteur électronique.');
  if (p < P_ESSAI - TOLERANCE) signaler(e, 'pressionEssai');
  e.bulles[n] = p > 0.5 && debitFuite(e.serre[n]) > 0;
  e.mousse[n] = true;
  e.savon[n] = p >= P_ESSAI - TOLERANCE && !e.bulles[n];
  if (RACCORDS.every(r => e.savon[r])) e.test = true;
  return OK;
}

// delta en tours, positif = vers la droite. Visser ferme, sauf la molette du connecteur : vissée, elle ouvre.
function tourner(e, piece, delta) {
  if (piece in e.serre) {
    const avant = e.serre[piece];
    // le déclic arrête le geste : il faut insister (nouveau geste) pour trop serrer
    let s = avant < DECLIC ? Math.min(DECLIC, avant + delta) : avant + delta;
    s = Math.max(0, Math.min(TOURS[piece], s)); if (delta > 0 && avant < DECLIC && s > DECLIC * 0.985) s = DECLIC;
    e.serre[piece] = s;
    if (s > DECLIC + 0.15) signaler(e, 'tropSerre');
    if (s < DECLIC) { e.savon[piece] = false; e.test = false; } else e.bulles[piece] = false;
    return OK;
  }
  if (piece === 'detente') {
    e.detente = butee(e.detente + delta, TOURS.detente, delta);
    return OK;
  }
  if (piece === 'connecteur') {
    if (e.bouchons.prise) return refus('Retire d’abord le bouchon de la prise de pression, avec la clé.');
    const c = e.connecteur = butee(e.connecteur + delta, 3, delta);
    if (!e.monte && c === 3) e.monte = true; else if (e.monte && c < 2.5) devisser(e);
    return OK;
  }
  if ((piece === 'liq' || piece === 'gaz') && e.bouchons[piece]) return refus('Retire d’abord le bouchon de la vanne, avec la clé.');
  const avant = e.ouv[piece], sens = piece === 'robinet' ? 1 : -1, pas = sens * delta / TOURS[piece];
  const apres = e.ouv[piece] = butee(avant + pas, 1, pas);
  if (piece === 'liq' || piece === 'gaz') {
    if (!e.libere && apres > 0.02) liberer(e, piece);
    if (piece === 'gaz' && e.libere && apres > avant && apres > 0.1 && e.ouv.liq < 1 && e.clim === 'arret') signaler(e, 'ordre');
  }
  if (piece === 'liq' && apres === 0 && e.clim === 'froid') e.pumpDown = true;
  if (piece === 'gaz' && e.clim === 'froid' && apres < 0.5 && avant >= 0.5) signaler(e, 'mauvaiseVanne');
  if (piece === 'robinet' && avant > 0 && apres === 0 && e.monte && e.pumpDown && bar(e, 'bp') > SEUIL_TOT) signaler(e, 'robinetTropTot');
  return OK;
}
// La fin de course « accroche » : l'élève n'a pas à tomber pile sur la butée.
function butee(x, max, sens) {
  if (sens > 0 && x > max * 0.97) return max;
  if (sens < 0 && x < max * 0.03) return 0;
  return Math.max(0, Math.min(max, x));
}

/** Première ouverture d'une vanne de l'unité extérieure : le fluide entre dans les liaisons. */
function liberer(e, piece) {
  e.libere = true;
  if (!e.test) signaler(e, 'sansTest');
  if (!vide(e)) signaler(e, 'sansVide'); else if (!e.controle) signaler(e, 'sansControle');
  if (sale(e.v.hp) > 0.1) signaler(e, 'hpOublie');
  if (piece === 'gaz') signaler(e, 'ordre');
}

function devisser(e) {
  e.monte = false;
  const pc = bar(e, 'circ'), p = bar(e, 'bp');
  if (e.ouv.robinet) {
    if (e.v.circ.flu > 0.5 && pc > SEUIL_TOT) { signaler(e, e.pumpDown ? 'jet' : 'sansPumpDown'); jet(e, 'prise'); }
    else if (e.libere) signaler(e, 'robinetOuvert'); else if (pc > SEUIL_TOT) { signaler(e, 'jetAzote'); jet(e, 'prise'); }
    return;
  }
  if (p <= SEUIL_TOT) return;
  jet(e, 'prise');
  if (e.v.bp.flu > 0.5) { signaler(e, e.pumpDown ? 'robinetTropTot' : 'sansPumpDown'); e.v.bp = melange(0, 0, 1); }
  else { signaler(e, 'jetAzote'); e.v.bp = melange(0, 1); }
}

/** Fautes liées à ce que les vannes mettent en communication. */
function contacts(e) {
  const o = e.ouv;
  if (e.jaune === 'pompe' && o.vJ) {
    if (e.v.centre.flu > 0.3 || (e.v.circ.flu > 0.3 && e.monte && o.robinet && o.volBP)) signaler(e, 'fluidePompe');
    else if (bar(e, 'centre') > SEUIL_TOT || (o.volBP && bar(e, 'bp') > SEUIL_TOT)) signaler(e, 'azotePompe');
    if (e.pompe && o.vP && !e.test) signaler(e, 'sansTest');
  }
}

// ---------- pressions
function echange(e, a, b, ouverture, h) {
  if (!ouverture) return;
  const A = e.v[a], B = e.v[b], inv = 1 / VOL[a] + 1 / VOL[b];
  const q = (abs(A) - abs(B)) * (1 - Math.exp(-PASSAGE * ouverture * inv * h)) / inv;   // bar·litre de a vers b
  const [S, D, vs, vd] = q > 0 ? [A, B, VOL[a], VOL[b]] : [B, A, VOL[b], VOL[a]];
  const total = abs(S); if (total <= 0) return;
  for (const g of GAZ) { const n = Math.abs(q) * S[g] / total; S[g] -= n / vs; D[g] += n / vd; }
}
/** Volume ouvert sur l'air libre ; k = part échangée pendant le pas de temps. */
function versAir(v, k) {
  const p = abs(v);
  if (p > 1) { const f = 1 - k * (p - 1) / p; for (const g of GAZ) v[g] *= f; } else v.air += (1 - p) * k;
}
function boutLibre(e, n, h) {
  const v = e.v[n], p = abs(v), ou = { bp: 'prise', centre: 'jaune', hp: 'rouge' }[n];
  if (p > 1.5 && v.flu > 0.5) { signaler(e, 'jet'); jet(e, ou); }
  else if (p > 1.5) {
    if (n === 'centre' && e.chiffon) { e.jet = 0.3; e.jetOu = 'chiffon'; } else { signaler(e, 'jetAzote'); jet(e, ou); }
  }
  versAir(v, 1 - Math.exp(-PASSAGE * 0.25 / VOL[n] * h));
}

function avancer(e, dt) {
  if (e.fini) return;
  const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n, o = e.ouv, v = e.v;
  for (let i = 0; i < n; i++) {
    // unité extérieure : elle pousse le fluide dans les liaisons, ou l'aspire
    const c = v.circ, p = abs(c);
    if (e.libere) {
      let d;
      if (e.clim === 'arret') d = 2 * Math.max(o.liq, o.gaz) * (P_ARRET - p);
      else {
        const arrivee = P_FROID * o.gaz + 16 * (1 - o.gaz), k = VITESSE_PUMP_DOWN * (p < 1.5 ? 0.6 : 1);
        d = 0.5 * o.liq * (arrivee - p) - (1 - o.liq) * o.gaz * k * (p - 0.1);
      }
      if (d > 0) c.flu += d * h; else { const f = 1 + d * h / p; for (const g of GAZ) c[g] *= f; }
    }
    // écrous flare mal serrés
    let f = 0; for (const r of RACCORDS) f += debitFuite(e.serre[r]);
    if (f) { if (c.flu > 0.5 && p > 1.5) { signaler(e, 'fuiteFluide'); e.jet = 0.3; e.jetOu = fuites(e)[0]; } versAir(c, 1 - Math.exp(-f * h)); }

    // manifold et flexibles
    if (e.monte) echange(e, 'circ', 'bp', o.robinet, h); else if (o.robinet) boutLibre(e, 'bp', h);
    echange(e, 'bp', 'centre', o.volBP, h);
    echange(e, 'hp', 'centre', o.volHP, h);
    if (o.vHP) boutLibre(e, 'hp', h);
    if (o.vJ && !e.jaune) boutLibre(e, 'centre', h);
    if (o.vJ && e.jaune === 'azote' && o.bouteille) {      // le manodétendeur s'arrête à sa pression de réglage
      const cible = 1 + e.detente * BAR_PAR_TOUR, m = cible - abs(v.centre);
      if (m > 0) v.centre.n2 += m * (1 - Math.exp(-PASSAGE / VOL.centre * h));
    }
    // vacuomètre et pompe
    if (e.jaune === 'pompe') {
      if (o.vJ) echange(e, 'centre', 'vac', 1, h);
      if (o.vP) {
        if (e.pompe) { const k = Math.exp(-DEBIT_POMPE / VOL.vac * h); for (const g of GAZ) v.vac[g] *= k; v.vac.air += 0.0004 * (1 - k); }
        else versAir(v.vac, 1 - Math.exp(-PASSAGE / VOL.vac * h));
      }
    }
    // remontée naturelle (dégazage des parois), pompe isolée
    const observe = chaine(e) && !o.vP && abs(c) < 0.1;
    if (observe) {
      const q = e.residu * (1 - Math.exp(-h / 3)); e.residu -= q; c.air += q; e.iso += h;
      if (e.iso >= DUREE_CONTROLE && abs(v.vac) <= REMONTEE_MAX) e.controle = true;
    } else if (chaine(e) && o.vP) { e.iso = 0; e.controle = false; e.residu = Math.min(0.001, e.residu + h * 0.0001); }

    if (bar(e, 'circ') > P_ESSAI + TOLERANCE && !e.libere) signaler(e, 'surpression');
    if (e.clim === 'froid' && e.monte && o.robinet && bar(e, 'circ') < SEUIL_TARD) signaler(e, 'robinetTropTard');
  }
  e.t += dt;
  e.jet = Math.max(0, e.jet - dt);
}

// ---------- contrôle final
const isole = e => !(e.ouv.volBP || e.ouv.vJ || e.pompe || e.jaune);
const videTermine = e => vide(e) && e.controle && e.test && !fuites(e).length;
const complet = (liste, fait) => liste.every(n => fait[n]);

function terminer(e) {
  if (e.fini) return;
  if (!e.cable) signaler(e, 'elecOubliee');
  if (e.exercice === 'vide') {
    if (e.libere || !videTermine(e)) signaler(e, 'inacheve');
    else { if (!isole(e)) signaler(e, 'rangement'); if (sale(e.v.hp) > 0.1) signaler(e, 'hpOublie'); }
  } else if (e.clim !== 'froid' || e.connecteur > 0) signaler(e, 'inacheve');
  else {
    if (e.ouv.liq < 1 || e.ouv.gaz < 1) signaler(e, 'liqFermee');
    if (!complet(RACCORDS, e.detecte)) signaler(e, 'fuite1');
    if (!complet(CONTROLES, e.mesures)) signaler(e, 'controles');
    if (!(e.bouchons.prise && e.bouchons.liq && e.bouchons.gaz)) signaler(e, 'bouchon');
    if (!complet(['prise', 'liq'], e.detecteFin)) signaler(e, 'fuite2');
    if (!docsJustes(e)) signaler(e, 'documents');
  }
  e.fini = true;
}
const docsJustes = e => !!e.docs && Object.entries(DOCUMENTS).every(([k, d]) => d[1] === e.docs.includes(k));

/** Erreurs qui comptent dans la note (sans celles contenues dans une plus lourde). */
function retenues(e) {
  const caches = e.erreurs.flatMap(x => CONTIENT[x.code] || []);
  return e.erreurs.filter(x => !caches.includes(x.code));
}
const note = e => Math.max(0, 20 - retenues(e).reduce((s, x) => s + ERREURS[x.code].points, 0));

/** Tours faits vers la droite depuis la butée de gauche. */
const tours = (e, n) => n === 'connecteur' ? e.connecteur : n === 'detente' ? e.detente : n in e.serre ? e.serre[n]
  : (n === 'robinet' ? e.ouv.robinet : 1 - e.ouv[n]) * TOURS[n];

// ---------- consignes du mode guidé : la première chose qui reste à faire
const T = (piece, delta) => ({ type: 'tourner', piece, delta });
const Q = piece => ({ type: 'quart', piece });
const FERMER = { volBP: T('volBP', 1), volHP: T('volHP', 1), robinet: T('robinet', -1), vHP: Q('vHP'), vJ: Q('vJ'), vP: Q('vP') };
const OUVRIR = { volBP: T('volBP', -1), volHP: T('volHP', -1), robinet: T('robinet', 1), vJ: Q('vJ'), vP: Q('vP') };
const NOM = {
  volBP: 'le volant BP du manifold', volHP: 'le volant HP du manifold', robinet: 'le robinet du connecteur', vHP: 'la vanne du flexible HP', vJ: 'la vanne du flexible jaune', vP: 'la vanne de la pompe à vide',
  iL: 'petit écrou de l’unité intérieure', iG: 'gros écrou de l’unité intérieure', eL: 'petit écrou de l’unité extérieure', eG: 'gros écrou de l’unité extérieure',
};
const ORDRE_MESURES = [['bp', 'la pression, sur le manomètre BP'], ['surchauffe', 'la surchauffe, sur le gros tube près de l’unité extérieure'], ['sousRef', 'le sous-refroidissement, sur l’unité extérieure'], ['soufflage', 'la température de soufflage, sur l’unité intérieure'], ['intensite', 'l’intensité absorbée, sur le câble électrique']];

function consigne(e) {
  const dit = (etape, texte, action) => ({ etape, total: 10, texte, action, fini: false });
  const fin = (etape, texte) => ({ etape, total: 10, texte, fini: true });
  const debut = e.exercice === 'service' ? 6 : 1;
  if (!e.gants) return dit(debut, 'Mets les gants : le fluide brûle par le froid.', { type: 'epi', quoi: 'gants' });
  if (!e.lunettes) return dit(debut, 'Mets les lunettes de protection.', { type: 'epi', quoi: 'lunettes' });
  return e.libere ? consigneService(e, dit, fin) : consignePreparation(e, dit, fin);
}

function consignePreparation(e, dit, fin) {
  const o = e.ouv, v = e.v;
  const ferme = (etape, p, suite = '') => dit(etape, `Ferme ${NOM[p]}${suite}.`, FERMER[p]);
  const ouvre = (etape, p, suite = '') => dit(etape, `Ouvre ${NOM[p]}${suite}.`, OUVRIR[p]);
  for (const r of RACCORDS) if (e.serre[r] < DECLIC)
    return dit(e.bulles[r] ? 3 : 1, `${e.bulles[r] ? 'Des bulles : ça fuit ! Resserre' : 'Clé dynamométrique : serre'} le ${NOM[r]} jusqu’au déclic.`, T(r, DECLIC - e.serre[r]));
  const pret = videTermine(e);
  if (!e.monte) {
    if (e.bouchons.prise) return dit(2, 'Avec la clé, retire le bouchon de la prise de pression.', { type: 'bouchon', ou: 'prise' });
    if (o.robinet < 1) return dit(2, 'Ouvre le robinet du connecteur : on le visse en position ouverte.', OUVRIR.robinet);
    return dit(2, 'Robinet en position ouverte, visse le connecteur rapide sur la prise de pression de la vanne gaz.', T('connecteur', 3 - e.connecteur));
  }
  if (o.vHP) return ferme(2, 'vHP', ' : elle reste fermée et bouchée');
  if (!pret && o.robinet < 1) return ouvre(2, 'robinet');

  if (!e.test) {                                              // étape 3 : azote
    if (e.jaune === 'pompe') {
      if (e.pompe) return dit(3, 'Arrête la pompe : l’étanchéité n’est pas encore contrôlée.', { type: 'pompe' });
      return dit(3, 'Débranche le flexible jaune de la pompe : on commence par l’azote.', { type: 'jaune' });
    }
    if (!e.jaune) return dit(3, 'Branche le flexible jaune à la sortie du manodétendeur.', { type: 'jaune', vers: 'azote' });
    if (o.volBP < 1) return ouvre(3, 'volBP');
    if (!o.vJ) return ouvre(3, 'vJ');
    if (!o.bouteille) return dit(3, 'Ouvre la bouteille d’azote.', Q('bouteille'));
    const regle = e.detente * BAR_PAR_TOUR;
    if (Math.abs(regle - P_ESSAI) > 1) return dit(3, `Règle le manodétendeur à la pression d’essai : ${T_REF} + ${DT_TOTAL} + ${MARGE} = ${T_REF + DT_TOTAL + MARGE} °C, soit ${Math.round(P_ESSAI)} bar en R32.`, T('detente', P_ESSAI / BAR_PAR_TOUR - e.detente));
    if (bar(e, 'circ') < P_ESSAI - TOLERANCE + 0.5) return dit(3, 'L’azote remplit les liaisons. Attends la pression d’essai…');
    for (const r of RACCORDS) if (!e.savon[r]) return dit(3, `Pulvérise l’eau savonneuse sur le ${NOM[r]}.`, { type: 'savon', ou: r });
  }
  if (!pret) for (const r of RACCORDS) if (e.mousse[r]) return dit(3, `Pas de bulles, c’est étanche. Essuie le ${NOM[r]} avec le chiffon.`, { type: 'essuyer', ou: r });
  if (!pret && (bar(e, 'circ') > 0.2 || bar(e, 'centre') > 0.2 || e.jaune === 'azote')) {      // dégazage
    if (o.bouteille) return dit(3, 'Le contrôle est fini. Ferme la bouteille d’azote.', Q('bouteille'));
    if (e.jaune === 'azote') return o.vJ ? ferme(3, 'vJ') : dit(3, 'Débranche le flexible jaune du manodétendeur.', { type: 'jaune' });
    if (e.jaune) return o.vJ ? ferme(3, 'vJ') : dit(3, 'Débranche le flexible jaune de la pompe : il reste de l’azote.', { type: 'jaune' });
    if (!e.chiffon) return dit(3, 'Mets un chiffon sur le bout du flexible jaune.', { type: 'chiffon' });
    if (o.volBP < 1) return ouvre(3, 'volBP');
    if (!o.vJ) return ouvre(3, 'vJ', ' : l’azote se dégaze dans le chiffon');
    return dit(3, 'L’azote se dégaze dans le chiffon. Attends 0 bar…');
  }
  if (!pret) {                                                // étapes 4 et 5 : vide et remontée
    if (!e.vacuo) return dit(4, 'Monte le vacuomètre sur la vanne de la pompe à vide.', { type: 'vacuo' });
    if (!e.jaune) return dit(4, 'Branche le flexible jaune sur le vacuomètre.', { type: 'jaune', vers: 'pompe' });
    for (const p of ['vJ', 'volBP', 'volHP']) if (o[p] < 1) return ouvre(4, p, p === 'volHP' ? ' : on tire aussi le flexible HP' : '');
    const bas = abs(v.circ) <= REMONTEE_MAX;
    if (!o.vP && bas) return dit(5, `Surveille la remontée au vacuomètre : pas plus de 3 à 4 mbar. Encore ${Math.max(1, Math.ceil(DUREE_CONTROLE - e.iso))} s…`);
    if (!e.pompe) return dit(4, 'Démarre la pompe à vide.', { type: 'pompe' });
    if (!o.vP) return ouvre(4, 'vP');
    if (!e.cable) return e.disj ? dit(4, 'Coupe le disjoncteur avant de toucher au câble.', { type: 'disj' })
      : dit(4, 'Pendant que la pompe tourne, fais le raccordement électrique.', { type: 'cable' });
    if (abs(v.vac) > VIDE_FAIT) return dit(4, 'On tire au vide tant que le vacuomètre descend. Attends 1 mbar…');
    return ferme(5, 'vP', ' pour contrôler la remontée');
  }
  if (o.volBP) return ferme(5, 'volBP', ' : le vide est bon');
  if (o.vJ) return ferme(5, 'vJ');
  if (e.pompe) return dit(5, 'Arrête la pompe à vide.', { type: 'pompe' });
  if (e.jaune) return dit(5, 'Débranche le flexible jaune : le vacuomètre et la pompe sont retirés.', { type: 'jaune' });
  if (!e.cable) return dit(5, 'Fais le raccordement électrique.', { type: 'cable' });
  if (e.exercice === 'vide') return fin(5, 'L’installation est étanche et sous vide. Touche « J’ai terminé ».');
  if (e.bouchons.liq) return dit(6, 'Avec la clé, retire le bouchon de la vanne liquide (petit diamètre).', { type: 'bouchon', ou: 'liq' });
  return dit(6, 'Clé 6 pans : ouvre à fond la vanne liquide, le petit diamètre.', T('liq', -4));
}

function consigneService(e, dit, fin) {
  const o = e.ouv;
  for (const r of RACCORDS) if (e.serre[r] < DECLIC) return dit(6, `Ça fuit ! Serre vite le ${NOM[r]} jusqu’au déclic.`, T(r, DECLIC - e.serre[r]));
  if (e.exercice === 'vide') return fin(5, 'Le fluide est déjà libéré : l’exercice s’arrêtait avant. Touche « J’ai terminé ».');
  if (o.volBP) return dit(6, `Ferme ${NOM.volBP}.`, FERMER.volBP);
  if (o.vJ) return dit(6, `Ferme ${NOM.vJ}.`, FERMER.vJ);
  if (e.jaune) return dit(6, 'Débranche le flexible jaune.', { type: 'jaune' });
  if (e.pompe) return dit(6, 'Arrête la pompe à vide.', { type: 'pompe' });
  const ouvrir = (etape, p, nom) => e.bouchons[p] ? dit(etape, `Avec la clé, retire le bouchon de la vanne ${nom}.`, { type: 'bouchon', ou: p })
    : dit(etape, `Clé 6 pans : ouvre à fond la vanne ${nom}.`, T(p, -4));
  if (e.clim === 'arret') {
    if (o.liq < 1) return ouvrir(6, 'liq', 'liquide (petit diamètre)');
    if (o.gaz < 1) return ouvrir(6, 'gaz', 'gaz (gros diamètre)');
    if (bar(e, 'circ') < 10) return dit(6, 'Le fluide entre dans les liaisons : la pression monte au manomètre BP…');
    if (!e.cable) return e.disj ? dit(7, 'Coupe le disjoncteur avant de toucher au câble.', { type: 'disj' }) : dit(7, 'Fais le raccordement électrique.', { type: 'cable' });
    if (!e.disj) return dit(7, 'Le fluide est dans le circuit. Enclenche le disjoncteur.', { type: 'disj' });
    return dit(7, 'Avec la télécommande, mets le climatiseur en marche, en mode froid.', { type: 'clim' });
  }
  if (o.gaz < 1) return ouvrir(9, 'gaz', 'gaz (gros diamètre)');
  if (e.monte && !e.pumpDown) {
    for (const r of RACCORDS) if (!e.detecte[r]) return dit(7, `Passe le détecteur électronique sur le ${NOM[r]}.`, { type: 'detecter', ou: r });
    const reste = ORDRE_MESURES.filter(m => !e.mesures[m[0]]);
    if (reste.length) {
      if (o.robinet < 1) return dit(8, `Ouvre ${NOM.robinet}.`, OUVRIR.robinet);
      if (Math.abs(abs(e.v.circ) - P_FROID) > 0.4) return dit(8, 'Attends que la pression se stabilise…');
      return dit(8, `Mesure ${reste[0][1]}.`, { type: 'mesurer', quoi: reste[0][0] });
    }
    if (e.bouchons.liq) return dit(9, 'Avec la clé, retire le bouchon de la vanne liquide.', { type: 'bouchon', ou: 'liq' });
    return dit(9, 'Ferme la vanne liquide (petit diamètre) : c’est le pump down.', T('liq', 4));
  }
  if (e.monte) {
    if (o.robinet) {
      if (o.liq > 0) return e.bouchons.liq ? ouvrir(9, 'liq', 'liquide') : dit(9, 'Ferme la vanne liquide avec la clé 6 pans.', T('liq', 4));
      if (bar(e, 'bp') > 0.15) return dit(9, 'Surveille le manomètre BP et attends 0 bar.');
      return dit(9, '0 bar : ferme tout de suite le robinet du connecteur.', FERMER.robinet);
    }
    if (bar(e, 'bp') > SEUIL_TOT) return dit(9, 'Il reste de la pression dans le flexible : rouvre le robinet du connecteur.', OUVRIR.robinet);
  }
  if (o.liq < 1) return e.bouchons.liq ? ouvrir(9, 'liq', 'liquide') : dit(9, 'Rouvre la vanne liquide à fond : le fluide circule de nouveau.', T('liq', -4));
  if (e.connecteur > 0) return dit(9, e.monte ? 'Dévisse le connecteur : aucune perte de fluide.' : 'Finis de dévisser le connecteur.', T('connecteur', -3));
  for (const [ou, nom] of [['prise', 'la prise de pression'], ['liq', 'la vanne liquide'], ['gaz', 'la vanne gaz']])
    if (!e.bouchons[ou]) return dit(9, `Avec la clé, remets le bouchon de ${nom}.`, { type: 'bouchon', ou });
  if (!e.detecteFin.prise) return dit(9, 'Repasse le détecteur sur la prise de pression.', { type: 'detecter', ou: 'prise' });
  if (!e.detecteFin.liq) return dit(9, 'Repasse le détecteur sur la vanne liquide.', { type: 'detecter', ou: 'liq' });
  if (!e.docs) return dit(10, 'Remplis les documents obligatoires.', { type: 'docs', choix: ['cerfa', 'suivi'] });
  if (!docsJustes(e)) return dit(10, 'Ce ne sont pas les bons documents. Reprends le porte-documents.', { type: 'docs', choix: ['cerfa', 'suivi'] });
  return fin(10, 'La mise en service est finie. Touche « J’ai terminé ».');
}

return { ERREURS, TOURS, DECLIC, COUPLE, BAR_PAR_TOUR, P_ESSAI, T_REF, DT_TOTAL, MARGE, REGLETTE, DOCUMENTS, RACCORDS, nouvelEtat, agir, avancer, bar, abs, tours, debitFuite, consigne, terminer, note, retenues, signaler };
})();
if (typeof module !== 'undefined') module.exports = Moteur;
