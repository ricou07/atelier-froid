// Modèle frigorifique : chambre froide positive régulée par pump down.
// Le cycle est calculé au R134a ; pour un autre fluide, mêmes températures, et chaque pression est traduite avec ses tables (fluides.js).
// BP lue sur la courbe de rosée, HP sur la courbe de bulle : surchauffe et sous-refroidissement restent justes avec un mélange.
if (typeof require !== 'undefined') globalThis.TABLES_FLUIDES = require('./fluides.js');
// Les pressions, débits et températures se calculent les uns à partir des autres. Pressions absolues en bar, masses en g.
const Froid = (() => {
// R134a saturé : température, pression absolue, masse volumique du gaz
const SAT = [[-50, .295, 1.65], [-40, .512, 2.77], [-30, .844, 4.43], [-20, 1.327, 6.78], [-10, 2.006, 10.04], [0, 2.928, 14.43], [10, 4.146, 20.23], [20, 5.717, 27.78], [30, 7.702, 37.54], [40, 10.166, 50.09], [50, 13.179, 66.27], [60, 16.818, 87.38], [70, 21.168, 115.57], [80, 26.332, 154.9]];
const LN = SAT.map(([t, p, d]) => [t, Math.log(p), Math.log(d)]);
const entre = (x, c, y) => { let i = 1; while (i < LN.length - 1 && LN[i][c] < x) i++; const a = LN[i - 1], b = LN[i], k = (x - a[c]) / (b[c] - a[c]); return a[y] + k * (b[y] - a[y]); };
const psat = t => Math.exp(entre(t, 0, 1)), tsat = p => entre(Math.log(Math.max(.2, p)), 1, 0), rho = t => Math.exp(entre(t, 0, 2));
const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// refoulement : échauffement du gaz par rapport au R134a (compression à -8 / +40 °C, rendement 0,7)
const FLUIDES = {
  R134a: { nom: 'R134a', refoulement: 1 }, R513A: { nom: 'R513A', refoulement: .89 }, R448A: { nom: 'R448A', refoulement: 1.21, melange: true },
  R449A: { nom: 'R449A', refoulement: 1.19, melange: true }, R404A: { nom: 'R404A', refoulement: .94 },
};
for (const k in FLUIDES) for (const c of ['bulle', 'rosee']) FLUIDES[k][c] = TABLES_FLUIDES[k][c].map(Math.log);
/** Pression absolue d'un fluide à t °C, puis température à la pression p. courbe : 'bulle' | 'rosee'. */
const pression = (fl, courbe, t) => { const l = FLUIDES[fl][courbe], x = (t + 60) / 5, i = borne(Math.floor(x), 0, l.length - 2); return Math.exp(l[i] + (x - i) * (l[i + 1] - l[i])); };
const temperature = (fl, courbe, p) => { const l = FLUIDES[fl][courbe], y = Math.log(Math.max(.05, p)); let i = 0; while (i < l.length - 2 && l[i + 1] < y) i++; return -60 + 5 * (i + (y - l[i]) / (l[i + 1] - l[i])); };

const TA = 25, ATM = 1.013;
const CHARGE = 2500, FIXE = 600, EVAP = 350, BOUTEILLE = 2300;     // g : charge, tuyauteries et condenseur, évaporateur plein, bouteille pleine

/** Défauts possibles : charge (×), encrasse 0-1, filtre 0-1, detendeur 'ferme'|'bulbe', givre 0-1, clapets, incond (bar). */
function etat(tch = 12, d = {}, fl = 'R134a') {
  return { fl, tch, bp: psat(tch - 2), hp: psat(TA) + (d.incond || 0), me: 60, givre: d.givre || 0, sh: 8, ouv: .4, ouvEV: 0, temps: null, pel: 600,
    q: { m: 0, det: 0, evap: 0, qe: 0, qc: 0, sh: 0, sr: 0, bulles: false, tk: TA, to: tch, t2: TA, tliq: TA, tfiltre: TA, noye: 0 } };
}

/** c : compresseur, ev, vc (ventilateur condenseur), ve (ventilateur évaporateur), tous booléens. */
function avancer(f, c, d, dt) {
  const to = tsat(f.bp), incond = d.incond || 0, tk = tsat(f.hp - incond), q = f.q;
  // ---- évaporateur
  const air = c.ve ? 1 : .22, propre = 1 - .88 * f.givre, x = f.me / EVAP, mouille = borne(x), ecart = Math.max(0, f.tch - to);
  const ua = 150 * air * propre, qe = ua * Math.min(1, f.ouvEV < .05 && f.me > 0 ? Math.max(.4, mouille) : mouille * 1.02) * (f.tch - to);
  const sh = ecart * (1 - Math.exp(-6 * (1 - mouille))) * (c.ve ? 1 : .8);
  const tliq = Math.max(TA + .5, tk - q.sr), q0 = 398.6 + .58 * to - 200 - 1.41 * tliq;
  let evap = Math.max(qe, -200) / q0; if (f.me <= 0) evap = Math.min(evap, 0);
  // ---- compresseur
  const tasp = to + sh + (c.compresseur ? 4 : 0), taux = f.hp / f.bp;
  const eta = borne(.95 - .042 * (taux - 1), .05, .95) * (d.clapets ? .32 : 1);
  const m = c.compresseur ? 1.12 * eta * rho(to) * (273 + to) / (273 + tasp) : 0;
  const w = 11 * f.bp * 100 / rho(to) * (273 + tasp) / (273 + to) * (Math.pow(Math.max(1, taux), .0909) - 1);   // J/g
  const retour = d.clapets ? .9 * (f.hp - f.bp) * (c.compresseur ? .6 : 1) : 0;
  const noye = Math.max(0, x - 1) * (c.compresseur ? 12 : 0);
  // ---- ligne liquide : bouteille, filtre, électrovanne, détendeur
  const mr = CHARGE * (d.charge || 1) - FIXE - f.me - 6 * (f.bp - 2) - 8 * (f.hp - 10);
  const dispo = borne(mr / 220), plein = borne((mr - BOUTEILLE) / 900);
  f.ouvEV += ((c.ev ? 1 : 0) - f.ouvEV) * Math.min(1, dt / .3);
  const demande = d.detendeur === 'bulbe' ? 1 : borne((f.sh - 3) / 6, .03, 1), limite = d.detendeur === 'ferme' ? .17 : 1;
  f.ouv += (demande * limite - f.ouv) * Math.min(1, dt / 5);
  const kv = 6.3 * f.ouv * Math.max(1e-3, f.ouvEV), rf = .0006 + (d.filtre || 0) * .1, dp = Math.max(0, f.hp - f.bp);
  let det = f.ouvEV < .02 ? 0 : Math.sqrt(dp / (1 / (kv * kv) + rf));
  const pfiltre = f.hp - rf * det * det, tfiltre = Math.min(tliq, tsat(pfiltre - incond)), detente = tfiltre < tliq - .3;
  det *= dispo * (detente ? .92 : 1);
  // ---- condenseur
  const uac = 118 * (c.vc ? 1 : .16) * (1 - .62 * (d.encrasse || 0)) * (1 - .55 * plein);
  const qc = uac * (tk - TA), h2 = Math.max(150, 398.6 + .58 * to + .85 * (tasp - to) + w / .55 - 200 - 1.41 * tliq), cond = qc / h2;
  // ---- bilans
  f.me = borne(f.me + (det - evap - noye) * dt, 0, EVAP * 1.12);
  f.bp = borne(f.bp + (evap + noye + retour - m) * .045 * dt, .25, 12);
  f.hp = borne(f.hp + (m - retour - cond) * .07 * dt, .5, 30);
  f.sh += (sh - f.sh) * Math.min(1, dt / 5);
  if (f.stable && c.compresseur && c.ev && c.ve) f.tch += (4.9 - f.tch) * dt / 120;          // fonctionnement normal : chambre chargée, régime établi
  else f.tch += (24 * (TA - f.tch) + (c.ve ? 45 : 0) - qe) / 60000 * dt;
  const g = !c.ve && c.compresseur && to < -2 ? .003 : !d.givre && (c.ve || to > 1) ? -.002 : 0; f.givre = borne(f.givre + g * dt, 0, .92);
  // ---- grandeurs utiles ailleurs
  const srCible = c.compresseur ? dispo < 1 ? 4.5 * dispo * dispo : 4.5 + 9 * plein : 0;
  q.sr += (Math.min(srCible, Math.max(0, tk - TA - 1)) - q.sr) * Math.min(1, dt / 6);
  f.pel = m * w / .55 + 95;
  Object.assign(q, { m, det, evap, qe, qc, sh, tk, to, tliq, tfiltre, noye, bulles: c.compresseur && f.ouvEV > .5 && (dispo < .97 || detente), t2: tasp + w / .55 / .95 * FLUIDES[f.fl].refoulement });
  thermometres(f, c, dt);
}

// points de mesure : [nom, lieu]
const POINTS = {
  T1: 'Sortie évaporateur, au bulbe', T2: 'Aspiration compresseur', T3: 'Refoulement compresseur', T4: 'Entrée condenseur', T5: 'Sortie condenseur', T6: 'Départ bouteille liquide',
  T7: 'Sortie filtre déshydrateur', T8: 'Entrée détendeur', T9: 'Entrée évaporateur', A1: 'Air de la chambre (reprise évaporateur)', A2: 'Air soufflé par l’évaporateur', A3: 'Air du local (entrée condenseur)', A4: 'Air sortie condenseur',
};
const glissement = f => { const p = pression(f.fl, 'rosee', f.q.to); return f.q.to - temperature(f.fl, 'bulle', p); };
/** Pressions absolues dans le circuit, pour le fluide choisi. */
function pressions(f, d) {
  const air = (d && d.incond) || 0;
  return { BP: pression(f.fl, 'rosee', tsat(f.bp)), HP: pression(f.fl, 'bulle', tsat(f.hp - air)) + air * pression(f.fl, 'bulle', 40) / psat(40) };
}
function cibles(f, c, d) {
  const q = f.q, marche = c.compresseur && q.m > .3, coule = f.ouvEV > .5 && q.det > .2;
  const t1 = q.to + q.sh, soufflage = c.ve ? f.tch - Math.max(0, q.qe) / 210 : f.tch - 1;
  return {
    T1: marche ? t1 : f.tch, T2: marche ? t1 + 4 : TA - 3, T3: marche ? q.t2 : TA + 2, T4: marche ? q.t2 - 6 : TA + 1,
    T5: marche ? q.tliq : TA, T6: marche ? q.tliq - .3 : TA, T7: coule ? q.tfiltre - .4 : TA, T8: coule ? q.tfiltre - .8 : TA, T9: coule ? q.to + .6 - .7 * glissement(f) : marche ? q.to + q.sh : f.tch,
    A1: f.tch, A2: soufflage, A3: TA, A4: TA + Math.max(0, q.qc) / (c.vc ? 170 * (1 - .6 * ((d && d.encrasse) || 0)) : 60),
  };
}
function thermometres(f, c, dt) {
  const v = cibles(f, c, f.d); if (!f.temps) { f.temps = v; return; }
  for (const k in v) f.temps[k] += (v[k] - f.temps[k]) * Math.min(1, dt / (k[0] === 'A' ? 4 : 9));
}
const rel = p => p - ATM;
return { etat, avancer, psat, tsat, FLUIDES, pression, temperature, pressions, rel, POINTS, TA, ATM };
})();
if (typeof module !== 'undefined') module.exports = Froid;
