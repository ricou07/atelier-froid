// Tests de la centrale de traitement d'air. Usage : node --test sources/simulateur-cta/moteur.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { Air, Moteur: M } = require('../../simulateur-cta/moteur.js');
const entre = (x, a, b, nom) => assert.ok(x >= a && x <= b, `${nom} = ${x}, attendu entre ${a} et ${b}`);
const R = (s, plus) => ({ ...M.SITUATIONS[s].r, ...plus });

test('exemple du cours : 21 °C et 50 %', () => {
  const a = Air.lire(Air.parHR(21, 50));
  entre(a.rs, 7.7, 7.95, 'rs'); entre(a.Hs, 40.5, 41.5, 'Hs'); entre(a.Vs, .853, .857, 'Vs'); entre(a.Tr, 9.8, 10.6, 'Tr'); entre(a.Th, 14.2, 14.8, 'Th');
});
test('le débit d’air sec se conserve, neuf + recyclé = soufflé, et V × S redonne qv', () => {
  for (const s of ['hiver', 'ete', 'mi']) {
    const r = R(s), c = M.calcul(r), p = c.pts;
    assert.ok(Math.abs(p.an.qm / p.as.qm - r.neuf / 100) < 1e-9);
    for (const id of ['me', 'bf', 'hu', 'bc', 'as', 'ar']) assert.ok(Math.abs(p[id].qm - c.qm) < 1e-9);
    for (const id of ['an', 'ar', 'me', 'as', 'rj']) assert.ok(Math.abs(p[id].V * p[id].S * 3600 - p[id].qv) < 1e-6);
    entre(p.as.V, 3, 7, 'V soufflage'); entre(p.as.qv, 3000, 4000, 'qv soufflage');
  }
});
test('mélange : bilan d’enthalpie et d’eau, point entre les deux airs', () => {
  const p = M.calcul(R('hiver')).pts, x = .4;
  assert.ok(Math.abs(p.me.Hs - (x * p.an.Hs + (1 - x) * p.ar.Hs)) < .01); assert.ok(Math.abs(p.me.rs - (x * p.an.rs + (1 - x) * p.ar.rs)) < .001);
  entre(p.me.Ts, 11.5, 12.5, 'Ts mélange');
});
test('batterie froide : refroidit, condense sous la rosée, reste sèche au-dessus', () => {
  const c = M.calcul(R('ete')), p = c.pts;
  entre(p.bf.Ts, 9, 18, 'sortie'); assert.ok(p.bf.rs < p.me.rs - .5); assert.ok(c.bilan.condensats > 1); entre(p.bf.HR, 80, 100, 'HR');
  entre(c.bilan.froid, 19.1, 19.3, '80 % de 24 kW');
  const sec = M.calcul(R('ete', { froid: 10, hrext: 20, hrint: 25 })); assert.ok(Math.abs(sec.pts.bf.rs - sec.pts.me.rs) < 1e-9); assert.equal(Math.round(sec.bilan.condensats), 0);
});
test('batterie froide : antigivre quand l’air est déjà froid', () => {
  const c = M.calcul(R('hiver', { froid: 100 })); assert.ok(c.alarmes.some(a => a.includes('antigivre'))); assert.ok(c.bilan.froid < 23); entre(c.t0, -.05, .05, 'T0');
});
test('vapeur : Ts presque constante, rs monte ; en excès elle se condense à 100 %', () => {
  const c = M.calcul(R('hiver')), p = c.pts; entre(p.hu.Ts - p.bf.Ts, 0, 1, 'hausse'); entre(c.bilan.vapeur, 5.99, 6.01, '30 % de 20 kg/h');
  const s = M.calcul(R('hiver', { hrext: 100, hrint: 80, vapeur: 100 })); entre(s.pts.hu.HR, 99.9, 100, 'HR'); assert.ok(s.bilan.perdue > 1);
});
test('batterie chaude : rs constante, HR baisse', () => {
  const p = M.calcul(R('hiver')).pts; assert.ok(Math.abs(p.bc.rs - p.hu.rs) < 1e-9); assert.ok(p.bc.HR < p.hu.HR); entre(p.bc.Ts, 22, 32, 'soufflage hiver');
});
test('filtres encrassés : pression différentielle en hausse, débit en baisse, alarme', () => {
  const a = M.calcul(R('mi', { g4: 0, f7: 0 })), b = M.calcul(R('mi', { g4: 100, f7: 100 }));
  entre(a.dp.g4, 49.9, 50.1, 'G4 propre'); entre(a.dp.f7, 99.9, 100.1, 'F7 propre'); entre(b.qm / a.qm, .7, .8, 'débit'); assert.equal(b.alarmes.length, 2);
});
test('arrêt des ventilateurs : plus de débit ni de traitement', () => {
  const c = M.calcul(R('hiver', { vent: 0, froid: 100 })); assert.equal(c.pts.as.V, 0); assert.equal(c.bilan.chaud, 0); assert.ok(Object.values(c.pts).every(p => Number.isFinite(p.Ts + p.HR + p.V)));
});
test('aucune valeur folle sur 4 000 réglages quelconques', () => {
  for (let i = 0; i < 4000; i++) {
    const r = Object.fromEntries(M.REGLAGES.map(d => [d.id, d.liste ? d.liste[i % d.liste.length] : d.min + Math.random() * (d.max - d.min)])), c = M.calcul(r);
    for (const [id, p] of Object.entries(c.pts)) { assert.ok([p.Ts, p.HR, p.rs, p.Hs, p.Th, p.Tr, p.V].every(Number.isFinite), id); entre(p.Ts, -11, 62, id + ' Ts'); entre(p.HR, 0, 100, id + ' HR'); assert.ok(p.Tr <= p.Th + .05 && p.Th <= p.Ts + .05, `${id} ordre Tr Th Ts ${p.Tr} ${p.Th} ${p.Ts}`); }
    for (const k of ['froid', 'condensats', 'vapeur', 'perdue', 'chaud']) assert.ok(c.bilan[k] > -1e-6, k + ' ' + c.bilan[k]);
  }
});
test('anémomètre : la moyenne de la grille redonne la vitesse moyenne, le centre est plus rapide', () => {
  const c = M.calcul(R('mi'));
  for (const id of ['an', 'as', 'me']) { const p = c.pts[id], v = M.grille(p.dims).map(([x, y]) => M.vitesse(p, x, y)); assert.ok(Math.abs(M.moyenne(v) - p.V) < 1e-9); entre(M.vitesse(p, .5, .5) / p.V, 1.1, 1.35, 'centre'); assert.equal(M.vitesse(p, .5, 0), 0); }
});
test('réponses : section, débit et erreurs d’unité', () => {
  const rect = { L: 500, H: 400 }, rond = { D: 400 };
  assert.ok(M.verifierS('0,2', rect).ok); assert.ok(M.verifierS('0,126', rond).ok);
  assert.match(M.verifierS('200000', rect).aide, /mm²/); assert.match(M.verifierS('0,503', rond).aide, /diviser par 4/); assert.equal(M.verifierS('', rect).ok, false);
  assert.ok(M.verifierQ('3 600', rect, 5).ok); assert.match(M.verifierQ('1', rect, 5).aide, /m³\/s/); assert.equal(M.verifierQ('3600', rect, null).ok, false);
});
test('note : 20 si tout est juste, 0 si rien n’est fait', () => {
  const r = R('ete'), c = M.calcul(r), rel = {}, rep = {};
  for (const id of M.DEMANDES) { const p = c.pts[id]; rel[id] = { v: Object.fromEntries(M.grille(p.dims).map(([x, y], i) => [i, M.vitesse(p, x, y)])), t: p.Ts, hr: p.HR }; rep[id] = { S: p.S.toFixed(3), qv: p.qv.toFixed(0) }; }
  assert.equal(M.noter(r, rel, rep).note, 20); assert.equal(M.noter(r, {}, {}).note, 0);
});
test('pièce : à l’équilibre, chaleur et eau se compensent, et les situations de départ y sont déjà', () => {
  for (const s of ['hiver', 'ete', 'mi']) {
    const r = R(s), q = M.equilibre(r), b = M.calcul({ ...r, ...q }).piece; entre(b.total, -.02, .02, s + ' kW'); entre(b.eau, -.05, .05, s + ' kg/h');
    entre(r.tint - q.tint, -.6, .6, s + ' départ T ' + q.tint); entre(r.hrint - q.hrint, -2, 2, s + ' départ HR ' + q.hrint);
  }
});
test('pièce : elle suit l’air soufflé, puis se stabilise à l’équilibre prévu', () => {
  const r = R('hiver', { chaud: 100 }), q = M.equilibre(r); assert.ok(q.tint > 25);
  let avant = r.tint; for (let i = 0; i < 20; i++) { M.evoluer(r, 120); assert.ok(r.tint > avant - 1e-6); avant = r.tint; }
  M.evoluer(r, 6 * 3600); entre(r.tint, q.tint - .05, q.tint + .05, 'T finale'); entre(r.hrint, q.hrint - .3, q.hrint + .3, 'HR finale');
  const f = R('ete', { froid: 100, chaud: 0 }); M.evoluer(f, 900); assert.ok(f.tint < 24.5); const g = R('hiver', { vent: 0, eleves: 0 }); M.evoluer(g, 3600); assert.ok(g.tint < 15, 'sans chauffage la pièce se refroidit');
  const a = M.evoluer(R('hiver', { chaud: 100 }), 600), b = R('hiver', { chaud: 100 }); for (let i = 0; i < 1200; i++) M.evoluer(b, .5); entre(a.tint - b.tint, -.05, .05, 'même résultat à petits pas');
});
test('ancien lien du 2 janvier : toujours lisible', () => {
  const r = M.decoder('MC4xMDAuMTQwLjQwLjgwLjAuMTYwLjIwMC44MC4yMC4yMC4xMDAwLjgwMC4xMjAwLjgwMC44MDAuODAw');
  assert.deepEqual([r.froid, r.vapeur, r.chaud, r.tint, r.hrint, r.text, r.hrext, r.vent, r.neuf, r.asL, r.rjD], [0, 50, 70, 20, 40, 0, 80, 100, 40, 500, 400]);
});
test('lien pour les élèves : aller-retour exact, code abîmé refusé', () => {
  for (let i = 0; i < 50; i++) { const r = M.hasard(); const { eleves, apports, ...lien } = r, { eleves: e2, apports: a2, ...lu } = M.decoder(M.coder(r)); assert.deepEqual(lu, lien); assert.ok(r.vent > 50 && r.neuf > 10); }
  assert.equal(M.decoder('n’importe quoi'), null); assert.equal(M.decoder('MS4y'), null);
});
