// Moteur du simulateur Rotalock : état de l'installation, pressions, erreurs, note, consignes.
// Aucun accès à la page : tout se teste avec  node --test sources/simulateur-rotalock/moteur.test.js
const Moteur = (() => {

// ============ RÉGLAGES FACILES À CHANGER ============
// Barème : points retirés sur 20 (chaque erreur ne compte qu'une fois).
const ERREURS = {
  epi: { points: 6, titre: 'Gants et lunettes oubliés', texte: 'Le fluide sous pression brûle par le froid. On met les gants et les lunettes avant de toucher à l’installation.' },
  jet: { points: 6, titre: 'Jet de fluide', texte: 'Tu as ouvert une partie sous pression : le fluide est parti dans l’air. Tige en arrière toute, la prise de service est isolée.' },
  verif: { points: 2, titre: 'Tige non vérifiée', texte: 'Avant de retirer le bouchon d’une prise, on vérifie à la clé à cliquet que la tige est dévissée à fond, en arrière.' },
  inversion: { points: 3, titre: 'Flexibles inversés', texte: 'Le flexible bleu (BP) va sur l’aspiration du compresseur, le rouge (HP) sur la bouteille de stockage.' },
  sansVide: { points: 6, titre: 'Pas de tirage au vide', texte: 'Le manifold et les flexibles étaient pleins d’air. Cet air est maintenant dans l’installation.' },
  airPiege: { points: 3, titre: 'Air piégé non aspiré', texte: 'Il restait de l’air entre la vanne du flexible et la Rotalock. Pompe en marche, on ouvre les vannes des flexibles pour l’aspirer.' },
  fluidePompe: { points: 6, titre: 'Circuit ouvert vers la pompe à vide', texte: 'Le fluide de l’installation part dans la pompe à vide. On ferme les volants et la vanne jaune, et on enlève la pompe avant de décoller les tiges.' },
  pompeVanneOuverte: { points: 3, titre: 'L’air est revenu par le flexible jaune', texte: 'On ferme la vanne jaune avant d’arrêter ou de débrancher la pompe à vide. Sinon le vide est perdu.' },
  tigeTrop: { points: 3, titre: 'Tige trop vissée', texte: 'Pour lire la pression, un demi-tour à un tour suffit. Pour une récupération, on va à la moitié de la course. Plus loin, la tige ferme la ligne.' },
  bypass: { points: 3, titre: 'La HP passe dans la BP', texte: 'Les deux volants sont ouverts et la vanne du flexible HP aussi : la bouteille se vide dans la BP par le manifold. On ferme d’abord la vanne du flexible HP.' },
  mauvaiseVanne: { points: 3, titre: 'Mauvaise Rotalock vissée', texte: 'Tu as vissé la Rotalock BP, celle du compresseur. Pour le pump down, on visse à fond celle de la bouteille, côté HP.' },
  bpPasVide: { points: 3, titre: 'BP isolée trop tôt', texte: 'La pression remontait encore. On force le contacteur jusqu’à 0,1 bar et on recommence tant que ça remonte.' },
  forceTrop: { points: 3, titre: 'Contacteur forcé trop longtemps', texte: 'La BP est passée sous 0 bar : le compresseur tourne en vide et de l’air peut entrer. On relâche à 0,1 bar.' },
  sansPumpDown: { points: 6, titre: 'Flexible BP débranché plein de fluide', texte: 'Le fluide est parti dans l’air. On fait le pump down, puis on isole la BP avant de rouvrir la Rotalock HP.' },
  tigeOuverte: { points: 3, titre: 'Flexible débranché, prise non isolée', texte: 'On met la tige en arrière toute avant de dévisser le flexible, même quand la BP est vide.' },
  manifoldPlein: { points: 3, titre: 'Il reste du fluide dans le manifold', texte: 'Vanne du flexible HP fermée, on ouvre les deux volants : le fluide repart à l’aspiration du compresseur pendant le pump down.' },
  ligneFermee: { points: 6, titre: 'Ligne restée fermée', texte: 'Une tige est encore en siège avant : le fluide ne circule plus. On remet les tiges en arrière toute.' },
  tigeFin: { points: 3, titre: 'Tige pas en arrière toute', texte: 'En fonctionnement normal, les tiges des deux Rotalock sont dévissées à fond : les prises de service sont isolées.' },
  bouchon: { points: 2, titre: 'Bouchon non remis', texte: 'On remet les bouchons des deux prises et les bouchons plastique des deux tiges.' },
  fuite: { points: 2, titre: 'Recherche de fuite oubliée', texte: 'On termine en passant le détecteur électronique sur chaque bouchon : les deux prises et les deux tiges.' },
  rangement: { points: 3, titre: 'Manifold ou pompe mal isolés à la fin', texte: 'À la fin de la pose, les volants et la vanne jaune sont fermés, la pompe est arrêtée et débranchée.' },
  inacheve: { points: 12, titre: 'Exercice inachevé', texte: 'Pose : la BP et la HP se lisent sur le manifold. Dépose : les deux flexibles sont débranchés.' },
};
// Pressions en bar absolu (bar lu au manomètre + 1).
const P_BP = 3.4;            // installation en marche : BP 2,4 bar au manomètre
const P_HP = 16.2;           // bouteille de stockage : HP 15,2 bar au manomètre
const P_ARRET = 5;           // BP vers laquelle on remonte, compresseur arrêté, ligne liquide ouverte
const P_DECLENCHE = 1.3;     // pressostat BP : arrêt à 0,3 bar
const P_ENCLENCHE = 2.5;     // pressostat BP : remise en marche à 1,5 bar
const VITESSE_PUMP_DOWN = 0.15;      // 0,15 : 9 secondes de 2,4 à 0,3 bar
const DEBIT_POMPE = 0.09;            // 0,09 : vide en 10 secondes environ
const DEGAZAGE = 3.2, EPUISEMENT = 0.15;   // fluide qui sort encore de l'huile : fait remonter la BP à 0,6 puis 0,25 bar
const SEUIL = 0.5;                   // bar au manomètre : au-dessus, une ouverture fait un jet
const SEUIL_VIDE_BP = 0.22;          // la BP est vide si elle ne remonte pas au-dessus
const SEUIL_TROP = -0.15;            // contacteur forcé trop longtemps
const TOURS = { volBP: 1, volHP: 1, tigeBP: 5, tigeHP: 5, raccBP: 3, raccHP: 3 };
const DECOLLEE = 0.4, TROP = 4;      // tours : tige assez décollée / trop vissée, la ligne commence à se fermer (mi-course, 2,5 tours : permis)
// =====================================================

// Une faute qui en contient une autre : seule la plus lourde compte.
const CONTIENT = { sansVide: ['airPiege'], jet: ['tigeOuverte'], sansPumpDown: ['bpPasVide', 'manifoldPlein'], ligneFermee: ['tigeFin', 'tigeTrop'] };
const VOL = { circBP: 2, circHP: 1e6, basBP: 0.02, basHP: 0.02, bp: 0.05, hp: 0.05, centre: 0.06 };   // litres
const PASSAGE = 0.6;
const COTES = ['BP', 'HP'], BOUCHONS = ['priseBP', 'priseHP', 'tigeBP', 'tigeHP'];
const AVANT = TOURS.tigeBP;          // tige : 0 = arrière toute, 5 = siège avant

const air = () => ({ air: 1, flu: 0 });
const vide = () => ({ air: 0.003, flu: 0 });
const fluide = p => ({ air: 0, flu: p });
const abs = v => v.air + v.flu;
const epiMis = e => e.gants && e.lunettes;

/** exercice : pose | depose | tout ; mode : guide | evaluation. */
function nouvelEtat(exercice, mode, alea = Math.random) {
  const pose = exercice !== 'depose', o = () => alea() < 0.5 ? 1 : 0;
  const laquelle = alea() < 0.5;     // pose : une des deux tiges est restée décollée, à l'élève de la trouver
  const par = v => ({ BP: v, HP: v });
  return {
    exercice, mode, phase: pose ? 'pose' : 'depose', t: 0, fini: false,
    gants: false, lunettes: false,
    ouv: pose ? { volBP: o(), volHP: o(), vBP: o(), vHP: o(), vJ: o() } : { volBP: 0, volHP: 0, vBP: 1, vHP: 1, vJ: 0 },
    tige: pose ? { BP: laquelle ? 0.8 : 0, HP: laquelle ? 0 : 0.8 } : par(0.8),
    verifie: par(false),
    sur: pose ? par(null) : { BP: 'BP', HP: 'HP' },   // flexible -> prise où il est posé
    vis: par(pose ? 0 : 3), monte: par(!pose),        // tours vissés ; monté = étanche
    bouchons: Object.fromEntries(BOUCHONS.map(b => [b, pose])),
    jauneBranche: false, pompe: false,
    pressostat: true, force: false, reste: DEGAZAGE, pumpDown: false,
    detecte: Object.fromEntries(BOUCHONS.map(b => [b, false])),
    v: Object.assign({ circBP: fluide(P_BP), circHP: fluide(P_HP) }, pose
      ? { basBP: air(), basHP: air(), bp: air(), hp: air(), centre: air() }
      : { basBP: fluide(P_BP), basHP: fluide(P_HP), bp: fluide(P_BP), hp: fluide(P_HP), centre: vide() }),
    relies: pose ? [] : ['basBP', 'bp', 'basHP', 'hp'],
    jet: 0, jetOu: null, petit: false, erreurs: [],
  };
}

function signaler(e, code) {
  if (!e.erreurs.some(x => x.code === code)) e.erreurs.push({ code, t: e.t });
}
function jet(e, ou, petit = false) { e.jet = petit ? 0.9 : 1.6; e.jetOu = ou; e.petit = petit; }

/** Pression lue au manomètre, en bar. */
const bar = (e, ou) => abs(e.v[ou]) - 1;
/** Compresseur en marche : contact du pressostat fermé, ou contacteur forcé. */
const marche = e => e.pressostat || e.force;
/** Passage de la ligne (évaporateur ou ligne liquide) : 0 quand la tige est en siège avant. */
const ligne = (e, c) => Math.min(1, AVANT - e.tige[c]);
const prise = (e, c) => Math.min(1, e.tige[c] / DECOLLEE);
const flexibleSur = (e, s) => COTES.find(c => e.sur[c] === s);
const priseLibre = (e, s) => !e.bouchons['prise' + s] && !COTES.some(c => e.sur[c] === s && e.monte[c]);

// ---------- actions de l'élève
const refus = raison => ({ ok: false, raison });
const OK = { ok: true };

function agir(e, a) {
  if (e.fini) return refus('L’exercice est terminé.');
  if (a.type === 'epi') { e[a.quoi] = !e[a.quoi]; return OK; }
  const r = appliquer(e, a);
  if (r.ok && !(a.type === 'forcer' && !a.on)) { if (!epiMis(e)) signaler(e, 'epi'); contacts(e, a); }
  return r;
}

function appliquer(e, a) {
  const o = e.ouv;
  switch (a.type) {
    case 'quart':
      o[a.piece] = o[a.piece] ? 0 : 1;
      if (a.piece === 'vBP' && !o.vBP && e.tige.BP > 0) isolerBP(e);
      return OK;
    case 'tourner': return tourner(e, a.piece, a.delta);
    case 'poser': {
      const { flex, ou } = a;
      if (e.sur[flex]) return refus('Ce flexible est déjà branché.');
      if (e.bouchons['prise' + ou]) return refus('Retire d’abord le bouchon de la prise, avec la clé.');
      if (flexibleSur(e, ou)) return refus('Il y a déjà un flexible sur cette prise.');
      e.sur[flex] = ou; e.vis[flex] = 0;
      return OK;
    }
    case 'bouchon':
      if (a.ou.startsWith('prise') && flexibleSur(e, a.ou.slice(5))) return refus('Un flexible est branché sur cette prise.');
      if (a.ou.startsWith('prise') && e.bouchons[a.ou] && e.phase === 'pose') {
        const c = a.ou.slice(5); if (!e.verifie[c] && e.tige[c] === 0) signaler(e, 'verif');      // tige décollée : c'est un jet, plus grave
      }
      e.bouchons[a.ou] = !e.bouchons[a.ou]; e.detecte[a.ou] = false;
      return OK;
    case 'jaune': case 'pompe':
      if (e.phase === 'depose') return refus('La pompe à vide ne sert pas à la dépose.');
      if (e.jauneBranche && o.vJ && abs(e.v.centre) < 0.5 && (a.type === 'jaune' || e.pompe)) signaler(e, 'pompeVanneOuverte');
      if (a.type === 'jaune') e.jauneBranche = !e.jauneBranche; else e.pompe = !e.pompe;
      return OK;
    case 'suite':
      if (e.exercice !== 'tout' || e.phase !== 'pose') return refus('Cet exercice n’a pas de deuxième partie.');
      if (!pressionLue(e)) return refus('Termine d’abord la pose : la BP et la HP ne se lisent pas encore sur le manifold.');
      controlePose(e);
      Object.assign(e, { phase: 'depose', pompe: false, jauneBranche: false });
      return OK;
    case 'forcer':
      if (e.phase === 'pose') return refus('Le contacteur ne se force que pendant la dépose.');
      if (a.on && marche(e)) return refus('Le compresseur tourne déjà : rien à forcer.');
      e.force = a.on;
      return OK;
    case 'detecter':
      if (e.phase === 'pose') return refus('Le détecteur sert à la fin de la dépose.');
      if (e.sur.BP || e.sur.HP) return refus('Débranche d’abord les flexibles, puis cherche les fuites.');
      if (!e.bouchons[a.ou]) return refus('Remets d’abord le bouchon, puis passe le détecteur dessus.');
      e.detecte[a.ou] = true;
      return OK;
  }
  return refus('Geste inconnu.');
}

// delta en tours, positif = vers la droite.
function tourner(e, piece, delta) {
  const c = piece.slice(-2);
  if (piece.startsWith('vol')) {                       // à droite = fermer
    e.ouv[piece] = butee(e.ouv[piece] - delta / TOURS[piece], 1, -delta);
  } else if (piece.startsWith('racc')) {
    if (!e.sur[c]) return refus('Pose d’abord ce flexible sur une prise.');
    const n = e.vis[c] = butee(e.vis[c] + delta, 3, delta);
    if (!e.monte[c] && n === 3) { e.monte[c] = true; if (e.sur[c] !== c) signaler(e, 'inversion'); }
    else if (e.monte[c] && n < 2.5) devisser(e, c);
    if (n === 0 && delta < 0) e.sur[c] = null;
  } else {
    if (e.bouchons[piece]) return refus('Retire d’abord le bouchon plastique de la tige, à la main.');
    const avant = e.tige[c], t = e.tige[c] = butee(avant + delta, AVANT, delta);
    if (t === 0 && delta < 0) e.verifie[c] = true;
    if (t > TROP && avant <= TROP) {
      if (e.phase === 'pose') signaler(e, 'tigeTrop'); else if (c === 'BP') signaler(e, 'mauvaiseVanne');
    }
    if (c === 'HP' && t === AVANT && e.phase === 'depose') e.pumpDown = true;
    if (c === 'BP' && t === 0 && avant > 0 && e.ouv.vBP) isolerBP(e);
  }
  return OK;
}
// La fin de course « accroche » : l'élève n'a pas à tomber pile sur la butée.
function butee(x, max, sens) {
  if (sens > 0 && x > max * 0.97) return max;
  if (sens < 0 && x < max * 0.03) return 0;
  return Math.min(max, Math.max(0, x));
}
/** La BP est isolée pendant le pump down : est-elle vraiment vide ? */
function isolerBP(e) {
  if (e.pumpDown && e.monte.BP && ligne(e, 'HP') === 0 && Math.max(bar(e, 'circBP'), e.reste) > SEUIL_VIDE_BP) signaler(e, 'bpPasVide');
}

function devisser(e, c) {
  const s = e.sur[c], p = bar(e, 'bas' + c), plein = e.ouv['v' + c];
  e.monte[c] = false;
  if (e.tige[s] > 0) {
    if (bar(e, 'circ' + s) > SEUIL) { signaler(e, 'jet'); jet(e, s); } else signaler(e, 'tigeOuverte');
  } else if (p > SEUIL) {
    // côté HP, le fluide piégé entre les deux vannes s'échappe : petite fuite inévitable, pas une faute
    const inevitable = c === 'HP' && e.phase === 'depose' && !plein;
    if (!inevitable) signaler(e, e.phase === 'depose' && c === 'BP' ? 'sansPumpDown' : 'jet');
    jet(e, s, inevitable);
  }
  if (p > 0) { e.v['bas' + c] = fluide(1); if (plein) e.v[c.toLowerCase()] = fluide(1); }
}

// ---------- ce qui communique avec quoi
function liaisons(e) {
  const l = [];
  for (const c of COTES) {
    const b = c.toLowerCase();
    if (e.monte[c]) l.push(['circ' + e.sur[c], 'bas' + c, prise(e, e.sur[c])]);
    l.push(['bas' + c, b, e.ouv['v' + c]], [b, 'centre', e.ouv['vol' + c]]);
  }
  return l;
}
function atteints(e, depart) {
  const vus = [depart], l = liaisons(e).filter(x => x[2] > 0);
  for (const n of vus) for (const [a, b] of l) {
    const m = a === n ? b : b === n ? a : null;
    if (m && !vus.includes(m)) vus.push(m);
  }
  return vus;
}
function contacts(e, a) {
  const l = [...new Set([...atteints(e, 'circBP'), ...atteints(e, 'circHP')])].filter(n => !n.startsWith('circ'));
  const auVissage = a.type === 'tourner' && a.piece.startsWith('racc');
  for (const n of l) if (!e.relies.includes(n) && e.v[n].air > 0.1) {
    if (!n.startsWith('bas')) signaler(e, 'sansVide'); else if (!auVissage) signaler(e, 'airPiege');
  }
  e.relies = l;
  if (l.includes('centre') && e.ouv.vJ && e.jauneBranche && e.pompe) signaler(e, 'fluidePompe');
  if (atteints(e, 'circHP').includes('circBP')) signaler(e, 'bypass');
}

// ---------- pressions
function echange(e, a, b, ouverture, h) {
  if (!ouverture) return;
  const A = e.v[a], B = e.v[b], inv = 1 / VOL[a] + 1 / VOL[b];
  const q = (abs(A) - abs(B)) * (1 - Math.exp(-PASSAGE * ouverture * inv * h)) / inv;   // bar·litre de a vers b
  const [S, D, vs, vd] = q > 0 ? [A, B, VOL[a], VOL[b]] : [B, A, VOL[b], VOL[a]];
  const total = abs(S); if (total <= 0) return;
  for (const g of ['air', 'flu']) {
    const n = Math.abs(q) * S[g] / total;
    S[g] -= n / vs; D[g] += n / vd;
  }
}
function airLibre(e, n, ou, h) {
  const V = e.v[n], p = abs(V), k = 1 - Math.exp(-PASSAGE / VOL[n] * h);
  if (p > 1.5 && V.flu > 0.5) { signaler(e, 'jet'); jet(e, ou); }
  if (p > 1) { const f = 1 - k * (p - 1) / p; V.air *= f; V.flu *= f; } else V.air += (1 - p) * k;
}

function avancer(e, dt) {
  if (e.fini) return;
  const n = Math.max(1, Math.ceil(dt / 0.025)), h = dt / n, o = e.ouv;
  e.jet = Math.max(0, e.jet - dt);
  for (let i = 0; i < n; i++) {
    // côté BP de l'installation : évaporateur, compresseur, pressostat
    const c = e.v.circBP, p = abs(c), l = Math.min(ligne(e, 'BP'), ligne(e, 'HP')), m = marche(e);
    let d = 0.5 * l * ((m ? P_BP : P_ARRET) - p);
    if (m) d -= (1 - l) * VITESSE_PUMP_DOWN * (p - 0.6); else d += (1 - l) * 0.5 * Math.max(0, 1 + e.reste - p);
    e.reste += (l * (DEGAZAGE - e.reste) - (m ? (1 - l) * EPUISEMENT * e.reste : 0)) * h;
    if (d > 0) c.flu += d * h; else { const f = 1 + d * h / p; c.air *= f; c.flu *= f; }
    if (abs(c) <= P_DECLENCHE) e.pressostat = false; else if (abs(c) >= P_ENCLENCHE) e.pressostat = true;
    if (e.force && bar(e, 'circBP') < SEUIL_TROP) signaler(e, 'forceTrop');

    // flexibles et manifold
    for (const [a, b, ouverture] of liaisons(e)) echange(e, a, b, ouverture, h);
    e.v.circHP = fluide(P_HP);                       // la bouteille est grande : sa pression ne bouge pas
    for (const x of COTES) {
      if (!e.monte[x]) airLibre(e, 'bas' + x, x, h);
      if (e.tige[x] > 0 && priseLibre(e, x) && bar(e, 'circ' + x) > SEUIL) { signaler(e, 'jet'); jet(e, x); }
    }
    if (o.vJ) {
      if (e.jauneBranche && e.pompe) {
        const f = Math.exp(-DEBIT_POMPE / VOL.centre * h), z = e.v.centre;
        z.air = 0.003 + (z.air - 0.003) * f; z.flu *= f;
      } else airLibre(e, 'centre', 'jaune', h);
    }
  }
  e.t += dt;
}

// ---------- contrôle final
const pressionLue = e => COTES.every(c => e.monte[c] && e.sur[c] === c && e.tige[c] >= DECOLLEE && e.ouv['v' + c]) && bar(e, 'bp') > 1 && bar(e, 'hp') > 10;
const isole = e => !(e.ouv.volBP || e.ouv.volHP || e.ouv.vJ || e.pompe || e.jauneBranche);

function controlePose(e) {
  if (!pressionLue(e)) signaler(e, 'inacheve'); else if (!isole(e)) signaler(e, 'rangement');
  controleLignes(e);
}
const controleLignes = e => { if (COTES.some(c => ligne(e, c) < 1)) signaler(e, 'ligneFermee'); };
function terminer(e) {
  if (e.fini) return;
  e.force = false;
  if (e.phase === 'pose') {
    controlePose(e);
    if (e.exercice === 'tout') signaler(e, 'inacheve');
  } else {
    controleLignes(e);
    if (e.sur.BP || e.sur.HP) signaler(e, 'inacheve');
    else {
      if (e.tige.BP > 0 || e.tige.HP > 0) signaler(e, 'tigeFin');
      if (['bp', 'centre', 'hp'].some(n => bar(e, n) > SEUIL)) signaler(e, 'manifoldPlein');
      if (!BOUCHONS.every(b => e.bouchons[b])) signaler(e, 'bouchon');
      if (!BOUCHONS.every(b => e.detecte[b])) signaler(e, 'fuite');
    }
  }
  e.fini = true;
}

/** Erreurs qui comptent dans la note (sans celles contenues dans une plus lourde). */
function retenues(e) {
  const caches = e.erreurs.flatMap(x => CONTIENT[x.code] || []);
  return e.erreurs.filter(x => !caches.includes(x.code));
}
const note = e => Math.max(0, 20 - retenues(e).reduce((s, x) => s + ERREURS[x.code].points, 0));

// ---------- consignes du mode guidé : la première chose qui reste à faire
const T = (piece, delta) => ({ type: 'tourner', piece, delta });
const Q = piece => ({ type: 'quart', piece });
const FERMER = { volBP: T('volBP', 1), volHP: T('volHP', 1), vBP: Q('vBP'), vHP: Q('vHP'), vJ: Q('vJ') };
const OUVRIR = { ...FERMER, volBP: T('volBP', -1), volHP: T('volHP', -1) };
const NOM = { volBP: 'le volant BP', volHP: 'le volant HP', vBP: 'la vanne du flexible BP', vHP: 'la vanne du flexible HP', vJ: 'la vanne du flexible jaune' };
const LIEU = { BP: 'l’aspiration du compresseur', HP: 'la bouteille de stockage' }, COULEUR = { BP: 'bleu', HP: 'rouge' };
const SOUS_VIDE = 0.045;

function consigne(e) {
  const total = e.phase === 'pose' ? 7 : 8;
  const dit = (etape, texte, action) => ({ etape, total, texte, action, fini: false });
  const fin = (etape, texte) => ({ etape, total, texte, fini: true });
  if (!e.gants) return dit(0, 'Mets les gants : le fluide brûle par le froid.', { type: 'epi', quoi: 'gants' });
  if (!e.lunettes) return dit(0, 'Mets les lunettes de protection.', { type: 'epi', quoi: 'lunettes' });
  const o = e.ouv, outils = {
    dit, fin, o,
    ferme: (etape, v, suite = '') => dit(etape, `Ferme ${NOM[v]}${suite}.`, FERMER[v]),
    ouvre: (etape, v, suite = '') => dit(etape, `Ouvre ${NOM[v]}${suite}.`, OUVRIR[v]),
    // on ne tourne une tige qu'une fois son bouchon plastique retiré
    tige: (etape, c, texte, delta) => e.bouchons['tige' + c]
      ? dit(etape, `À la main, retire le bouchon plastique de la tige ${c}.`, { type: 'bouchon', ou: 'tige' + c })
      : dit(etape, texte, T('tige' + c, delta)),
  };
  for (const c of COTES) if (e.tige[c] > 0 && priseLibre(e, c) && bar(e, 'circ' + c) > SEUIL)
    return outils.tige(e.phase === 'pose' ? 2 : 6, c, `Le fluide s’échappe ! Dévisse vite la tige ${c} à fond, en arrière.`, -AVANT);
  return e.phase === 'pose' ? consignePose(e, outils) : consigneDepose(e, outils);
}

function consigneInverse(e, dit, tige) {
  const c = COTES.find(x => e.sur[x] && e.sur[x] !== x), s = c && e.sur[c];
  if (!c) return null;
  if (e.tige[s] > 0) return tige(3, s, `Flexibles inversés : remets d’abord la tige ${s} en arrière toute.`, -AVANT);
  return dit(3, `Le flexible ${COULEUR[c]} n’est pas sur la bonne prise : dévisse-le.`, T('racc' + c, -3));
}
function consignePose(e, { dit, fin, ferme, ouvre, tige, o }) {
  const relie = COTES.some(c => e.monte[c] && e.tige[e.sur[c]] > 0);
  const inverse = consigneInverse(e, dit, tige);
  if (inverse) return inverse;
  if (relie) {                                       // au moins une prise est ouverte vers les flexibles
    for (const v of ['volBP', 'volHP', 'vJ']) if (o[v]) return ferme(5, v);
    if (e.pompe) return dit(5, 'Arrête la pompe à vide.', { type: 'pompe' });
    if (e.jauneBranche) return dit(5, 'Débranche le flexible jaune de la pompe à vide.', { type: 'jaune' });
  } else if (!e.sur.BP && !e.sur.HP) {
    for (const v of ['volBP', 'volHP', 'vBP', 'vHP', 'vJ']) if (o[v]) return ferme(1, v);
  }
  for (const c of COTES) if (!e.sur[c] && (e.tige[c] > 0 || !e.verifie[c]))
    return tige(2, c, `Avec la clé à cliquet, vérifie que la tige ${c} est dévissée à fond, en arrière.`, -AVANT);
  for (const c of COTES) if (!e.sur[c] && e.bouchons['prise' + c])
    return dit(2, `Avec la clé, retire le bouchon de la prise ${c}.`, { type: 'bouchon', ou: 'prise' + c });
  for (const c of COTES) {
    if (!e.sur[c]) return dit(3, `Pose le flexible ${COULEUR[c]} sur ${LIEU[c]} : touche son bout, puis la prise.`, { type: 'poser', flex: c, ou: c });
    if (!e.monte[c]) return dit(3, `Visse le flexible ${COULEUR[c]} à la main, jusqu’en butée.`, T('racc' + c, 3));
  }
  if (!relie) {
    if (['bp', 'centre', 'hp'].some(n => abs(e.v[n]) >= SOUS_VIDE)) {
      if (!e.jauneBranche) return dit(4, 'Branche le flexible jaune sur la pompe à vide.', { type: 'jaune' });
      for (const v of ['vJ', 'volBP', 'volHP']) if (o[v] < 1) return ouvre(4, v);
      if (!e.pompe) return dit(4, 'Démarre la pompe à vide.', { type: 'pompe' });
      return dit(o.vBP || o.vHP ? 5 : 4, 'Attends que la BP et la HP descendent à −1 bar.');
    }
    for (const c of COTES) if (abs(e.v['bas' + c]) >= SOUS_VIDE) {
      if (!o['v' + c]) return ouvre(5, 'v' + c, ' pour aspirer l’air piégé jusqu’à la Rotalock');
      return dit(5, 'L’air piégé est aspiré par la pompe…');
    }
    for (const v of ['volBP', 'volHP', 'vJ']) if (o[v]) return ferme(5, v);
    if (e.pompe) return dit(5, 'Arrête la pompe à vide.', { type: 'pompe' });
    if (e.jauneBranche) return dit(5, 'Débranche le flexible jaune de la pompe à vide.', { type: 'jaune' });
  }
  for (const c of COTES) {
    if (!o['v' + c]) return ouvre(6, 'v' + c);
    if (e.tige[c] < 0.5) return tige(6, c, `Décolle la tige ${c} : un demi-tour à un tour, vers la droite.`, 0.75);
    if (e.tige[c] > TROP) return tige(6, c, `Tige ${c} trop vissée : reviens à un tour, vers la gauche.`, 1 - e.tige[c]);
  }
  if (!pressionLue(e) || COTES.some(c => abs(e.v['circ' + c]) - abs(e.v[c.toLowerCase()]) > 0.05)) return dit(7, 'Les pressions arrivent sur le manifold…');
  if (e.exercice === 'tout') return dit(7, 'Lis la BP et la HP, puis touche « Déposer » pour la suite.', { type: 'suite' });
  return fin(7, 'Lis la BP et la HP. Le manifold est posé : touche « J’ai terminé ».');
}

function consigneDepose(e, { dit, fin, ferme, ouvre, tige, o }) {
  const inverse = consigneInverse(e, dit, tige);
  if (inverse) return inverse;
  for (const c of COTES) if (e.sur[c] && !e.monte[c]) return e.tige[c] > 0
    ? tige(6, c, `Mets d’abord la tige ${c} en arrière toute.`, -AVANT)
    : dit(7, `Finis de dévisser le flexible ${COULEUR[c]}.`, T('racc' + c, -3));
  // une prise laissée ouverte à l'air : on la bouche avant de toucher à sa tige
  const remettre = c => dit(8, `Avec la clé, remets le bouchon de la prise ${c}.`, { type: 'bouchon', ou: 'prise' + c });
  for (const c of COTES) if (!e.sur[c] && !e.bouchons['prise' + c] && (e.tige.BP > 0 || e.tige.HP > 0)) return remettre(c);
  const plein = ['bp', 'centre', 'hp'].some(n => bar(e, n) > 0.3);
  if (e.monte.BP && (o.vBP || plein || e.tige.BP > 0 || bar(e, 'basBP') > SEUIL)) {
    if (!o.vBP && !plein && bar(e, 'basBP') <= SEUIL) return tige(5, 'BP', 'Mets la Rotalock BP en arrière toute : tourne à gauche jusqu’en butée.', -AVANT);
    if (o.vHP) return ferme(1, 'vHP');
    if (o.vJ) return ferme(1, 'vJ');
    for (const v of ['volBP', 'volHP']) if (o[v] < 1) return ouvre(2, v, ' : la HP se vide dans la BP');
    if (!o.vBP) return ouvre(3, 'vBP');
    if (e.tige.BP < DECOLLEE) return tige(3, 'BP', 'Décolle la tige BP d’un demi-tour : le compresseur doit vider le flexible.', 0.75);
    if (e.tige.BP > TROP) return tige(3, 'BP', 'Reviens en arrière sur la Rotalock BP : ce n’est pas elle qu’on visse.', 1 - e.tige.BP);
    if (e.tige.HP < AVANT) return tige(3, 'HP', 'Pump down : visse à fond la Rotalock HP de la bouteille, en siège avant.', AVANT);
    const p = Math.max(bar(e, 'bp'), bar(e, 'centre'), bar(e, 'hp'));     // ce que l'élève lit, pas la pression du circuit
    if (e.force) return p > 0.104 ? dit(4, 'Maintiens le tournevis jusqu’à 0,1 bar…') : dit(4, '0,1 bar : relâche le contacteur !', { type: 'forcer', on: false });
    if (e.pressostat) return dit(3, 'Le compresseur vide la BP. Attends que le pressostat coupe.');
    if (p < e.reste - 0.03) return dit(4, 'Compresseur arrêté. Regarde la BP : est-ce qu’elle remonte ?');
    if (Math.max(p, e.reste) > 0.2) return dit(4, 'La BP est remontée. Avec le tournevis isolé, appuie sur le contacteur et maintiens jusqu’à 0,1 bar.', { type: 'forcer', on: true });
    return ferme(5, 'vBP', ' : la pression ne remonte plus');
  }
  if (e.tige.HP > 0) return tige(6, 'HP', 'Mets la Rotalock HP en arrière toute : la ligne liquide se rouvre.', -AVANT);
  if (e.tige.BP > 0) return tige(6, 'BP', 'Mets la Rotalock BP en arrière toute.', -AVANT);
  if (!marche(e)) return dit(6, 'La pression remonte : le pressostat va remettre l’installation en marche…');
  if (o.vHP && e.monte.HP) return ferme(7, 'vHP');
  if (e.sur.BP) return dit(7, 'Dévisse le flexible bleu : rien ne sort.', T('raccBP', -3));
  if (e.sur.HP) return dit(7, 'Dévisse le flexible rouge : une petite fuite est inévitable.', T('raccHP', -3));
  for (const c of COTES) if (!e.bouchons['prise' + c]) return remettre(c);
  for (const c of COTES) if (!e.bouchons['tige' + c]) return dit(8, `À la main, remets le bouchon plastique de la tige ${c}.`, { type: 'bouchon', ou: 'tige' + c });
  for (const b of BOUCHONS) if (!e.detecte[b]) return dit(8, `Passe le détecteur de fuite sur le bouchon de la ${b.startsWith('prise') ? 'prise' : 'tige'} ${b.slice(-2)}.`, { type: 'detecter', ou: b });
  return fin(8, 'Pas de fuite. Le manifold est déposé : touche « J’ai terminé ».');
}

return { ERREURS, TOURS, AVANT, nouvelEtat, agir, avancer, bar, abs, marche, ligne, flexibleSur, consigne, terminer, note, retenues, signaler };
})();
if (typeof module !== 'undefined') module.exports = Moteur;
