// Calculs de la centrale de traitement d'air (CTA). Aucun dessin ici.
// Notations du cours : Ts, HR, rs (g/kg as), Hs (kJ/kg as), Vs (m³/kg as), Th, Tr. Pression 100 000 Pa comme le diagramme du cours.

// ============ AIR HUMIDE ============
const Air = (() => {
  const P = 100000;
  const dicho = (f, a, b) => { for (let i = 0; i < 42; i++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; } return (a + b) / 2; };   // f croissante
  /** pression de vapeur saturante (Pa), formules ASHRAE, glace sous 0 °C */
  const pvs = t => {
    const T = t + 273.15;
    return Math.exp(t < 0
      ? -5674.5359 / T + 6.3925247 - 9.677843e-3 * T + 6.2215701e-7 * T ** 2 + 2.0747825e-9 * T ** 3 - 9.484024e-13 * T ** 4 + 4.1635019 * Math.log(T)
      : -5800.2206 / T + 1.3914993 - .048640239 * T + 4.1764768e-5 * T ** 2 - 1.4452093e-8 * T ** 3 + 6.5459673 * Math.log(T));
  };
  const wDe = pv => .621945 * pv / (P - pv);                       // kg d'eau par kg d'air sec
  const wSat = t => wDe(pvs(t));
  const h = (t, w) => 1.006 * t + w * (2501 + 1.86 * t);
  const tDe = (hs, w) => (hs - 2501 * w) / (1.006 + 1.86 * w);
  const parHR = (t, hr) => ({ t, w: wDe(pvs(t) * hr / 100) });
  /** au-dessus de la saturation, l'eau en trop se condense : même enthalpie, air à 100 % */
  const sature = p => {
    if (p.w <= wSat(p.t)) return p;
    const hs = h(p.t, p.w), t = dicho(x => h(x, wSat(x)) - hs, p.t - 1, p.t + 40); return { t, w: wSat(t) };
  };
  const hr = (t, w) => 100 * P * w / (.621945 + w) / pvs(t);
  /** les 7 grandeurs d'un point */
  const lire = ({ t, w }) => {
    const pv = P * w / (.621945 + w);
    return {
      Ts: t, rs: w * 1000, HR: Math.min(100, hr(t, w)), Hs: h(t, w), Vs: 287.042 * (t + 273.15) * (1 + 1.607858 * w) / P,
      Tr: dicho(x => pvs(x) - pv, -60, t + .01),
      Th: dicho(x => h(x, wSat(x)) - (wSat(x) - w) * 4.186 * x - h(t, w), -40, t + .01),
    };
  };
  return { pvs, wSat, hr, h, tDe, parHR, sature, lire, dicho };
})();

// ============ CENTRALE ============
const Moteur = (() => {

// ---------- plaques signalétiques : tout ce qui se change facilement est ici
const PLAQUE = {
  debit: 1.19,                       // kg d'air sec par seconde, ventilateurs à 100 %, filtres propres (environ 3 600 m³/h)
  froid: 24, bipasse: .15,           // kW de la batterie froide ; part de l'air qui la traverse sans toucher les ailettes
  vapeur: 20, hVapeur: 2676,         // kg/h de l'humidificateur ; enthalpie de la vapeur à 100 °C
  eau: 60, efficacite: .45,          // eau chaude à 60 °C, efficacité de la batterie chaude
  caisson: [700, 700],               // section intérieure de la centrale (mm)
  reseau: 450, g4: [50, 250], f7: [100, 400],   // pertes de charge au débit nominal (Pa) : [propre, colmaté]
  alarmeG4: 120, alarmeF7: 200,      // pressostats d'encrassement (Pa)
  antigel: 5,                        // °C à l'entrée de la batterie chaude
  piece: {
    volume: 300,                     // m³ : 100 m² sur 3 m de haut
    murs: .35,                       // kW perdus (ou gagnés) par degré d'écart avec dehors : murs, toit, vitres
    infiltration: .03,               // kg/s d'air extérieur qui entre par les fuites (0,3 volume par heure)
    inertie: 1800,                   // kJ par degré : l'air, les meubles et la surface des murs
    eleve: { chaleur: .07, eau: .05 },   // par élève : kW de chaleur, kg/h de vapeur d'eau
  },
};

const cotes = (...v) => v;
const REGLAGES = [
  { id: 'froid', groupe: 'Traitement de l’air', nom: 'Batterie froide', min: 0, max: 100, pas: 1, u: '%' },
  { id: 'vapeur', groupe: 'Traitement de l’air', nom: 'Humidificateur', min: 0, max: 100, pas: 1, u: '%' },
  { id: 'chaud', groupe: 'Traitement de l’air', nom: 'Batterie chaude', min: 0, max: 100, pas: 1, u: '%' },
  { id: 'tint', groupe: 'Pièce', nom: 'Température', min: 5, max: 45, pas: .5, u: '°C', secret: true },
  { id: 'hrint', groupe: 'Pièce', nom: 'Humidité relative', min: 10, max: 95, pas: 1, u: '%', secret: true },
  { id: 'eleves', groupe: 'Pièce', nom: 'Élèves présents', min: 0, max: 35, pas: 1, u: '', horsLien: true },
  { id: 'apports', groupe: 'Pièce', nom: 'Soleil et machines', min: 0, max: 10, pas: .5, u: 'kW', horsLien: true },
  { id: 'text', groupe: 'Air extérieur', nom: 'Température', min: -10, max: 40, pas: .5, u: '°C', secret: true },
  { id: 'hrext', groupe: 'Air extérieur', nom: 'Humidité relative', min: 10, max: 100, pas: 1, u: '%', secret: true },
  { id: 'vent', groupe: 'Circulation de l’air', nom: 'Vitesse des ventilateurs', min: 0, max: 100, pas: 1, u: '%' },
  { id: 'neuf', groupe: 'Circulation de l’air', nom: 'Part d’air neuf', min: 0, max: 100, pas: 1, u: '%' },
  { id: 'g4', groupe: 'Encrassement des filtres', nom: 'Préfiltre G4', min: 0, max: 100, pas: 5, u: '%' },
  { id: 'f7', groupe: 'Encrassement des filtres', nom: 'Filtre fin F7', min: 0, max: 100, pas: 5, u: '%' },
  { id: 'asL', groupe: 'Conduits', nom: 'Soufflage, largeur', liste: cotes(300, 400, 500, 600, 700, 800), u: 'mm' },
  { id: 'asH', groupe: 'Conduits', nom: 'Soufflage, hauteur', liste: cotes(200, 250, 300, 400, 500, 600), u: 'mm' },
  { id: 'arL', groupe: 'Conduits', nom: 'Reprise, largeur', liste: cotes(300, 400, 500, 600, 700, 800), u: 'mm' },
  { id: 'arH', groupe: 'Conduits', nom: 'Reprise, hauteur', liste: cotes(200, 250, 300, 400, 500, 600), u: 'mm' },
  { id: 'anD', groupe: 'Conduits', nom: 'Air neuf, Ø', liste: cotes(315, 355, 400, 450, 500, 560), u: 'mm' },
  { id: 'rjD', groupe: 'Conduits', nom: 'Air rejeté, Ø', liste: cotes(315, 355, 400, 450, 500, 560), u: 'mm' },
];

const BASE = { vent: 100, g4: 10, f7: 10, asL: 500, asH: 400, arL: 600, arH: 400, anD: 400, rjD: 400, eleves: 20, apports: 0 };
const SITUATIONS = {
  hiver: { nom: 'Hiver', texte: 'Chauffer et humidifier', r: { ...BASE, text: 0, hrext: 80, tint: 20, hrint: 47, froid: 0, vapeur: 30, chaud: 62, neuf: 40 } },
  ete: { nom: 'Été', texte: 'Refroidir et déshumidifier', r: { ...BASE, text: 32, hrext: 45, tint: 24.5, hrint: 52, froid: 80, vapeur: 0, chaud: 10, neuf: 40, apports: 4 } },
  mi: { nom: 'Mi-saison', texte: 'Beaucoup d’air neuf', r: { ...BASE, text: 14, hrext: 65, tint: 20, hrint: 51, froid: 0, vapeur: 10, chaud: 25, neuf: 70 } },
};

/** les 9 endroits où on perce pour passer la sonde, dans le sens de l'air */
const POINTS = [
  { id: 'an', n: 1, nom: 'Air neuf', dims: r => ({ D: r.anD }) },
  { id: 'ar', n: 2, nom: 'Air repris', dims: r => ({ L: r.arL, H: r.arH }) },
  { id: 'me', n: 3, nom: 'Air mélangé', dims: () => ({ L: PLAQUE.caisson[0], H: PLAQUE.caisson[1] }) },
  { id: 'bf', n: 4, nom: 'Après la batterie froide', dims: () => ({ L: PLAQUE.caisson[0], H: PLAQUE.caisson[1] }) },
  { id: 'hu', n: 5, nom: 'Après l’humidificateur', dims: () => ({ L: PLAQUE.caisson[0], H: PLAQUE.caisson[1] }) },
  { id: 'bc', n: 6, nom: 'Après la batterie chaude', dims: () => ({ L: PLAQUE.caisson[0], H: PLAQUE.caisson[1] }) },
  { id: 'as', n: 7, nom: 'Air soufflé', dims: r => ({ L: r.asL, H: r.asH }) },
  { id: 'amb', n: 8, nom: 'Ambiance de la pièce', dims: () => null },
  { id: 'rj', n: 9, nom: 'Air rejeté', dims: r => ({ D: r.rjD }) },
];
const point = id => POINTS.find(p => p.id === id);
const DEMANDES = ['an', 'ar', 'as', 'rj'];          // conduits à rendre dans l'exercice noté
const section = d => d ? (d.D ? Math.PI * (d.D / 1000) ** 2 / 4 : d.L * d.H / 1e6) : 0;
const coteTexte = d => d ? (d.D ? `Ø ${d.D} mm` : `${d.L} × ${d.H} mm`) : '';

// ---------- éléments
function batterieFroide(e, qm, demande) {
  const hE = Air.h(e.t, e.w), tr = Air.lire(e).Tr, B = PLAQUE.bipasse;
  const sortie = ts => { const ws = Air.wSat(ts); return Air.sature({ t: ts + B * (e.t - ts), w: ts < tr ? ws + B * (e.w - ws) : e.w }); };
  const pour = kW => {
    const ts = -Air.dicho(x => hE - (s => Air.h(s.t, s.w))(sortie(-x)) - kW / qm, -e.t, 40);
    return { ts, t0: ts - 5 * kW / PLAQUE.froid, s: sortie(ts) };
  };
  let kW = demande * PLAQUE.froid, r = pour(kW); const limite = kW > 0 && r.t0 < 0;
  if (limite) { kW = Air.dicho(k => -pour(k).t0, 0, kW); r = pour(kW); }        // sécurité antigivre : le compresseur ralentit
  if (kW < .01) return { s: e, kW: 0, limite, t0: null };
  return { s: r.s, kW: qm * (hE - Air.h(r.s.t, r.s.w)), limite, t0: r.t0 };
}
function humidificateur(e, qm, kgh) {
  const sortie = dw => { const w = e.w + dw; return { w, t: Air.tDe(Air.h(e.t, e.w) + dw * PLAQUE.hVapeur, w) }; };
  let dw = kgh / 3600 / qm, s = sortie(dw); const perdue = s.w > Air.wSat(s.t) + 1e-9;
  if (perdue) { dw = Air.dicho(x => { const p = sortie(x); return p.w - Air.wSat(p.t); }, 0, dw); s = sortie(dw); }
  return { s, absorbe: dw * qm * 3600, perdue: perdue ? kgh - dw * qm * 3600 : 0 };
}

/** l'air qui traverse la centrale, du mélange au soufflage */
function traiter(r) {
  const k = (bornes, x) => bornes[0] + (bornes[1] - bornes[0]) * x / 100;
  const rG4 = k(PLAQUE.g4, r.g4), rF7 = k(PLAQUE.f7, r.f7), propre = PLAQUE.reseau + PLAQUE.g4[0] + PLAQUE.f7[0];
  const d = r.vent / 100 * Math.sqrt(propre / (PLAQUE.reseau + rG4 + rF7));      // débit réduit
  const qm = PLAQUE.debit * d, x = r.neuf / 100, marche = r.vent > 0;
  const an = Air.parHR(r.text, r.hrext), amb = Air.parHR(r.tint, r.hrint);
  const w = x * an.w + (1 - x) * amb.w, hM = x * Air.h(an.t, an.w) + (1 - x) * Air.h(amb.t, amb.w);
  const me = Air.sature({ w, t: Air.tDe(hM, w) });
  const F = marche ? batterieFroide(me, qm, r.froid / 100) : { s: me, kW: 0 };
  const V = marche ? humidificateur(F.s, qm, r.vapeur / 100 * PLAQUE.vapeur) : { s: F.s, absorbe: 0, perdue: 0 };
  const dT = marche ? r.chaud / 100 * PLAQUE.efficacite * Math.max(0, PLAQUE.eau - V.s.t) : 0;
  const bc = { t: V.s.t + dT, w: V.s.w };
  return { an, amb, me, F, V, bc, qm, d, x, marche, rG4, rF7 };
}
/** état complet de la centrale pour un jeu de réglages */
function calcul(r) {
  const { an, amb, me, F, V, bc, qm, d, x, marche, rG4, rF7 } = traiter(r);
  const etats = { an, ar: amb, me, bf: F.s, hu: V.s, bc, as: bc, amb, rj: amb };
  const debits = { an: x * qm, rj: x * qm, amb: 0 };
  const pts = {};
  for (const p of POINTS) {
    const a = Air.lire(etats[p.id]), m = debits[p.id] ?? qm, dims = p.dims(r), S = section(dims), qv = m * a.Vs;
    pts[p.id] = { ...a, dims, S, qm: m, qv: qv * 3600, V: p.id === 'amb' ? (marche ? .15 : .03) : qv / S };
  }
  const dp = { g4: rG4 * d * d, f7: rF7 * d * d };
  const alarmes = [];
  if (!marche) alarmes.push('Ventilateurs à l’arrêt : les batteries et l’humidificateur sont coupés.');
  if (marche && V.s.t < PLAQUE.antigel) alarmes.push('Thermostat antigel : l’air arrive trop froid sur la batterie chaude, l’eau peut geler. Réduis l’air neuf.');
  if (F.limite) alarmes.push('Batterie froide : sécurité antigivre, le compresseur réduit sa puissance.');
  if (V.perdue > .05) alarmes.push('Humidificateur : l’air est saturé, le reste de la vapeur se condense dans le bac.');
  if (dp.g4 > PLAQUE.alarmeG4) alarmes.push('Préfiltre G4 encrassé : à remplacer.');
  if (dp.f7 > PLAQUE.alarmeF7) alarmes.push('Filtre F7 encrassé : à remplacer.');
  return {
    pts, qm, marche, dp, alarmes, t0: F.t0 ?? null,
    bilan: {
      froid: F.kW, condensats: qm * (me.w - F.s.w) * 3600, vapeur: V.absorbe, perdue: V.perdue,
      chaud: qm * (pts.bc.Hs - pts.hu.Hs), local: qm * (pts.as.Hs - pts.amb.Hs),
    },
    piece: bilanPiece(r, { an, amb, bc, qm }),
  };
}

// ============ LA PIÈCE ÉVOLUE ============
const CP = 1.006, RHO = 1.2;
/** chaleur (kW) et vapeur d'eau (kg/h) reçues par la pièce ; négatif = perdu */
function bilanPiece(r, { an, amb, bc, qm }) {
  const L = PLAQUE.piece, dT = an.t - amb.t;
  const b = {
    air: qm * CP * (bc.t - amb.t), murs: L.murs * dT, fuites: L.infiltration * CP * dT, eleves: r.eleves * L.eleve.chaleur, apports: r.apports,
    eauAir: qm * (bc.w - amb.w) * 3600, eauFuites: L.infiltration * (an.w - amb.w) * 3600, eauEleves: r.eleves * L.eleve.eau,
  };
  return { ...b, total: b.air + b.murs + b.fuites + b.eleves + b.apports, eau: b.eauAir + b.eauFuites + b.eauEleves };
}
/** avance la pièce de dtT secondes (température) et dtW secondes (eau) : renvoie { tint, hrint } */
function pas(r, dtT, dtW) {
  const a = traiter(r), b = bilanPiece(r, a), L = PLAQUE.piece;
  const t = a.amb.t + b.total * dtT / L.inertie, w = Math.max(1e-4, a.amb.w + b.eau / 3600 * dtW / (L.volume * RHO));
  return { tint: t, hrint: Math.min(100, Air.hr(t, w)) };      // au-dessus de 100 %, l'eau se dépose sur les vitres
}
/** fait évoluer la pièce pendant s secondes ; change r.tint et r.hrint */
function evoluer(r, s) { for (; s > 0; s -= 30) Object.assign(r, pas(r, Math.min(30, s), Math.min(30, s))); return r; }
/** température et humidité où la pièce se stabilise si on ne touche plus à rien */
function equilibre(r) {
  const q = { ...r };
  for (let i = 0; i < 400; i++) { const n = pas(q, 900, 200), fini = Math.abs(n.tint - q.tint) < .002 && Math.abs(n.hrint - q.hrint) < .01; Object.assign(q, n); if (fini) break; }
  return { tint: q.tint, hrint: q.hrint };
}

// ============ ANÉMOMÈTRE ============
/** points de mesure dans la section, en coordonnées 0 à 1 : 9 cases égales, ou 8 points sur deux diamètres (2 couronnes égales) */
function grille(dims) {
  if (!dims) return [[.5, .5]];
  if (dims.D) return [.067, .25, .75, .933].map(y => [.5, y]).concat([.067, .25, .75, .933].map(x => [x, .5]));
  return [1 / 6, .5, 5 / 6].flatMap(y => [1 / 6, .5, 5 / 6].map(x => [x, y]));
}
/** l'air frotte sur les parois : plus lent au bord, plus rapide au centre */
const forme = (dims, x, y) => {
  if (!dims) return 1;
  const bord = dims.D ? [1 - 2 * Math.hypot(x - .5, y - .5)] : [1 - Math.abs(2 * x - 1), 1 - Math.abs(2 * y - 1)];
  return bord.reduce((f, b) => f * Math.max(0, b) ** (1 / 7), 1);
};
const vitesse = (pt, x, y) => { const g = grille(pt.dims); return pt.V * forme(pt.dims, x, y) * g.length / g.reduce((s, [a, b]) => s + forme(pt.dims, a, b), 0); };
const moyenne = t => t.reduce((a, b) => a + b, 0) / t.length;

// ============ RÉPONSES DE L'ÉLÈVE ============
const nombre = s => { const t = String(s ?? '').trim().replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'); return /^\d+(\.\d+)?$|^\.\d+$/.test(t) ? +t : null; };
const pres = (a, b, tol) => Math.abs(a - b) <= Math.max(tol * Math.abs(b), 1e-9);
function verifierS(rep, dims) {
  const S = section(dims), v = nombre(rep); if (v === null) return { ok: false, aide: 'Écris la section en m².' };
  if (pres(v, S, .03)) return { ok: true };
  if (pres(v, S * 1e6, .03)) return { ok: false, aide: 'Ça, ce sont des mm². Convertis les mm en m avant de multiplier.' };
  if (pres(v, S * 1e4, .03)) return { ok: false, aide: 'Ça, ce sont des cm². Divise par 10 000.' };
  if (dims.D && pres(v, S * 4, .03)) return { ok: false, aide: 'Avec le diamètre, il faut diviser par 4.' };
  return { ok: false, aide: dims.D ? 'Conduit rond : S = π × D² ÷ 4, avec D en m.' : 'Conduit rectangulaire : S = largeur × hauteur, en m.' };
}
/** le débit est jugé sur la vitesse moyenne relevée par l'élève */
function verifierQ(rep, dims, vMoy) {
  const v = nombre(rep); if (v === null) return { ok: false, aide: 'Écris le débit en m³/h.' };
  if (vMoy == null) return { ok: false, aide: 'Mesure d’abord la vitesse sur tous les points.' };
  const q = vMoy * section(dims) * 3600;
  if (Math.abs(v - q) <= Math.max(.04 * q, 5)) return { ok: true };
  if (pres(v, q / 3600, .05)) return { ok: false, aide: 'Ça, ce sont des m³/s. Multiplie par 3 600.' };
  if (pres(v, q / 60, .05)) return { ok: false, aide: 'Il y a 3 600 secondes dans une heure, pas 60.' };
  return { ok: false, aide: 'qv = V moyenne × S × 3 600.' };
}
const complet = (rel, dims) => !!rel && grille(dims).every((_, i) => rel.v[i] != null);
/** note sur 20 : 5 points par conduit (vitesse 1, Ts et HR 1, section 1,5, débit 1,5) */
function noter(r, releves, reponses) {
  const c = calcul(r);
  const lignes = DEMANDES.map(id => {
    const p = c.pts[id], rel = releves[id], rep = reponses[id] || {}, plein = complet(rel, p.dims), vMoy = plein ? moyenne(Object.values(rel.v)) : null;
    const d = { vitesse: plein ? 1 : 0, air: rel ? 1 : 0, S: verifierS(rep.S, p.dims).ok ? 1.5 : 0, qv: verifierQ(rep.qv, p.dims, vMoy).ok ? 1.5 : 0 };
    return { id, d, total: d.vitesse + d.air + d.S + d.qv };
  });
  return { lignes, note: lignes.reduce((s, l) => s + l.total, 0) };
}

// ============ RÉGLAGES : tirage au hasard et lien pour les élèves ============
const borner = (d, v) => d.liste ? d.liste.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a) : Math.min(d.max, Math.max(d.min, Math.round(v / d.pas) * d.pas)) + 0;   // + 0 : pas de « -0 »
function hasard(alea = Math.random) {
  for (let i = 0; i < 60; i++) { const r = tirer(alea), e = equilibre(r); if (e.tint >= 17 && e.tint <= 28 && e.hrint >= 25 && e.hrint <= 75) return Object.assign(r, arrondi(e)); }
  const r = { ...SITUATIONS.mi.r }; return Object.assign(r, arrondi(equilibre(r)));
}
const arrondi = e => ({ tint: Math.round(e.tint * 2) / 2, hrint: Math.round(e.hrint) });
function tirer(alea) {
  const s = Object.values(SITUATIONS), r = { ...s[Math.floor(alea() * s.length)].r };
  const autour = { text: 5, hrext: 12, tint: 2, hrint: 6, vent: 18, neuf: 15, froid: 15, vapeur: 15, chaud: 12 };
  for (const d of REGLAGES) {
    if (d.liste) r[d.id] = d.liste[1 + Math.floor(alea() * (d.liste.length - 2))];
    else if (autour[d.id] && !(r[d.id] === 0 && d.groupe === 'Traitement de l’air')) r[d.id] = borner(d, r[d.id] + (alea() * 2 - 1) * autour[d.id] - (d.id === 'vent' ? 18 : 0));
  }
  return r;
}
const ORDRE = ['froid', 'vapeur', 'chaud', 'tint', 'hrint', 'text', 'hrext', 'vent', 'neuf', 'g4', 'f7', 'asL', 'asH', 'arL', 'arH', 'anD', 'rjD'];
const DU_LIEN = REGLAGES.filter(d => !d.horsLien).sort((a, b) => ORDRE.indexOf(a.id) - ORDRE.indexOf(b.id));   // l'ordre ne doit plus changer : des liens existent déjà
const coder = r => btoa(DU_LIEN.map(d => Math.round(r[d.id] * 2)).join('.')).replace(/=+$/, '');
/** lit le code d'un lien ; null s'il est abîmé */
function decoder(code) {
  try {
    const v = atob(code).split('.').map(Number); if (v.length !== DU_LIEN.length || !v.every(Number.isFinite)) return null;
    return { ...BASE, ...Object.fromEntries(DU_LIEN.map((d, i) => [d.id, borner(d, v[i] / 2)])) };
  } catch { return null; }
}

return { PLAQUE, REGLAGES, SITUATIONS, POINTS, DEMANDES, BASE, point, section, coteTexte, calcul, evoluer, equilibre, arrondi, grille, vitesse, moyenne, nombre, verifierS, verifierQ, complet, noter, hasard, coder, decoder };
})();
if (typeof module !== 'undefined') module.exports = { Air, Moteur };
