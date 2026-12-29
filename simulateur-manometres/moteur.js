// Moteur du simulateur : état de l'installation, pressions, erreurs, note, consignes.
// Aucun accès à la page : tout se teste avec  node --test sources/simulateur-manometres/moteur.test.js
const Moteur = (() => {

// ============ RÉGLAGES FACILES À CHANGER ============
// Barème : points retirés sur 20 (chaque erreur ne compte qu'une fois).
const ERREURS = {
  epi: { points: 6, titre: 'Gants et lunettes oubliés', texte: 'Le fluide sous pression brûle par le froid. On met les gants et les lunettes avant de toucher à l’installation.' },
  connecteurOuvert: { points: 3, titre: 'Connecteur vissé robinet ouvert', texte: 'Robinet ouvert, le fluide part tout de suite dans le flexible. On visse toujours le connecteur robinet fermé.' },
  jet: { points: 6, titre: 'Jet de fluide', texte: 'Tu as ouvert une partie sous pression : le fluide est parti dans l’air. C’est interdit et dangereux.' },
  sansVide: { points: 6, titre: 'Pas de tirage au vide', texte: 'Le manifold et les flexibles étaient pleins d’air. Cet air est maintenant dans l’installation.' },
  airPiege: { points: 3, titre: 'Air piégé non aspiré', texte: 'Il restait de l’air entre la vanne du flexible BP et le connecteur. Pompe en marche, on ouvre cette vanne puis on la referme.' },
  fluidePompe: { points: 6, titre: 'Circuit ouvert vers la pompe à vide', texte: 'Le fluide de l’installation part dans la pompe à vide. On isole et on retire la pompe avant d’ouvrir le robinet du connecteur.' },
  pompeVanneOuverte: { points: 3, titre: 'L’air est revenu par le flexible jaune', texte: 'On ferme la vanne jaune avant d’arrêter ou de débrancher la pompe à vide. Sinon le vide est perdu.' },
  robinetTropTot: { points: 3, titre: 'Robinet fermé avant 0 bar', texte: 'Il reste du fluide sous pression dans le flexible. On attend 0 bar au manomètre BP.' },
  sansPumpDown: { points: 6, titre: 'Débranchement sans pump down', texte: 'Le flexible était encore plein de fluide : il est parti dans l’air. On ferme d’abord la vanne liquide et on attend 0 bar.' },
  robinetTropTard: { points: 3, titre: 'Robinet fermé trop tard', texte: 'La BP est passée sous 0 bar : le compresseur tourne en vide et de l’air peut entrer. On ferme le robinet dès 0 bar.' },
  robinetOuvert: { points: 3, titre: 'Connecteur dévissé robinet ouvert', texte: 'À 0 bar, on ferme le robinet du connecteur avant de le dévisser.' },
  liqFermee: { points: 6, titre: 'Vanne du climatiseur non rouverte', texte: 'Le fluide ne circule plus : le climatiseur ne refroidit pas et le compresseur chauffe. On rouvre la vanne à fond.' },
  mauvaiseVanne: { points: 3, titre: 'Mauvaise vanne fermée', texte: 'Tu as fermé la vanne gaz (gros diamètre). Pour le pump down, on ferme la vanne liquide, celle du petit diamètre.' },
  bouchon: { points: 2, titre: 'Bouchon non remis', texte: 'Les bouchons protègent les vannes et complètent l’étanchéité. On les remet tous.' },
  fuite: { points: 2, titre: 'Recherche de fuite oubliée', texte: 'On termine en passant le détecteur sur la prise de pression et sur la vanne liquide.' },
  rangement: { points: 3, titre: 'Manifold ou pompe mal isolés à la fin', texte: 'À la fin de la pose, les volants, la vanne jaune et la vanne HP sont fermés, la pompe est arrêtée et débranchée.' },
  inacheve: { points: 12, titre: 'Exercice inachevé', texte: 'Pose : la pression du climatiseur se lit au manomètre BP. Dépose : le connecteur est débranché.' },
};
// Pressions en bar absolu (bar lu au manomètre + 1), R32.
const P_ARRET = 14.7;        // climatiseur à l'arrêt, 20 °C : 13,7 bar au manomètre
const P_FROID = 9.5;         // BP en marche, mode froid : 8,5 bar au manomètre
const VITESSE_PUMP_DOWN = 0.132;   // 0,132 : 20 secondes de 8,5 à 0 bar
const DEBIT_POMPE = 0.09;    // 0,09 : vide en 10 secondes environ
const SEUIL_TOT = 0.5, SEUIL_TARD = -0.3;  // bar au manomètre : robinet fermé trop tôt / trop tard
const TOURS = { volBP: 1, volHP: 1, robinet: 1, liq: 4, gaz: 4, connecteur: 3 };
// =====================================================

// Une faute qui en contient une autre : seule la plus lourde compte.
const CONTIENT = { sansVide: ['airPiege'], sansPumpDown: ['robinetTropTot'], jet: ['robinetOuvert'] };
const VOL = { circ: 2, bas: 0.02, bp: 0.05, centre: 0.06, hp: 0.05 };   // litres
const PASSAGE = 0.15;

const air = () => ({ air: 1, flu: 0 });
const vide = () => ({ air: 0.003, flu: 0 });
const fluide = p => ({ air: 0, flu: p });
const abs = v => v.air + v.flu;
const epiMis = e => e.gants && e.lunettes;

/** exercice : pose | depose | tout ; mode : guide | evaluation. */
function nouvelEtat(exercice, mode, alea = Math.random) {
  const pose = exercice !== 'depose', o = () => alea() < 0.5 ? 1 : 0;
  return {
    exercice, mode, phase: pose ? 'pose' : 'depose', t: 0, fini: false,
    gants: false, lunettes: false,
    // 0 = fermé, 1 = ouvert
    ouv: pose ? { volBP: o(), volHP: o(), vBP: o(), vHP: 1, vJ: o(), robinet: 1, liq: 1, gaz: 1 }
      : { volBP: 0, volHP: 0, vBP: 1, vHP: 0, vJ: 0, robinet: 1, liq: 1, gaz: 1 },
    connecteur: pose ? 0 : 3, monte: !pose,       // tours vissés ; monté = étanche sur la prise
    bouchons: { prise: pose, liq: true, gaz: true },  // true = en place
    jauneBranche: false, pompe: false, clim: pose ? 'arret' : 'froid',
    pumpDown: false, detecte: { prise: false, liq: false },
    v: pose ? { circ: fluide(P_ARRET), bas: air(), bp: air(), centre: air(), hp: air() }
      : { circ: fluide(P_FROID), bas: fluide(P_FROID), bp: fluide(P_FROID), centre: vide(), hp: vide() },
    relies: pose ? [] : ['bas', 'bp'],            // volumes en contact avec le circuit
    jet: 0, jetOu: null, erreurs: [],
  };
}

function signaler(e, code) {
  if (e.erreurs.some(x => x.code === code)) return;
  e.erreurs.push({ code, t: e.t });
}
function jet(e, ou) { e.jet = 1.6; e.jetOu = ou; }

/** Pression lue au manomètre, en bar. */
const bar = (e, ou) => abs(e.v[ou]) - 1;

// ---------- actions de l'élève
const refus = raison => ({ ok: false, raison });
const OK = { ok: true };

function agir(e, a) {
  if (e.fini) return refus('L’exercice est terminé.');
  if (a.type === 'epi') { e[a.quoi] = !e[a.quoi]; return OK; }
  const r = appliquer(e, a);
  if (r.ok) { if (!epiMis(e)) signaler(e, 'epi'); contacts(e, a); }
  return r;
}

function appliquer(e, a) {
  const o = e.ouv;
  switch (a.type) {
    case 'quart':
      o[a.piece] = o[a.piece] ? 0 : 1;
      return OK;
    case 'tourner': return tourner(e, a.piece, a.delta);
    case 'bouchon': return bouchon(e, a.ou);
    case 'jaune':
      if (e.jauneBranche && o.vJ && abs(e.v.centre) < 0.5) signaler(e, 'pompeVanneOuverte');
      e.jauneBranche = !e.jauneBranche;
      return OK;
    case 'pompe':
      if (e.pompe && e.jauneBranche && o.vJ && abs(e.v.centre) < 0.5) signaler(e, 'pompeVanneOuverte');
      e.pompe = !e.pompe;
      return OK;
    case 'clim':
      if (e.phase === 'depose') return refus('Le climatiseur doit rester en marche, en mode froid.');
      if (e.exercice !== 'tout') return refus('Dans cet exercice, le climatiseur reste à l’arrêt.');
      if (!pressionLue(e)) return refus('Termine d’abord la pose : le manomètre BP ne lit pas encore la pression.');
      controlePose(e);
      e.clim = 'froid'; e.phase = 'depose';
      return OK;
    case 'detecter':
      if (e.phase === 'pose') return refus('Le détecteur sert à la fin de la dépose.');
      if (e.connecteur > 0) return refus('Débranche d’abord le connecteur, puis cherche les fuites.');
      if (a.ou in e.detecte) e.detecte[a.ou] = true;
      return OK;
  }
  return refus('Geste inconnu.');
}

// delta en tours, positif = vers la droite. Visser ferme, sauf la molette du connecteur : vissée, elle ouvre.
function tourner(e, piece, delta) {
  if (piece === 'connecteur') {
    if (e.bouchons.prise) return refus('Retire d’abord le bouchon de la prise de pression, avec la clé.');
    const c = e.connecteur = butee(e.connecteur + delta, 3, delta);
    if (!e.monte && c === 3) {
      e.monte = true;
      if (e.ouv.robinet) signaler(e, 'connecteurOuvert');
    } else if (e.monte && c < 2.5) devisser(e);
    return OK;
  }
  if ((piece === 'liq' || piece === 'gaz') && e.bouchons[piece]) return refus('Retire d’abord le bouchon de la vanne, avec la clé.');
  const avant = e.ouv[piece], sens = piece === 'robinet' ? 1 : -1, pas = sens * delta / TOURS[piece];
  const apres = e.ouv[piece] = butee(avant + pas, 1, pas);
  if (piece === 'liq' && apres === 0 && e.clim === 'froid') e.pumpDown = true;
  if (piece === 'gaz' && apres < 0.5 && avant >= 0.5) signaler(e, 'mauvaiseVanne');
  if (piece === 'robinet' && avant > 0 && apres === 0 && e.monte && e.phase === 'depose' && e.pumpDown && bar(e, 'bas') > SEUIL_TOT)
    signaler(e, 'robinetTropTot');
  return OK;
}
// La fin de course « accroche » : l'élève n'a pas à tomber pile sur la butée.
function butee(x, max, sens) {
  if (sens > 0 && x > max * 0.97) return max;
  if (sens < 0 && x < max * 0.03) return 0;
  return x;
}

function devisser(e) {
  e.monte = false;
  if (e.ouv.robinet) {
    if (bar(e, 'circ') > SEUIL_TOT) { signaler(e, 'jet'); jet(e, 'prise'); } else signaler(e, 'robinetOuvert');
    return;
  }
  const p = bar(e, 'bas');
  if (p <= SEUIL_TOT) return;
  jet(e, 'prise');                                   // fluide resté dans le bas du flexible
  signaler(e, e.pumpDown && p < 5 ? 'robinetTropTot' : e.phase === 'depose' ? 'sansPumpDown' : 'jet');
  e.v.bas = { air: 0, flu: 1 }; if (e.ouv.vBP) e.v.bp = { air: 0, flu: 1 };
}

function bouchon(e, ou) {
  if (ou === 'prise' && !e.bouchons.prise && e.connecteur > 0) return refus('Le connecteur est vissé sur la prise de pression.');
  e.bouchons[ou] = !e.bouchons[ou];
  return OK;
}

// ---------- mise en contact du circuit avec les flexibles
function volumesRelies(e) {
  const o = e.ouv, l = [];
  if (!(e.monte && o.robinet)) return l;
  l.push('bas');
  if (o.vBP) l.push('bp');
  if (o.vBP && o.volBP) l.push('centre');
  if (o.vBP && o.volBP && o.volHP) l.push('hp');
  return l;
}
function contacts(e, a) {
  const l = volumesRelies(e);
  const auVissage = a.type === 'tourner' && a.piece === 'connecteur';
  for (const n of l) if (!e.relies.includes(n) && e.v[n].air > 0.1) {
    if (n !== 'bas') signaler(e, 'sansVide'); else if (!auVissage) signaler(e, 'airPiege');
  }
  e.relies = l;
  if (l.includes('centre') && e.ouv.vJ && e.jauneBranche && e.pompe) signaler(e, 'fluidePompe');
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
function airLibre(e, n, h) {
  const V = e.v[n], p = abs(V), k = 1 - Math.exp(-PASSAGE / VOL[n] * h);
  if (p > 1.5 && V.flu > 0.5) { signaler(e, 'jet'); jet(e, { bas: 'prise', centre: 'jaune', hp: 'rouge' }[n]); }
  if (p > 1) { const f = 1 - k * (p - 1) / p; V.air *= f; V.flu *= f; } else V.air += (1 - p) * k;
}

function avancer(e, dt) {
  if (e.fini) return;
  const n = Math.max(1, Math.ceil(dt / 0.025)), h = dt / n, o = e.ouv;
  for (let i = 0; i < n; i++) {
    // circuit BP du climatiseur
    const c = e.v.circ, p = abs(c);
    let d;
    if (e.clim === 'arret') d = 2 * Math.max(o.liq, o.gaz) * (P_ARRET - p);
    else {
      const arrivee = P_FROID * o.gaz + 16 * (1 - o.gaz);      // vanne gaz fermée : le compresseur n'aspire plus ici
      const k = VITESSE_PUMP_DOWN * (p < 1.5 ? 0.6 : 1);
      d = 0.5 * o.liq * (arrivee - p) - (1 - o.liq) * o.gaz * k * (p - 0.1);
    }
    if (d > 0) c.flu += d * h; else { const f = 1 + d * h / p; c.air *= f; c.flu *= f; }

    // flexibles et manifold
    if (e.monte) echange(e, 'circ', 'bas', o.robinet, h);
    else if (o.robinet) airLibre(e, 'bas', h);
    echange(e, 'bas', 'bp', o.vBP, h);
    echange(e, 'bp', 'centre', o.volBP, h);
    echange(e, 'hp', 'centre', o.volHP, h);
    if (o.vHP) airLibre(e, 'hp', h);
    if (o.vJ) {
      if (e.jauneBranche && e.pompe) {
        const f = Math.exp(-DEBIT_POMPE / VOL.centre * h), z = e.v.centre;
        z.air = 0.003 + (z.air - 0.003) * f; z.flu *= f;
      } else airLibre(e, 'centre', h);
    }
    if (e.clim === 'froid' && e.monte && o.robinet && bar(e, 'circ') < SEUIL_TARD) signaler(e, 'robinetTropTard');
  }
  e.t += dt;
  e.jet = Math.max(0, e.jet - dt);
}

// ---------- contrôle final
const pressionLue = e => e.monte && e.ouv.robinet > 0.5 && e.ouv.vBP === 1 && bar(e, 'bp') > 5;
const isole = e => !(e.ouv.volBP || e.ouv.volHP || e.ouv.vHP || e.ouv.vJ || e.pompe || e.jauneBranche);

function controlePose(e) {
  if (!pressionLue(e)) signaler(e, 'inacheve'); else if (!isole(e)) signaler(e, 'rangement');
  controleVannes(e);
}
function controleVannes(e) {
  if (e.ouv.liq < 1 || e.ouv.gaz < 1) signaler(e, 'liqFermee');
}
function terminer(e) {
  if (e.fini) return;
  if (e.phase === 'pose') {
    controlePose(e);
    if (e.exercice === 'tout') signaler(e, 'inacheve');
    if (!e.bouchons.liq || !e.bouchons.gaz) signaler(e, 'bouchon');
  } else {
    controleVannes(e);
    if (e.connecteur > 0) signaler(e, 'inacheve');
    else {
      if (!(e.bouchons.prise && e.bouchons.liq && e.bouchons.gaz)) signaler(e, 'bouchon');
      if (!(e.detecte.prise && e.detecte.liq)) signaler(e, 'fuite');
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
const FERMER = { volBP: T('volBP', 1), volHP: T('volHP', 1), robinet: T('robinet', -1), vBP: Q('vBP'), vHP: Q('vHP'), vJ: Q('vJ') };
const OUVRIR = { volBP: T('volBP', -1), volHP: T('volHP', -1), robinet: T('robinet', 1), vBP: Q('vBP'), vJ: Q('vJ') };
const NOM = { volBP: 'le volant BP', volHP: 'le volant HP', robinet: 'le robinet du connecteur', vBP: 'la vanne du flexible BP', vHP: 'la vanne du flexible HP', vJ: 'la vanne du flexible jaune' };

function consigne(e) {
  const o = e.ouv, dit = (etape, texte, action) => ({ etape, total: 7, texte, action, fini: false });
  const fin = (etape, texte) => ({ etape, total: 7, texte, fini: true });
  if (!e.gants) return dit(1, 'Mets les gants : le fluide brûle par le froid.', { type: 'epi', quoi: 'gants' });
  if (!e.lunettes) return dit(1, 'Mets les lunettes de protection.', { type: 'epi', quoi: 'lunettes' });
  return e.phase === 'pose' ? consignePose(e, o, dit, fin) : consigneDepose(e, o, dit, fin);
}

function consignePose(e, o, dit, fin) {
  const ferme = (etape, v, suite = '') => dit(etape, `Ferme ${NOM[v]}${suite}.`, FERMER[v]);
  const ouvre = (etape, v, suite = '') => dit(etape, `Ouvre ${NOM[v]}${suite}.`, OUVRIR[v]);
  const SOUS_VIDE = 0.045;
  if (e.monte && o.robinet && (o.vBP || abs(e.v.bp) < SOUS_VIDE)) {     // circuit ouvert vers le manifold
    for (const v of ['volBP', 'volHP', 'vJ', 'vHP']) if (o[v]) return ferme(6, v);
    if (e.pompe) return dit(6, 'Arrête la pompe à vide.', { type: 'pompe' });
    if (e.jauneBranche) return dit(6, 'Débranche le flexible jaune de la pompe à vide.', { type: 'jaune' });
    if (!o.vBP) return ouvre(7, 'vBP');
    if (o.robinet < 1) return ouvre(7, 'robinet', ' à fond');
    if (bar(e, 'bp') < 5) return dit(7, 'La pression monte au manomètre BP…');
    if (e.exercice === 'tout') return dit(7, 'Lis la pression BP, puis mets le climatiseur en marche, en mode froid.', { type: 'clim' });
    return fin(7, 'Lis la pression au manomètre BP. Le manifold est posé : touche « J’ai terminé ».');
  }
  if (!e.monte) {
    for (const v of ['volBP', 'volHP', 'vBP', 'vHP', 'vJ', 'robinet']) if (o[v]) return ferme(2, v);
    if (e.bouchons.prise) return dit(3, 'Avec la clé, retire le bouchon de la prise de pression.', { type: 'bouchon', ou: 'prise' });
    return dit(3, 'Visse le connecteur sur la prise de pression, robinet fermé.', T('connecteur', 3));
  }
  if (o.robinet) return ferme(3, 'robinet');
  const sousVide = ['bp', 'centre', 'hp'].every(n => abs(e.v[n]) < SOUS_VIDE);
  if (!sousVide) {
    if (o.vHP) return ferme(4, 'vHP', ' : elle reste fermée pendant le vide');
    if (!e.jauneBranche) return dit(4, 'Branche le flexible jaune sur la pompe à vide.', { type: 'jaune' });
    for (const v of ['vJ', 'volBP', 'volHP']) if (o[v] < 1) return ouvre(4, v);
    if (!e.pompe) return dit(4, 'Démarre la pompe à vide.', { type: 'pompe' });
    return dit(o.vBP ? 5 : 4, 'Attends que les deux aiguilles descendent à −1 bar.');
  }
  if (abs(e.v.bas) >= SOUS_VIDE) {
    if (!o.vBP) return ouvre(5, 'vBP', ' pour aspirer l’air piégé');
    return dit(5, 'L’air piégé est aspiré par la pompe…');
  }
  if (o.vBP) return ferme(5, 'vBP');
  for (const v of ['volBP', 'volHP', 'vJ']) if (o[v]) return ferme(6, v);
  if (e.pompe) return dit(6, 'Arrête la pompe à vide.', { type: 'pompe' });
  if (e.jauneBranche) return dit(6, 'Débranche le flexible jaune de la pompe à vide.', { type: 'jaune' });
  return ouvre(7, 'robinet');
}

function consigneDepose(e, o, dit, fin) {
  if (o.gaz < 1) return e.bouchons.gaz
    ? dit(2, 'Retire le bouchon de la vanne gaz : elle n’est pas ouverte à fond.', { type: 'bouchon', ou: 'gaz' })
    : dit(2, 'Rouvre la vanne gaz (gros diamètre) à la clé 6 pans.', T('gaz', -4));
  const rouvrir = () => e.bouchons.liq
    ? dit(5, 'Retire le bouchon de la vanne liquide.', { type: 'bouchon', ou: 'liq' })
    : dit(5, 'Rouvre la vanne liquide à fond, avec la clé 6 pans.', T('liq', -4));
  if (e.monte) {
    if (o.robinet) {
      if (!o.vBP) return dit(2, 'Ouvre la vanne du flexible BP pour lire la pression.', OUVRIR.vBP);
      if (e.bouchons.liq) return dit(2, 'Avec la clé, retire le bouchon de la vanne liquide (petit diamètre).', { type: 'bouchon', ou: 'liq' });
      if (o.liq > 0) return dit(2, 'Ferme la vanne liquide avec la clé 6 pans : c’est le pump down.', T('liq', 4));
      if (bar(e, 'bp') > 0.15) return dit(3, 'Surveille le manomètre BP et attends 0 bar.');
      return dit(4, '0 bar : ferme tout de suite le robinet du connecteur.', FERMER.robinet);
    }
    if (bar(e, 'bas') > SEUIL_TOT) return dit(3, 'Il reste de la pression dans le flexible : rouvre le robinet du connecteur.', OUVRIR.robinet);
  }
  if (o.liq < 1) return rouvrir();
  if (e.connecteur > 0) return dit(6, e.monte ? 'Dévisse le connecteur : aucune perte de fluide.' : 'Finis de dévisser le connecteur.', T('connecteur', -3));
  for (const [ou, nom] of [['prise', 'la prise de pression'], ['liq', 'la vanne liquide'], ['gaz', 'la vanne gaz']])
    if (!e.bouchons[ou]) return dit(6, `Avec la clé, remets le bouchon de ${nom}.`, { type: 'bouchon', ou });
  if (!e.detecte.prise) return dit(7, 'Passe le détecteur de fuite sur la prise de pression.', { type: 'detecter', ou: 'prise' });
  if (!e.detecte.liq) return dit(7, 'Passe le détecteur de fuite sur la vanne liquide.', { type: 'detecter', ou: 'liq' });
  return fin(7, 'Pas de fuite. Le manifold est déposé : touche « J’ai terminé ».');
}

return { ERREURS, TOURS, nouvelEtat, agir, avancer, bar, abs, consigne, terminer, note, retenues, signaler };
})();
if (typeof module !== 'undefined') module.exports = Moteur;
