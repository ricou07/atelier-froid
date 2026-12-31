// Règles du simulateur de dépannage : organes, sécurité, réparations, note.
// Aucun accès à la page : tout se teste avec  node --test sources/simulateur-depannage/moteur.test.js
if (typeof require !== 'undefined') { globalThis.Elec = require('./elec.js'); globalThis.Froid = require('./froid.js'); globalThis.Pannes = require('./pannes.js'); globalThis.Procedures = require('./procedures.js'); }
const Moteur = (() => {

// ============ RÉGLAGES FACILES À CHANGER ============
// Barème : points retirés sur 20. « fois » : nombre maximal de fois où la faute compte.
const ERREURS = {
  epiElec: { points: 4, titre: 'Protections électriques oubliées', texte: 'Sous tension, on porte les gants isolants et l’écran facial avant d’approcher les pointes ou la pince.' },
  epiFroid: { points: 3, titre: 'Gants et lunettes oubliés', texte: 'Le fluide brûle par le froid. On met les gants et les lunettes avant de toucher au circuit.' },
  ohmTension: { points: 4, titre: 'Ohmmètre sous tension', texte: 'On ne mesure une résistance que hors tension, après la consignation. Sinon l’appareil est détruit et tu risques un arc électrique.' },
  sousTension: { points: 8, titre: 'Intervention sans consignation', texte: 'Avant de toucher à une pièce : Q1 ouvert, cadenas posé et vérification d’absence de tension (VAT). Ici, tu risquais l’électrocution.' },
  sansVat: { points: 3, titre: 'VAT oubliée', texte: 'Q1 ouvert et cadenassé ne suffit pas. On vérifie l’absence de tension avant de toucher aux conducteurs.' },
  inutile: { points: 3, fois: 3, titre: 'Pièce changée pour rien', texte: 'Cette pièce était en bon état. On mesure d’abord, on remplace ensuite.' },
  appoint: { points: 6, titre: 'Appoint sans chercher la fuite', texte: 'Il est interdit de recharger un circuit qui fuit. On trouve la fuite, on la répare, puis on recharge.' },
  rearme: { points: 2, titre: 'Réarmement sans mesure', texte: 'Une protection qui a déclenché signale un défaut. On fait au moins une mesure avant de réarmer.' },
  sansMesure: { points: 4, titre: 'Réparation sans mesure', texte: 'Tu as réparé sans aucune mesure. Un diagnostic se prouve avec des valeurs.' },
  nonControle: { points: 3, titre: 'Remise en service non contrôlée', texte: 'Après la réparation, on enlève le cadenas, on remet en marche et on vérifie que l’installation régule normalement avant de partir.' },
  ordrePose: { points: 2, fois: 2, titre: 'Pose des manos : étape sautée', texte: 'Tiges en arrière, flexibles vissés, tirage au vide, pompe isolée, puis tiges décollées.' },
  ordreDepose: { points: 2, fois: 2, titre: 'Dépose des manos : étape sautée', texte: 'Vanne HP fermée, HP vidée dans la BP, pump down, contacteur forcé à 0,1 bar, tiges en arrière toute, puis on dévisse.' },
  ordreFluide: { points: 2, fois: 2, titre: 'Récupération ou charge : étape sautée', texte: 'On pèse, on raccorde, on tire au vide, on récupère, on répare, on contrôle à l’azote, on tire au vide, on charge en liquide et on repèse.' },
  manosRestes: { points: 2, titre: 'Manos laissés sur l’installation', texte: 'Avant de partir, on dépose les manos avec un pump down, on remet les bouchons et on cherche les fuites.' },
  calculSh: { points: 4, titre: 'Surchauffe absente ou fausse', texte: 'Surchauffe = température au bulbe (T1) moins température d’évaporation lue avec la BP, sur la courbe de rosée.' },
  calculSr: { points: 4, titre: 'Sous-refroidissement absent ou faux', texte: 'Sous-refroidissement = température de condensation lue avec la HP, sur la courbe de bulle, moins T5.' },
  circuit: { points: 8, titre: 'Circuit laissé en plan', texte: 'La récupération ou la charge n’est pas finie : l’installation ne peut pas fonctionner.' },
  nonRepare: { points: 12, titre: 'Panne non réparée', texte: 'La cause de la panne est toujours là.' },
};
// Une faute qui en contient une autre : seule la plus lourde compte.
const CONTIENT = { sousTension: ['sansVat'], circuit: ['nonControle', 'manosRestes'], nonRepare: ['nonControle'] };
const R = { consigne: 2, differentiel: 3, bpArret: .5, bpMarche: 1.8, hpVentArret: 6.5, hpVentMarche: 8.5, hpSecu: 16, thermique: 5.2 };   // °C, K et bar au manomètre, A. Pressions données au R134a
const TOLERANCE = 1.5;            // K : écart accepté sur la surchauffe et le sous-refroidissement
const CONTROLE = 40;              // secondes de marche normale demandées après la réparation
// =====================================================

/** Mêmes réglages pour un autre fluide : on garde les températures, on change les pressions. */
function reglages(fl) {
  if (fl === 'R134a') return { ...R };
  const regle = (p, courbe, pas) => Math.round(Froid.rel(Froid.pression(fl, courbe, Froid.tsat(p + Froid.ATM))) / pas) * pas, r = { ...R };
  for (const k of ['bpArret', 'bpMarche']) r[k] = regle(R[k], 'rosee', .1); for (const k of ['hpVentArret', 'hpVentMarche', 'hpSecu']) r[k] = regle(R[k], 'bulle', .5);
  return r;
}
/** Remplace {fluide}, {bpArret}… dans un texte. */
const texte = (e, s) => s.replace(/\{(\w+)\}/g, (_, k) => k === 'fluide' ? e.fluide : e.R[k].toFixed(1).replace('.0', '').replace('.', ','));

// gestes possibles : type 'piece' = consignation exigée, 'fluide' = consignation + protections du froid, 'geste' = sans consignation
const COMPOSANTS = {
  M2: { nom: 'Compresseur M2', plaque: 'Hermétique à piston, {fluide}, 230 V 50 Hz, 4,7 A', gestes: { remplacer: ['Remplacer le compresseur', 'fluide'] } },
  M3: { nom: 'Ventilateur du condenseur M3', plaque: '230 V 50 Hz, 75 W, 0,5 A', gestes: { remplacer: ['Remplacer le moteur', 'piece'] } },
  M1: { nom: 'Ventilateur de l’évaporateur M1', plaque: '230 V 50 Hz, 45 W, 0,33 A', gestes: { remplacer: ['Remplacer le moteur', 'piece'] } },
  condenseur: { nom: 'Condenseur', gestes: { nettoyer: ['Nettoyer les ailettes', 'piece'] } },
  evaporateur: { nom: 'Évaporateur', gestes: { degivrer: ['Dégivrer complètement', 'piece'] } },
  detendeur: { nom: 'Détendeur thermostatique', plaque: '{fluide}, égalisation interne', gestes: { bulbe: ['Refixer le bulbe et l’isoler', 'geste'], remplacer: ['Remplacer le détendeur', 'fluide'] } },
  filtre: { nom: 'Filtre déshydrateur', gestes: { remplacer: ['Remplacer le filtre', 'fluide'] } },
  voyant: { nom: 'Voyant liquide', gestes: {} },
  EV1: { nom: 'Électrovanne EV1', plaque: 'Bobine 230 V 50 Hz, 9 W', gestes: { bobine: ['Remplacer la bobine', 'piece'], corps: ['Remplacer le corps de vanne', 'fluide'] } },
  fluide: { nom: 'Bouteille liquide et charge', plaque: '{fluide}, charge 2,5 kg', gestes: { fuite: ['Récupérer, réparer la fuite et recharger', 'fluide'], recharge: ['Récupérer et recharger à la plaque', 'fluide'], appoint: ['Faire un simple appoint de fluide', 'fluide'] } },
  B1: { nom: 'Pressostat HP sécurité B1', plaque: 'Coupure {hpSecu} bar, réarmement manuel', gestes: { rearmer: ['Réarmer', 'geste'], remplacer: ['Remplacer le pressostat', 'piece'] } },
  B2: { nom: 'Pressostat HP régulation B2', plaque: 'Marche {hpVentMarche} bar, arrêt {hpVentArret} bar', gestes: { remplacer: ['Remplacer le pressostat', 'piece'] } },
  B5: { nom: 'Pressostat BP régulation B5', plaque: 'Marche {bpMarche} bar, arrêt {bpArret} bar', gestes: { remplacer: ['Remplacer le pressostat', 'piece'] } },
  B3: { nom: 'Thermostat B3', plaque: 'Arrêt à la consigne, marche 3 K au-dessus', gestes: { moins: ['Consigne − 1 °C', 'geste'], plus: ['Consigne + 1 °C', 'geste'], remplacer: ['Remplacer le thermostat', 'piece'] } },
  Q1: { nom: 'Interrupteur-sectionneur général Q1', plaque: 'Vario, 3 pôles, poignée cadenassable', gestes: { basculer: ['Manœuvrer Q1', 'geste'], cadenas: ['Poser ou retirer le cadenas', 'geste'], vat: ['Faire la VAT en aval de Q1', 'geste'] } },
  Q2: { nom: 'Sectionneur porte-fusibles Q2', plaque: 'LS1D32, 10 × 38 : aM 8 A sur la phase, barrette sur le neutre', gestes: { basculer: ['Manœuvrer Q2', 'geste'] } },
  F2: { nom: 'Porte-fusible commande F2', plaque: 'STI 1P+N, 8,5 × 31,5 : gG 2 A sur la phase', gestes: { basculer: ['Manœuvrer F2', 'geste'] } },
  KM1: { nom: 'Contacteur KM1', plaque: 'LC1D09 P7, bobine 230 V 50 Hz, AC-3 9 A', gestes: { forcer: ['Appuyer au tournevis isolé, ou relâcher', 'geste'], remplacer: ['Remplacer le contacteur', 'piece'] } },
  F1: { nom: 'Relais thermique F1', plaque: 'LRD10, embroché sous KM1, plage 4 à 6 A, réarmement manuel', gestes: { rearmer: ['Réarmer', 'geste'], regler: ['Régler sur l’intensité des plaques', 'geste'] } },
  S1: { nom: 'Commutateur S1 marche / arrêt', gestes: { basculer: ['Tourner S1', 'geste'] } },
  S2: { nom: 'Commutateur S2 ventilation forcée', gestes: { basculer: ['Tourner S2', 'geste'] } },
  H1: { nom: 'Voyant H1, ventilation forcée', gestes: {} }, H2: { nom: 'Voyant H2, défaut haute pression', gestes: {} },
  H3: { nom: 'Voyant H3, défaut thermique', gestes: {} }, H4: { nom: 'Voyant H4, commande sous tension', gestes: {} },
  PE: { nom: 'Borne de terre', gestes: {} },
  ...Object.fromEntries(Elec.BORNIER.map(x => [x, { nom: 'Borne ' + x, gestes: { resserrer: ['Resserrer les fils de la borne', 'piece'] } }])),
};

/** panne : identifiant de pannes.js ; mode : guide | evaluation ; fluide : clé de Froid.FLUIDES. */
function nouvelEtat(panne, mode, fluide = 'R134a') {
  const P = Pannes.trouver(panne), d = structuredClone(P.d); d.fluide ||= {}; d.fils ||= {}; d.coupes ||= {}; d.contacts ||= {};
  const depart = P.depart || [];
  const e = {
    panne, mode, fluide, R: reglages(fluide), proc: null, gele: false, apport: 1, lu: null, repos: Froid.rel(Froid.pression(fluide, 'bulle', Froid.TA)), calcul: null, ref: null, t: 0, fini: false, d, erreurs: [], mesures: 0, indices: 0, repare: panne === 'aucune', controle: 0,
    epi: { froid: false, elec: false }, Q1: 1, Q2: 1, F2: 1, S1: 1, S2: 0, cadenas: false, vat: false, force: false,
    consigne: R.consigne, reglage: d.reglageF1 || R.thermique, chaleur: depart.includes('F1') ? 1.1 : 0,
    F1: depart.includes('F1'), B1: depart.includes('B1'), B2: false, B3: false, B5: false, KM1: false, manos: { BP: false, HP: false },
    f: Froid.etat(P.tch ?? 12, d.fluide, fluide), cle: '', r: null,
  };
  e.f.stable = panne === 'aucune';
  // l'installation est restée arrêtée : la BP est celle du dernier arrêt
  if (depart.length || ['bobineEV', 'filX10', 'B3'].includes(panne)) { e.f.bp = Froid.ATM + .7; e.f.me = 0; }
  if (panne === 'M1' || panne === 'auxKM1') e.f.givre = .35;
  avancer(e, .1);
  if (!depart.length) for (let i = 0; i < 1500; i++) avancer(e, .1);   // l'élève arrive, l'installation tourne depuis un moment
  else e.chaleur = panne === 'M2bloque' ? 1.1 : e.chaleur;
  e.t = 0; e.controle = 0; e.erreurs = []; e.ref = null;
  return e;
}

const bar = (e, c) => Froid.rel(Froid.pressions(e.f, e.d.fluide)[c]);
/** Ce que le manifold affiche : pendant un geste, ses flexibles ne sont pas toujours reliés au circuit. */
const lecture = (e, c) => e.proc && e.proc.P ? e.proc.P[c] : bar(e, c);
const consigne = e => !e.Q1 && e.cadenas && e.vat;

/** Position de tous les contacts, d'après les organes. */
function contacts(e) {
  const c = { Q1: e.Q1, Q2: e.Q2, F2: e.F2, S1: e.S1, S2: e.S2, KM1: e.KM1 || e.force, KM1nc: !(e.KM1 || e.force), F1nc: !e.F1, F1no: e.F1, B1nc: !e.B1, B1no: e.B1, B2: e.B2, B3: e.B3, B5: e.B5 };
  for (const k in e.d.contacts) c[k] = e.d.contacts[k];
  return c;
}
/** Réseau électrique à jour ; recalculé seulement si quelque chose a changé. */
function reseau(e) {
  for (let i = 0; i < 4; i++) {
    const ferme = contacts(e), p = Math.round(e.f.pel / 4) * 4, cos = Math.round((.6 + Math.min(.24, p / 4000)) * 1000) / 1000;
    const cle = JSON.stringify([ferme, p, Object.keys(e.d.fils), e.d.coupes, e.d.bloque, e.d.rPole, e.d.auxHS]);
    if (cle !== e.cle || !e.r) { e.cle = cle; e.r = Elec.resoudre({ ferme, m2: { p, cos }, coupes: e.d.coupes, rFil: e.d.fils, rPole: e.d.rPole, auxHS: e.d.auxHS, bloque: e.d.bloque }); }
    const colle = !e.d.coupes.KM1 && Elec.tension(e.r, 'KM1:A1', 'KM1:A2') > 170;
    if (colle === e.KM1) break; e.KM1 = colle;
  }
  return e.r;
}
/** Ce qui tourne ou s'ouvre vraiment. */
function marche(e) {
  const r = e.r, u = k => e.d.coupes[k] ? 0 : Elec.tension(r, Elec.RECEPTEURS[k].a, Elec.RECEPTEURS[k].b);
  return { compresseur: u('M2') > 150 && !e.d.bloque, grogne: u('M2') > 150 && !!e.d.bloque, vc: u('M3') > 120, ve: u('M1') > 120, ev: u('EV1') > 170 || !!e.d.evOuverte, H1: u('H1') > 100, H2: u('H2') > 100, H3: u('H3') > 100, H4: u('H4') > 100, KM1: e.KM1 || e.force };
}

function avancer(e, dt) {
  if (e.fini) return;
  for (let reste = dt; reste > 1e-6; reste -= .1) pas(e, Math.min(.1, reste));
}
function pas(e, dt) {
  e.t += dt;
  if (e.proc && e.proc.cours) derouler(e, dt);
  if (e.gele) { e.chaleur -= e.chaleur * dt / 90; reseau(e); return; }       // circuit vide ou en pump down : la procédure pilote les pressions
  const f = e.f, R = e.R, hp = bar(e, 'HP'), bp = bar(e, 'BP');
  // ---- automatismes
  if (hp >= R.hpSecu) e.B1 = true;
  if (hp >= R.hpVentMarche) e.B2 = true; else if (hp <= R.hpVentArret) e.B2 = false;
  if (bp >= R.bpMarche) e.B5 = true; else if (bp <= R.bpArret) e.B5 = false;
  if (f.tch >= e.consigne + R.differentiel) e.B3 = true; else if (f.tch <= e.consigne) e.B3 = false;
  reseau(e);
  const i = Math.max(Elec.courant(e.r, 'F1:6>X4:h'), Elec.courant(e.r, 'F1:2>X3:h')) / e.reglage;
  e.chaleur += (i * i - e.chaleur) * dt / 90;
  if (e.chaleur > 1.13 && !e.F1) { e.F1 = true; reseau(e); }
  const m = marche(e); f.d = e.d.fluide;
  // charge en cours : de 70 % à 100 % à la balance, le modèle va du manque de fluide (bulles au voyant) à la charge complète
  Froid.avancer(f, m, e.apport === 1 ? e.d.fluide : { ...e.d.fluide, charge: Math.max(.3, 1 - (1 - e.apport) * 7 / 3) }, dt);
  // marche normale, ou arrêt normal en fin de pump down quand la chambre est assez froide
  const froid = m.compresseur && m.ve && m.ev, arret = e.Q1 && e.Q2 && e.F2 && e.S1 && !e.B3 && !m.ev && !m.compresseur && !e.B5;
  if (e.repare && e.apport === 1 && !e.B1 && !e.F1 && (froid || arret)) e.controle += dt;
  if (e.panne === 'aucune' && froid) e.ref = releve(e);
}

const faute = (e, code, detail) => { const max = ERREURS[code].fois || 1; if (e.erreurs.filter(x => x.code === code).length < max) e.erreurs.push({ code, t: e.t, detail }); };
const non = raison => ({ ok: false, raison });
const OUI = { ok: true };
const vive = (e, b) => Elec.tension(e.r, b, 'PE:h') > 50;

/** Un geste de l'élève. Renvoie { ok, raison } et parfois { texte }. */
function agir(e, a) {
  reseau(e);
  switch (a.type) {
    case 'epi': e.epi[a.quoi] = !e.epi[a.quoi]; return OUI;
    case 'mano': return e.proc ? non(`Termine d’abord : ${Procedures.TITRES[e.proc.nom].toLowerCase()}.`) : ouvrirProc(e, e.manos.BP ? 'depose' : 'pose');
    case 'etape': return faireEtape(e, a.id);
    case 'abandon': if (!e.proc || e.proc.faits.length || e.proc.cours) return non('Le geste est commencé : va jusqu’au bout.'); e.proc = null; return OUI;
    case 'calcul': e.calcul = { sh: a.sh, sr: a.sr, vsh: surchauffe(e), vsr: sousRefroidissement(e) }; return OUI;
    case 'mesure': return mesurer(e, a);
    case 'geste': return intervenir(e, a.ou, a.quoi);
    case 'indice': e.indices = Math.min(3, e.indices + 1); return OUI;
  }
  return non('Geste inconnu.');
}
/** Pose d'un appareil. outil : V | ohm | A | W | T | P. */
function mesurer(e, a) {
  const bornes = (a.bornes || []).filter(Boolean);
  if (a.outil === 'ohm') { if (bornes.some(b => Elec.tension(e.r, b, 'PE:h') > 5)) { faute(e, 'ohmTension'); return non('Tension présente : consigne avant de prendre l’ohmmètre.'); } }
  else if (a.outil !== 'T' && a.outil !== 'P' && !consigne(e) && !e.epi.elec && (e.Q1 || bornes.some(b => vive(e, b)))) faute(e, 'epiElec');
  e.mesures++; return OUI;
}
function intervenir(e, ou, quoi) {
  const C = COMPOSANTS[ou], G = C && C.gestes[quoi]; if (!G) return non('Pas de geste possible ici.');
  const type = G[1], d = e.d;
  if (e.gele && ['Q1', 'Q2', 'F2', 'S1', 'KM1'].includes(ou)) return non(`Termine d’abord : ${Procedures.TITRES[e.proc.nom].toLowerCase()}.`);
  if (type === 'fluide' && e.proc && !(e.proc.faits.includes('c-marche') && !e.proc.cours && e.apport < 1)) return non(`Termine d’abord : ${Procedures.TITRES[e.proc.nom].toLowerCase()}.`);
  if (type !== 'geste') {
    if (!e.Q1 && e.cadenas && !e.vat) faute(e, 'sansVat');
    else if (!consigne(e)) { faute(e, 'sousTension'); return non('Consigne d’abord l’installation : Q1 ouvert, cadenas, VAT.'); }
    if (type === 'fluide' && quoi !== 'appoint') return ouvrirProc(e, 'fluide', ou, quoi);
    if (type === 'fluide' && !e.epi.froid) faute(e, 'epiFroid');
    return reparer(e, ou, quoi);
  }
  switch (ou + ' ' + quoi) {
    case 'Q1 basculer': if (e.cadenas) return non('Q1 est cadenassé : retire d’abord ton cadenas.'); e.Q1 ^= 1; e.vat = false; reseau(e); return OUI;
    case 'Q1 cadenas': if (e.Q1) return non('Ouvre d’abord Q1, puis condamne-le.'); e.cadenas = !e.cadenas; if (!e.cadenas) e.vat = false; return OUI;
    case 'Q1 vat':
      if (e.Q1) { if (!e.epi.elec) faute(e, 'epiElec'); return non('Le VAT s’allume : 230 V. Q1 est encore fermé.'); }
      if (!e.epi.elec) faute(e, 'epiElec');
      if (!e.cadenas) return non('Pose le cadenas avant la VAT : personne ne doit pouvoir refermer.');
      e.vat = true; return { ok: true, texte: 'VAT testé, phase-neutre 0 V, phase-terre 0 V, neutre-terre 0 V, VAT retesté : absence de tension.' };
    case 'Q2 basculer': if (e.Q1 && (e.KM1 || e.force)) return non('Q2 est un sectionneur : jamais de manœuvre en charge. Coupe d’abord avec Q1.'); e.Q2 ^= 1; reseau(e); return OUI;
    case 'F2 basculer': e.F2 ^= 1; reseau(e); return OUI;
    case 'S1 basculer': e.S1 ^= 1; reseau(e); return OUI;
    case 'S2 basculer': e.S2 ^= 1; reseau(e); return OUI;
    case 'KM1 forcer': if (e.Q1 && !e.epi.elec) faute(e, 'epiElec'); e.force = !e.force; reseau(e); return OUI;
    case 'B3 moins': case 'B3 plus': e.consigne = Math.max(0, Math.min(12, e.consigne + (quoi === 'plus' ? 1 : -1))); return OUI;
    case 'B1 rearmer':
      if (!e.B1) return non('B1 n’a pas déclenché.');
      if (bar(e, 'HP') > e.R.hpSecu * .75) return non('La HP est encore trop haute : attends qu’elle redescende.');
      if (!e.mesures) faute(e, 'rearme'); e.B1 = false; reseau(e); return OUI;
    case 'F1 rearmer':
      if (!e.F1) return non('F1 n’a pas déclenché.');
      if (e.chaleur > .75) return non('Le bilame est encore chaud : attends un peu.');
      if (!e.mesures) faute(e, 'rearme'); e.F1 = false; reseau(e); return OUI;
    case 'F1 regler': return reparer(e, ou, quoi);
    case 'detendeur bulbe': if (!e.epi.froid) faute(e, 'epiFroid'); return reparer(e, ou, quoi);
  }
  return non('Pas de geste possible ici.');
}
/** Nombre de défauts encore présents. */
const defauts = d => ['fluide', 'fils', 'coupes', 'contacts'].reduce((s, k) => s + Object.keys(d[k]).length, 0) + ['evOuverte', 'bloque', 'rPole', 'auxHS', 'reglageF1'].filter(k => d[k]).length;
const INUTILE = new Set(['F1 regler', 'detendeur bulbe']);   // contrôles sans pièce changée : jamais comptés comme inutiles
/** Applique une réparation. La pièce changée est neuve, qu'elle ait été en cause ou non. */
function reparer(e, ou, quoi) {
  const d = e.d, cle = ou + ' ' + quoi, avant = defauts(d);
  if (cle === 'fluide appoint') { faute(e, 'appoint'); return { ok: true, texte: 'Appoint fait. La fuite est toujours là : le fluide repartira.' }; }
  if (ou[0] === 'X') { for (const k in d.fils) if (k.includes(ou + ':')) delete d.fils[k]; }
  if (ou === 'KM1') { delete d.coupes.KM1; delete d.auxHS; delete d.rPole; }
  if (['M1', 'M2', 'M3'].includes(ou)) { delete d.coupes[ou]; if (ou === 'M2') { delete d.bloque; delete d.fluide.clapets; } }
  if (['B1', 'B2', 'B3', 'B5'].includes(ou)) { delete d.contacts[ou]; if (ou === 'B1') e.B1 = false; }
  if (cle === 'EV1 bobine') delete d.coupes.EV1;
  if (cle === 'EV1 corps') delete d.evOuverte;
  if (cle === 'condenseur nettoyer') delete d.fluide.encrasse;
  if (cle === 'evaporateur degivrer') { delete d.fluide.givre; e.f.givre = 0; }
  if (ou === 'detendeur' && (quoi === 'remplacer' || d.fluide.detendeur === 'bulbe')) delete d.fluide.detendeur;
  if (ou === 'filtre') delete d.fluide.filtre;
  if (cle === 'F1 regler') { e.reglage = R.thermique; delete d.reglageF1; }
  if (ou === 'fluide') { delete d.fluide.charge; delete d.fluide.incond; }         // la procédure a vidé puis tiré le circuit au vide
  const utile = defauts(d) < avant;
  if (utile) { e.repare = !defauts(d); e.controle = 0; if (!e.mesures) faute(e, 'sansMesure'); }
  else if (!INUTILE.has(cle) && ou[0] !== 'X' && !(cle === 'evaporateur degivrer' && ['M1', 'auxKM1'].includes(e.panne)) && cle !== 'condenseur nettoyer') faute(e, 'inutile');
  reseau(e);
  return { ok: true, texte: ou[0] === 'X' ? (utile ? 'Un fil bougeait dans cette borne : il est resserré.' : 'Les fils de cette borne étaient bien serrés.') : 'C’est fait.' };
}

// ---------- gestes sur le circuit, étape par étape (procedures.js)
const FAUTE_ORDRE = { pose: 'ordrePose', depose: 'ordreDepose', fluide: 'ordreFluide' };
function ouvrirProc(e, nom, ou, quoi) {
  if (nom === 'depose' && !(e.Q1 && e.Q2 && !e.F1 && !e.d.coupes.M2 && !e.d.bloque && !e.d.fluide.clapets)) return non('Pour déposer les manos, il faut un compresseur qui fonctionne : c’est lui qui vide la BP. Dépose-les après la réparation et la remise en marche.');
  if (!e.epi.froid) faute(e, 'epiFroid');
  const piece = nom !== 'fluide' || quoi === 'recharge' ? null : quoi === 'fuite' ? 'Chercher la fuite sous azote, à l’eau savonneuse en bombe, et la réparer' : COMPOSANTS[ou].gestes[quoi][0], pleins = e.manos.BP;
  e.proc = { nom, ou, quoi, piece, faits: [], cours: null, message: '', bal: null, fuite: false, plein: e.apport === 1, rang: {}, P: pleins ? { BP: bar(e, 'BP'), HP: bar(e, 'HP') } : { BP: 0, HP: 0 },
    masse: Math.max(.1, Procedures.CHARGE * (e.d.fluide.charge || 1) * e.apport - Procedures.PERTE) };
  for (const s of Procedures.LISTES[nom]) e.proc.rang[s.id] = Math.random();
  return { ok: true, proc: true };
}
/** Le compresseur partirait-il si la BP et le thermostat le demandaient ? */
function peutDemarrer(e) {
  const c = structuredClone(e); Object.assign(c, { B5: true, B3: true, KM1: false, cle: '', r: null });
  reseau(c); return marche(c).compresseur;
}
function faireEtape(e, id) {
  const p = e.proc; if (!p) return non('Aucun geste en cours.');
  if (p.cours) return non('Attends la fin de l’étape en cours.');
  const s = Procedures.suivante(e);
  if (id !== s.id) { faute(e, FAUTE_ORDRE[p.nom], `Trop tôt. ${s.pourquoi}`); return non(`Trop tôt. ${s.pourquoi}`); }
  if (id === 'c-touches' && !peutDemarrer(e)) { p.message = 'Le compresseur ne démarre pas : il reste un défaut. Regarde les voyants, mesure, répare, puis reprends la charge ici.'; return non(p.message); }
  if (s.elec && !e.epi.elec) faute(e, 'epiElec');
  if (id === 'v-lire') p.fuite = e.d.fluide.charge < 1;
  if (id === 'siege' || id === 'r-recup') e.gele = true;
  if (id === 'forcer') e.force = true;
  e.lu = { BP: bar(e, 'BP'), HP: bar(e, 'HP') };
  p.cours = { id, t: 0, dur: s.dur || 1, P: Procedures.val(s.P, e) || null, bal: s.bal === null ? null : Procedures.val(s.bal, e), touches: 0 };
  p.message = ''; reseau(e); return OUI;
}
const entre = (l, x) => { let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const a = l[i - 1], b = l[i], k = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); return a.map((v, j) => v + (b[j] - v) * k); };
function derouler(e, dt) {
  const p = e.proc, c = p.cours, s = Procedures.trouver(e, c.id); c.t = Math.min(c.dur, c.t + dt); const x = c.t / c.dur;
  if (c.P) { const [, BP, HP] = entre(c.P, x); p.P = { BP, HP }; }
  if (c.bal) p.bal = c.bal[0] + (c.bal[1] - c.bal[0]) * x; else if (s.bal === null) p.bal = null;
  if (s.apport) {
    e.apport = s.apport[0] + (s.apport[1] - s.apport[0]) * x;
    if (x >= c.touches / 3 && c.touches < 3) { c.touches++; if (!marche(e).compresseur) e.f.bp = Math.max(e.f.bp, Froid.psat(0)); }   // chaque petite touche fait remonter la BP
  }
  if (x >= 1) finir(e, s);
}
const VIDEE = .1;                 // bar au manomètre, fin du pump down
function finir(e, s) {
  const p = e.proc, f = e.f, bas = b => { f.bp = Froid.psat(Froid.temperature(e.fluide, 'rosee', b + Froid.ATM)); f.me = 0; f.ouvEV = 0; e.B5 = false; };
  p.faits.push(s.id); p.cours = null; e.manos = { ...e.manos };
  switch (s.id) {
    case 'decoller': e.manos = { BP: true, HP: true }; e.mesures++; break;
    case 'siege': bas(e.R.bpArret); break;
    case 'forcer': e.force = false; bas(VIDEE); break;
    case 'arriereHP': e.gele = false; break;
    case 'devisser': e.manos = { BP: false, HP: false }; p.P = { BP: 0, HP: 0 }; break;
    case 'r-tiges': e.manos = { BP: true, HP: true }; break;
    case 'r-recup': e.apport = 0; break;
    case 'piece': reparer(e, p.ou, p.quoi); break;
    case 'v-fuite': delete e.d.fluide.charge; e.repare = !defauts(e.d); break;
    case 'v-isoler': if (p.quoi === 'recharge' && !p.fuite) reparer(e, p.ou, p.quoi); else { delete e.d.fluide.charge; delete e.d.fluide.incond; e.repare = !defauts(e.d); } break;
    case 'c-marche':
      e.f = { ...Froid.etat(f.tch, {}, e.fluide), givre: f.givre, stable: f.stable, bp: Froid.psat(-45), hp: Froid.psat(Froid.TA), me: 0 };
      Object.assign(e, { cadenas: false, vat: false, Q1: 1, Q2: 1, F2: 1, S1: 1, apport: .7, gele: false, B5: false }); p.P = null; break;
    case 'c-touches': e.apport = 1; e.controle = 0; break;
  }
  p.message = Procedures.val(s.fin, e) || 'C’est fait.';
  if (!Procedures.suivante(e)) { e.dernier = p.message; e.proc = null; }
  reseau(e);
}
/** Température de saturation affichée par le manifold : rosée côté BP, bulle côté HP. null sans fluide dans les flexibles (air, vide, azote). */
function temperatureLue(e, c) {
  const p = e.proc, fait = x => p.faits.includes(x);
  if (!e.manos.BP || p && p.P && p.nom === 'fluide' && fait('r-recup') && !fait('c-hp') && !(p.cours && p.cours.id === 'c-hp')) return null;
  const abs = lecture(e, c) + Froid.ATM; return abs < .3 ? null : Froid.temperature(e.fluide, c === 'BP' ? 'rosee' : 'bulle', abs);
}
/** Les flexibles sont-ils vissés sur l'installation ? */
const visses = e => e.manos.BP || !!e.proc && ['visser', 'r-raccord'].some(x => e.proc.faits.includes(x));
/** Étapes proposées à l'élève : dans l'ordre en guidé, mélangées en évaluation ; une phase à la fois. */
function choix(e) {
  if (!e.proc) return []; const s = Procedures.suivante(e), l = Procedures.etapes(e).filter(x => !e.proc.faits.includes(x.id) && x.phase === s.phase);
  return e.mode === 'guide' ? l : l.sort((a, b) => e.proc.rang[a.id] - e.proc.rang[b.id]);
}
const avancement = e => { const l = Procedures.etapes(e); return { n: Math.min(l.length, e.proc.faits.length + 1), total: l.length }; };

/** Valeurs de l'instant, pour le corrigé du fonctionnement normal. */
function releve(e) {
  const p = Froid.pressions(e.f, e.d.fluide);
  return { BP: Froid.rel(p.BP), HP: Froid.rel(p.HP), T: { ...e.f.temps }, rosee: Froid.temperature(e.fluide, 'rosee', p.HP), bulle: Froid.temperature(e.fluide, 'bulle', p.HP), sh: surchauffe(e), sr: sousRefroidissement(e) };
}
const juste = (a, v) => Number.isFinite(a) && Math.abs(a - v) <= TOLERANCE;
const calculJuste = e => !!e.calcul && juste(e.calcul.sh, e.calcul.vsh) && juste(e.calcul.sr, e.calcul.vsr);

/** Étape de la méthode, pour le mode guidé. */
function etape(e) {
  const P = Pannes.trouver(e.panne);
  if (e.proc) {
    const { n, total } = avancement(e), s = Procedures.suivante(e);
    return { n, texte: `${Procedures.TITRES[e.proc.nom]}, étape ${n} sur ${total}. ${e.proc.cours ? 'En cours…' : e.proc.message.startsWith('Le compresseur ne') ? e.proc.message : `${e.proc.message && e.proc.message !== 'C’est fait.' ? e.proc.message + ' ' : ''}${s.pourquoi}`}` };
  }
  if (e.panne === 'aucune') {
    if (!calculJuste(e)) return e.manos.BP ? { n: 2, texte: 'Note la BP et la HP, puis les températures au thermomètre. Le carnet te dit où mesurer les 9 points. Calcule la surchauffe et le sous-refroidissement.' }
      : { n: 1, texte: 'Fonctionnement normal. Mets les gants et les lunettes, prends les manos et touche une vanne de service.' };
    if (e.manos.BP) return { n: 3, texte: 'Tes calculs sont justes. Place tes 9 points sur ton diagramme papier. Ensuite, touche une vanne de service pour déposer les manos.' };
    return { n: 4, texte: 'Manos déposés. Touche « J’ai terminé » pour voir le corrigé.', fini: true };
  }
  if (!e.repare) {
    if (!e.mesures) return { n: 1, texte: `Le client : « ${texte(e, P.appel)} » Observe l’installation et l’armoire, puis mets tes protections.` };
    if (!consigne(e)) return { n: 2, texte: 'Mesure et compare avec les valeurs normales. Quand tu es sûr de la cause : Q1 ouvert, cadenas, VAT, puis répare.' };
    return { n: 3, texte: 'Installation consignée. Contrôle à l’ohmmètre si besoin, puis touche la pièce en cause pour la réparer.' };
  }
  if (e.cadenas || !e.Q1) return { n: 4, texte: 'C’est réparé. Retire le cadenas et referme Q1.' };
  if (e.F1 || e.B1) return { n: 4, texte: `C’est réparé. Réarme ${e.F1 ? 'le relais thermique F1' : 'le pressostat B1'}.` };
  if (e.controle < CONTROLE) return { n: 4, texte: 'Contrôle la remise en service : laisse tourner, surveille les pressions, les ventilateurs et l’arrêt par la BP.' };
  if (e.manos.BP) return { n: 5, texte: 'L’installation régule normalement. Dépose les manos : outil Manos, puis touche une vanne de service.' };
  return { n: 5, texte: 'L’installation régule normalement. Touche « J’ai terminé ».', fini: true };
}
/** Ce que l'élève voit, entend ou sent, sans appareil. */
function observer(e, ou) {
  const m = marche(e), T = e.f.temps, d = e.d, g = e.f.givre;
  switch (ou) {
    case 'M2': return m.grogne ? 'Il grogne et vibre, mais ne démarre pas.' : !m.compresseur ? 'Arrêté, aucun bruit.' : d.fluide.detendeur === 'bulbe' ? 'Il tourne avec un bruit de claquement. Le tube d’aspiration et le carter sont givrés.' : 'Il tourne.';
    case 'M3': return m.vc ? 'L’hélice tourne.' : 'L’hélice est arrêtée.';
    case 'M1': return m.ve ? 'L’hélice tourne.' : 'L’hélice est arrêtée.';
    case 'condenseur': return d.fluide.encrasse ? 'Les ailettes sont bouchées par la poussière et le gras.' : 'Les ailettes sont propres.';
    case 'evaporateur': return g > .6 ? 'Un bloc de glace recouvre les ailettes.' : g > .15 ? 'Le givre est épais par endroits.' : 'Un peu d’eau de condensation, pas de glace.';
    case 'detendeur': return d.fluide.detendeur === 'bulbe' ? 'Le bulbe pend dans le vide, à côté du tube d’aspiration.' : 'Le bulbe est bien serré sur le tube et isolé.';
    case 'filtre': return T.T7 < 13 && T.T6 - T.T7 > 5 ? 'La sortie du filtre est froide et couverte de buée.' : 'Rien de visible. Flèche dans le bon sens.';
    case 'voyant': return !m.compresseur || !m.ev ? 'Pas de circulation en ce moment.' : e.f.q.bulles ? 'Beaucoup de bulles passent. Pastille verte : fluide sec.' : 'Voyant plein, aucune bulle. Pastille verte : fluide sec.';
    case 'EV1': return Elec.tension(e.r, 'EV1:1', 'EV1:2') > 170 && !d.coupes.EV1 ? 'La bobine bourdonne légèrement.' : 'Aucun bruit.';
    case 'fluide': return 'Aucune trace d’huile visible d’ici.';
    case 'B1': return e.B1 ? 'Déclenché : le bouton de réarmement est sorti.' : 'Le bouton de réarmement est enfoncé.';
    case 'B2': case 'B5': return 'Contact fermé dans le boîtier : il se contrôle avec un appareil.';
    case 'B3': return !e.r || Elec.tension(e.r, 'X9:b', 'X11:b') < 100 ? `Afficheur éteint. Consigne ${e.consigne} °C.` : `Affiche ${e.f.tch.toFixed(1).replace('.', ',')} °C, consigne ${e.consigne} °C. ${e.B3 ? 'Le témoin « froid » est allumé.' : 'Le témoin « froid » est éteint.'}`;
    case 'Q1': return `${e.Q1 ? 'Fermé' : 'Ouvert'}${e.cadenas ? ', condamné par ton cadenas' : ''}${e.vat ? ', absence de tension vérifiée' : ''}.`;
    case 'Q2': case 'F2': return e[ou] ? 'Fermé, cartouche en place.' : 'Ouvert.';
    case 'KM1': return `${m.KM1 ? 'Collé' : 'Au repos'}${e.force ? ', maintenu au tournevis' : ''}.${d.rPole ? ' Une odeur de chaud, un peu de noir vers le pôle 3-4.' : ''}`;
    case 'F1': return `${e.F1 ? 'Déclenché.' : 'Armé.'} Molette réglée sur ${e.reglage.toFixed(1).replace('.', ',')} A.${e.chaleur > .75 ? ' Le boîtier est chaud.' : ''}`;
    case 'S1': return e.S1 ? 'Sur marche.' : 'Sur arrêt.';
    case 'S2': return e.S2 ? 'Ventilation forcée.' : 'Ventilation automatique.';
    case 'H1': case 'H2': case 'H3': case 'H4': return m[ou] ? 'Allumé.' : 'Éteint.';
  }
  return ou[0] === 'X' ? 'À l’œil, rien d’anormal.' : '';
}
function terminer(e) {
  if (!e.repare) faute(e, 'nonRepare');
  else if (e.panne !== 'aucune' && (e.controle < CONTROLE || e.cadenas || !e.Q1 || !e.Q2 || !e.F2 || !e.S1 || e.force)) faute(e, 'nonControle');
  if (e.proc && e.proc.nom === 'fluide' && e.proc.faits.length) faute(e, 'circuit');
  if (e.manos.BP) faute(e, 'manosRestes');
  if (e.panne === 'aucune' && e.mode === 'evaluation') { const c = e.calcul || {}; if (!juste(c.sh, c.vsh)) faute(e, 'calculSh'); if (!juste(c.sr, c.vsr)) faute(e, 'calculSr'); }
  e.fini = true;
}
const retenues = e => { const c = new Set(e.erreurs.flatMap(x => CONTIENT[x.code] || [])); return e.erreurs.filter(x => !c.has(x.code)); };
const note = e => Math.max(0, 20 - retenues(e).reduce((s, x) => s + ERREURS[x.code].points, 0));
const surchauffe = e => e.f.temps.T1 - Froid.temperature(e.fluide, 'rosee', Froid.pressions(e.f, e.d.fluide).BP), sousRefroidissement = e => Froid.temperature(e.fluide, 'bulle', Froid.pressions(e.f, e.d.fluide).HP) - e.f.temps.T5;
return { ERREURS, COMPOSANTS, R, CONTROLE, nouvelEtat, agir, avancer, reseau, marche, bar, lecture, temperatureLue, visses, choix, avancement, texte, juste, calculJuste, TOLERANCE, consigne, observer, etape, terminer, retenues, note, surchauffe, sousRefroidissement, abs: v => v.air + v.flu };
})();
if (typeof module !== 'undefined') module.exports = Moteur;
