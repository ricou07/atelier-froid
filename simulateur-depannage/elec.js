// Modèle électrique : chaque fil, contact et récepteur est calculé (réseau de nœuds, valeurs complexes en 50 Hz).
// Aucun accès à la page. Une borne s'écrit « composant:repère », par exemple KM1:A1 ou X8:h (haut) et X8:b (bas).
const Elec = (() => {
const U = 230;                    // tension du réseau, en volts
const R_FIL = 0.01, R_CONTACT = 0.01, FUITE = 1e-8;

// [repère du fil, borne, borne, nature] ; le sens va de la source vers le récepteur
const FILS = [
  ['2', 'X1:h', 'Q1:3', 'ph'], ['3', 'X2:h', 'Q1:1', 'n'],
  ['4', 'Q1:4', 'Q2:3', 'ph'], ['4', 'Q1:4', 'F2:1', 'ph'], ['5', 'Q1:2', 'Q2:1', 'n'], ['5', 'Q1:2', 'F2:N', 'n'],
  ['7', 'Q2:2', 'KM1:1', 'n'], ['10', 'Q2:4', 'KM1:3', 'ph'],
  ['12', 'F1:4', 'KM1:5', 'ph'], ['9', 'F1:2', 'X3:h', 'n'], ['13', 'F1:6', 'X4:h', 'ph'], ['13', 'X4:h', 'X13:h', 'ph'],
  ['13', 'X4:b', 'M2:L', 'ph'], ['9', 'X3:b', 'M2:N', 'n'], ['13', 'X13:b', 'B2:1', 'ph'], ['15', 'B2:2', 'X14:b', 'ph'], ['15', 'X14:b', 'M3:L', 'ph'], ['9', 'X3:b', 'M3:N', 'n'],
  ['20', 'F2:2', 'F1:95', 'cde'], ['20', 'F1:95', 'F1:97', 'cde'], ['20', 'F2:2', 'H4:X1', 'cde'],
  ['21', 'F2:N′', 'KM1:A2', 'n'], ['21', 'KM1:A2', 'X11:h', 'n'], ['21', 'F2:N′', 'H4:X2', 'n'], ['21', 'H4:X2', 'H1:X2', 'n'], ['21', 'H1:X2', 'H2:X2', 'n'], ['21', 'H2:X2', 'H3:X2', 'n'],
  ['22', 'F1:96', 'X5:h', 'cde'], ['22', 'X5:b', 'B1:1', 'cde'], ['23', 'B1:2', 'X6:b', 'cde'], ['29', 'B1:4', 'X7:b', 'cde'], ['29', 'X7:h', 'H2:X1', 'cde'], ['30', 'F1:98', 'H3:X1', 'cde'],
  ['23', 'X6:b', 'B5:1', 'cde'], ['24', 'B5:2', 'X8:b', 'cde'], ['24', 'X8:h', 'KM1:A1', 'cde'],
  ['23', 'X6:h', 'KM1:13', 'cde'], ['23', 'KM1:13', 'S1:3', 'cde'], ['23', 'S1:3', 'S2:3', 'cde'], ['23', 'S2:3', 'S2:13', 'cde'],
  ['25', 'S1:4', 'X9:h', 'cde'], ['25', 'X9:b', 'B3:3', 'cde'], ['26', 'B3:4', 'X10:b', 'cde'], ['26', 'X10:b', 'EV1:1', 'cde'], ['21', 'X11:b', 'EV1:2', 'n'],
  ['27', 'KM1:14', 'X12:h', 'cde'], ['27', 'S2:4', 'KM1:14', 'cde'], ['27', 'X12:b', 'M1:L', 'cde'], ['21', 'X11:b', 'M1:N', 'n'], ['28', 'S2:14', 'H1:X1', 'cde'],
  ['6', 'PE:b', 'M2:PE', 'pe'], ['6', 'PE:b', 'M3:PE', 'pe'], ['6', 'PE:b', 'M1:PE', 'pe'],
].map(([n, a, b, nature]) => ({ id: `${a}>${b}`, n, a, b, nature }));
const FIL = Object.fromEntries(FILS.map(f => [f.id, f]));
const BORNIER = ['X1', 'X2', 'X3', 'X4', 'X13', 'X14', 'X5', 'X6', 'X7', 'X8', 'X9', 'X10', 'X11', 'X12'];

// contacts : [nom, borne, borne] ; leur position vient de l'état
const CONTACTS = [
  ['Q1', 'Q1:1', 'Q1:2'], ['Q1', 'Q1:3', 'Q1:4'], ['Q1', 'Q1:5', 'Q1:6'], ['Q2', 'Q2:1', 'Q2:2'], ['Q2', 'Q2:3', 'Q2:4'], ['Q2', 'Q2:5', 'Q2:6'], ['F2', 'F2:N', 'F2:N′'], ['F2', 'F2:1', 'F2:2'],
  ['KM1', 'KM1:1', 'KM1:2'], ['KM1p', 'KM1:3', 'KM1:4'], ['KM1', 'KM1:5', 'KM1:6'], ['KM1a', 'KM1:13', 'KM1:14'], ['KM1nc', 'KM1:21', 'KM1:22'],
  ['F1nc', 'F1:95', 'F1:96'], ['F1no', 'F1:97', 'F1:98'], ['B1nc', 'B1:1', 'B1:2'], ['B1no', 'B1:1', 'B1:4'],
  ['B5', 'B5:1', 'B5:2'], ['B2', 'B2:1', 'B2:2'], ['B3', 'B3:3', 'B3:4'], ['S1', 'S1:3', 'S1:4'], ['S2', 'S2:3', 'S2:4'], ['S2', 'S2:13', 'S2:14'],
];
// récepteurs : puissance active et cos φ à 230 V, résistance mesurée à l'ohmmètre
const RECEPTEURS = {
  M2: { a: 'M2:L', b: 'M2:N', ohm: 2.8 }, M3: { a: 'M3:L', b: 'M3:N', p: 75, cos: .65, ohm: 95 }, M1: { a: 'M1:L', b: 'M1:N', p: 45, cos: .6, ohm: 140 },
  KM1: { a: 'KM1:A1', b: 'KM1:A2', p: 2.6, cos: .35, ohm: 620 }, EV1: { a: 'EV1:1', b: 'EV1:2', p: 9, cos: .55, ohm: 1150 },
  ...Object.fromEntries(['H1', 'H2', 'H3', 'H4'].map(h => [h, { a: h + ':X1', b: h + ':X2', p: 1.2, cos: .9, ohm: 220000 }])),
};
// F1 est embroché sous KM1 : ses trois broches entrent dans les bornes 2, 4 et 6 du contacteur, sans fil
const RESISTANCES = [['KM1:2', 'F1:2', .06], ['KM1:4', 'F1:4', .06], ['KM1:6', 'F1:6', .06]];

const noeuds = [...new Set([...FILS.flatMap(f => [f.a, f.b]), ...CONTACTS.flatMap(c => [c[1], c[2]]), ...BORNIER.flatMap(x => [x + ':h', x + ':b']), 'PE:h', 'PE:b', ...Object.values(RECEPTEURS).flatMap(r => [r.a, r.b])])];
const N = noeuds.length, IDX = Object.fromEntries(noeuds.map((n, i) => [n, i]));

/** Résout G·V = I (complexe). branches : [i, j, gRe, gIm] ; fixes : {nœud: tension} ; injections : [[nœud, courant]]. */
function systeme(branches, fixes, injections = []) {
  const L = N + 1, re = Array.from({ length: N }, () => new Float64Array(L)), im = Array.from({ length: N }, () => new Float64Array(L));
  for (let i = 0; i < N; i++) re[i][i] = FUITE;
  for (const [i, j, g, b] of branches) { re[i][i] += g; re[j][j] += g; re[i][j] -= g; re[j][i] -= g; im[i][i] += b; im[j][j] += b; im[i][j] -= b; im[j][i] -= b; }
  for (const [i, v] of injections) re[i][N] += v;
  for (const k in fixes) { const i = IDX[k]; re[i].fill(0); im[i].fill(0); re[i][i] = 1; re[i][N] = fixes[k]; }
  for (let c = 0; c < N; c++) {
    let p = c, m = -1; for (let l = c; l < N; l++) { const a = re[l][c] ** 2 + im[l][c] ** 2; if (a > m) { m = a; p = l; } }
    [re[c], re[p]] = [re[p], re[c]]; [im[c], im[p]] = [im[p], im[c]];
    const pr = re[c][c], pi = im[c][c], d = pr * pr + pi * pi;
    for (let l = c + 1; l < N; l++) {
      const ar = re[l][c], ai = im[l][c]; if (ar === 0 && ai === 0) continue;
      const fr = (ar * pr + ai * pi) / d, fi = (ai * pr - ar * pi) / d, R = re[l], I = im[l], Rc = re[c], Ic = im[c];
      for (let k = c; k < L; k++) { const x = Rc[k], y = Ic[k]; if (x === 0 && y === 0) continue; R[k] -= fr * x - fi * y; I[k] -= fr * y + fi * x; }
    }
  }
  const vr = new Float64Array(N), vi = new Float64Array(N);
  for (let i = N - 1; i >= 0; i--) {
    let sr = re[i][N], si = im[i][N];
    for (let k = i + 1; k < N; k++) { const x = re[i][k], y = im[i][k]; if (x === 0 && y === 0) continue; sr -= x * vr[k] - y * vi[k]; si -= x * vi[k] + y * vr[k]; }
    const pr = re[i][i], pi = im[i][i], d = pr * pr + pi * pi; vr[i] = (sr * pr + si * pi) / d; vi[i] = (si * pr - sr * pi) / d;
  }
  return { vr, vi };
}

/** Branches passives, communes au 50 Hz et à l'ohmmètre.
 *  s.ferme : position des contacts ; s.rFil : résistance ajoutée par fil (Infinity = coupé) ; s.rPole : contact KM1 3-4 usé. */
function passif(s, seul) {
  const l = [], met = (a, b, r) => { if (r < 1e9 && (!seul || (a.startsWith(seul) && b.startsWith(seul)))) l.push([IDX[a], IDX[b], 1 / r, 0]); };
  for (const f of FILS) met(f.a, f.b, R_FIL + (s.rFil[f.id] || 0));
  for (const x of [...BORNIER, 'PE']) met(x + ':h', x + ':b', R_CONTACT);
  for (const [n, a, b] of CONTACTS) { const f = n === 'KM1p' ? s.ferme.KM1 : n === 'KM1a' ? s.ferme.KM1 && !s.auxHS : s.ferme[n]; if (f) met(a, b, R_CONTACT + (n === 'KM1p' ? s.rPole || 0 : 0)); }
  for (const [a, b, r] of RESISTANCES) met(a, b, r);
  return l;
}
const mod = (x, y) => Math.hypot(x, y);

/** Calcule l'installation sous tension.
 *  s.m2 : {p, cos} du compresseur ; s.coupes : récepteurs dont l'enroulement est coupé ; s.bloque : compresseur calé.
 *  Un moteur garde sa puissance quand la tension baisse : son courant monte. */
function resoudre(s) {
  const base = passif(s), v = {}; let r;
  for (const k in RECEPTEURS) v[k] = U;
  for (let tour = 0; tour < 6; tour++) {
    const b = base.slice();
    for (const k in RECEPTEURS) {
      if (s.coupes[k]) continue;
      const R = RECEPTEURS[k]; let { p, cos } = k === 'M2' ? s.m2 : R, u = U;
      if (k === 'M2' && (s.bloque || v.M2 < 150)) { p = 2100; cos = .5; } else if (k[0] === 'M') u = Math.max(150, v[k]);
      b.push([IDX[R.a], IDX[R.b], p / (u * u), -p * Math.tan(Math.acos(cos)) / (u * u)]);
    }
    r = systeme(b, { 'X1:b': U, 'X2:b': 0, 'PE:b': 0 });
    let ecart = 0;
    for (const k in RECEPTEURS) { const R = RECEPTEURS[k], n = tension(r, R.a, R.b), w = n < 1 ? U : n; ecart = Math.max(ecart, Math.abs(w - v[k])); v[k] = w; }
    if (ecart < .5) break;
  }
  return Object.assign(r, { s });
}
const tension = (r, a, b) => mod(r.vr[IDX[a]] - r.vr[IDX[b]], r.vi[IDX[a]] - r.vi[IDX[b]]);
function phaseur(r, id) {
  const f = FIL[id], R = R_FIL + (r.s.rFil[id] || 0), a = IDX[f.a], b = IDX[f.b];
  return R < 1e9 ? [(r.vr[a] - r.vr[b]) / R, (r.vi[a] - r.vi[b]) / R] : [0, 0];
}
const courant = (r, id) => { const i = mod(...phaseur(r, id)); return i < 1e-4 ? 0 : i; };
/** Pince sur un fil, pointe rouge en a, pointe noire en b. P est négative si la pince ou les pointes sont à l'envers. */
function puissance(r, id, a, b) {
  const [ir, ii] = phaseur(r, id), ur = r.vr[IDX[a]] - r.vr[IDX[b]], ui = r.vi[IDX[a]] - r.vi[IDX[b]];
  const P = ur * ir + ui * ii, Q = ui * ir - ur * ii, Ueff = mod(ur, ui), I = courant(r, id), S = I ? Ueff * I : 0;
  return { U: Ueff, I, P: S ? P : 0, Q: S ? Q : 0, S, cos: S > .05 ? P / S : null };
}
/** Deux bornes du même appareil : la mesure se fait fils débranchés, sinon les circuits en parallèle la faussent. */
const isolee = (a, b) => { const c = a.split(':')[0] + ':'; return b.startsWith(c) && !BORNIER.includes(c.slice(0, -1)) ? c : null; };
/** Ohmmètre : résistance entre deux bornes, ou null si une des bornes est sous tension. Infinity = circuit ouvert. */
function ohm(r, a, b) {
  if (tension(r, a, 'PE:h') > 5 || tension(r, b, 'PE:h') > 5) return null;
  if (a === b) return 0;
  const seul = isolee(a, b), br = passif(r.s, seul);
  for (const k in RECEPTEURS) if (!r.s.coupes[k] && (!seul || RECEPTEURS[k].a.startsWith(seul))) br.push([IDX[RECEPTEURS[k].a], IDX[RECEPTEURS[k].b], 1 / RECEPTEURS[k].ohm, 0]);
  const x = systeme(br, {}, [[IDX[a], 1e-3], [IDX[b], -1e-3]]), R = Math.abs(x.vr[IDX[a]] - x.vr[IDX[b]]) / 1e-3;
  return R > 2e6 ? Infinity : R;
}
const bornesDe = c => noeuds.filter(n => n.startsWith(c + ':'));
const filsDe = c => FILS.filter(f => f.a.startsWith(c + ':') || f.b.startsWith(c + ':'));
return { U, FILS, FIL, BORNIER, RECEPTEURS, noeuds, resoudre, tension, courant, puissance, ohm, isolee, bornesDe, filsDe };
})();
if (typeof module !== 'undefined') module.exports = Elec;
