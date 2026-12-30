// Tests du simulateur de dépannage. Usage : node --test sources/simulateur-depannage/moteur.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../simulateur-depannage/moteur.js');   // charge aussi Elec, Froid et Pannes

const codes = e => e.erreurs.map(x => x.code);
const g = (e, ou, quoi) => M.agir(e, { type: 'geste', ou, quoi });
const fais = (e, ou, quoi) => { const r = g(e, ou, quoi); assert.ok(r.ok, `${ou} ${quoi} : ${r.raison}`); return r; };
const attends = (e, s) => { for (let t = 0; t < s; t += .5) M.avancer(e, .5); };
const jusqua = (e, f, max = 900) => { let t = 0; while (!f() && t < max) { M.avancer(e, .5); t += .5; } assert.ok(f(), 'jamais atteint'); return t; };
const V = (e, a, b) => Elec.tension(M.reseau(e), a, b);
const entre = (x, a, b, nom) => assert.ok(x >= a && x <= b, `${nom} = ${x}, attendu entre ${a} et ${b}`);
const equiper = e => { M.agir(e, { type: 'epi', quoi: 'froid' }); M.agir(e, { type: 'epi', quoi: 'elec' }); };
const consigner = e => { if (e.Q1) fais(e, 'Q1', 'basculer'); fais(e, 'Q1', 'cadenas'); fais(e, 'Q1', 'vat'); };
const mesure = (e, outil, ...bornes) => M.agir(e, { type: 'mesure', outil, bornes });
const neuf = (p, mode = 'evaluation') => { const e = M.nouvelEtat(p, mode); equiper(e); return e; };
const rearme = e => { for (const p of ['F1', 'B1']) if (e[p]) { jusqua(e, () => p === 'F1' ? e.chaleur < .7 : M.bar(e, 'HP') < 11); fais(e, p, 'rearmer'); } };

// ---------- fonctionnement normal
test('régime normal : pressions, surchauffe, sous-refroidissement, puissances', () => {
  const e = neuf('aucune'); assert.ok(M.marche(e).compresseur);
  entre(M.bar(e, 'BP'), 1, 1.6, 'BP'); entre(M.bar(e, 'HP'), 8.5, 11, 'HP'); entre(M.surchauffe(e), 4, 8, 'surchauffe'); entre(M.sousRefroidissement(e), 3, 6, 'sous-refroidissement');
  assert.equal(e.f.q.bulles, false);
  const p = Elec.puissance(e.r, 'X4:b>M2:L', 'M2:L', 'M2:N'); entre(p.I, 3, 5, 'I'); entre(p.U, 228, 230.1, 'U'); entre(p.P, 500, 900, 'P');
  assert.ok(Math.abs(p.P ** 2 + p.Q ** 2 - p.S ** 2) < 1); assert.ok(Math.abs(p.P / p.S - p.cos) < 1e-6);
  assert.ok(Elec.puissance(e.r, 'X4:b>M2:L', 'M2:N', 'M2:L').P < 0, 'pointes inversées : P négative');
  const total = Elec.courant(e.r, 'F1:6>X4:h'); assert.ok(total < Elec.courant(e.r, 'X4:b>M2:L') + Elec.courant(e.r, 'B2:2>X14:b') + .01);
});
test('pump down : thermostat → EV1 → BP → arrêt, puis redémarrage', () => {
  const e = neuf('aucune');
  jusqua(e, () => !e.B3); assert.equal(M.marche(e).ev, false); assert.ok(M.marche(e).compresseur, 'le compresseur vide l’évaporateur');
  entre(jusqua(e, () => !M.marche(e).compresseur, 120), 2, 60, 'durée du pump down'); entre(M.bar(e, 'BP'), .3, .55, 'BP à l’arrêt');
  let n = 0; for (let t = 0; t < 120; t += .5) { M.avancer(e, .5); if (M.marche(e).compresseur) n++; } assert.equal(n, 0, 'pas de court-cycle');
  jusqua(e, () => M.marche(e).compresseur, 3000); assert.ok(e.f.tch >= 4.9);
  assert.equal(e.B1 || e.F1, false);
});
test('S1 sur arrêt : même arrêt par la BP ; S2 garde la ventilation', () => {
  const e = neuf('aucune'); fais(e, 'S1', 'basculer'); assert.ok(M.marche(e).compresseur); jusqua(e, () => !M.marche(e).compresseur, 120);
  assert.equal(M.marche(e).ve, false); fais(e, 'S2', 'basculer'); assert.ok(M.marche(e).ve && M.marche(e).H1);
});
test('tensions attendues dans l’armoire', () => {
  const e = neuf('aucune');
  for (const [a, b, v] of [['X1:h', 'X2:h', 230], ['X4:h', 'X3:h', 230], ['X5:h', 'X11:h', 230], ['KM1:A1', 'KM1:A2', 230], ['KM1:3', 'KM1:4', 0], ['X7:h', 'X11:h', 0], ['X11:h', 'PE:h', 0], ['X1:h', 'X1:h', 0]])
    assert.ok(Math.abs(V(e, a, b) - v) < 2, `${a} ${b} = ${V(e, a, b)}`);
  fais(e, 'Q1', 'basculer'); assert.ok(V(e, 'Q1:4', 'Q1:2') < 1); assert.ok(V(e, 'Q1:3', 'Q1:1') > 228, 'l’amont de Q1 reste sous tension');
  fais(e, 'Q2', 'basculer'); fais(e, 'Q1', 'basculer'); assert.equal(M.marche(e).compresseur, false); assert.ok(M.marche(e).KM1, 'la commande est séparée');
});
test('longue durée à grande vitesse : rien ne diverge', () => {
  for (const P of [Pannes.SANS, ...Pannes.CAUSES]) { const e = neuf(P.id); for (let i = 0; i < 900; i++) M.avancer(e, 2);
    for (const v of [e.f.tch, e.f.bp, e.f.hp, ...Object.values(e.f.temps)]) assert.ok(Number.isFinite(v), P.id); entre(e.f.tch, -25, 26, P.id + ' chambre'); entre(M.bar(e, 'HP'), 4, 18, P.id + ' HP'); }
});

// ---------- signatures
const enMarche = (p, s = 120) => { const e = neuf(p); rearme(e); jusqua(e, () => M.marche(e).compresseur); attends(e, s); return e; };
test('signatures frigorifiques', () => {
  const m = p => { const e = enMarche(p); return { e, bp: M.bar(e, 'BP'), hp: M.bar(e, 'HP'), sh: M.surchauffe(e), sr: M.sousRefroidissement(e), q: e.f.q, T: e.f.temps }; };
  let x = m('fuite'); assert.ok(x.bp < .95 && x.sh > 14 && x.sr < 2 && x.q.bulles);
  x = m('condenseur'); assert.ok(x.hp > 11.5 && x.sr < 7 && x.e.f.q.tk - 25 > 21, `${x.hp}`);
  x = m('filtre'); assert.ok(x.T.T6 - x.T.T7 > 8 && x.sh > 9 && x.q.bulles);
  x = m('bulbe'); assert.ok(x.sh < 1);
  x = m('clapets'); assert.ok(x.bp > 1.9 && x.hp < 8); fais(x.e, 'S1', 'basculer'); attends(x.e, 200); assert.ok(M.bar(x.e, 'BP') > .6, 'pas de pump down possible');
  x = m('incond'); assert.ok(x.hp > 11.5 && x.sr > 9); fais(x.e, 'Q1', 'basculer'); attends(x.e, 600); assert.ok(M.bar(x.e, 'HP') > 8, 'HP trop haute à l’arrêt');
  x = m('surcharge'); assert.ok(x.hp > 11.5 && x.sr > 8); fais(x.e, 'Q1', 'basculer'); attends(x.e, 600); entre(M.bar(x.e, 'HP'), 5, 6.3, 'HP à l’arrêt');
});
test('court-cycles sur la BP : détendeur fermé et évaporateur givré', () => {
  for (const p of ['detendeur', 'givre']) { const e = neuf(p); let n = 0, av = false; for (let t = 0; t < 400; t += .5) { M.avancer(e, .5); const c = M.marche(e).compresseur; if (c && !av) n++; av = c; } assert.ok(n >= 3, p + ' ' + n); }
  const e = neuf('detendeur'); jusqua(e, () => M.marche(e).compresseur); attends(e, 8); assert.equal(e.f.q.bulles, false);
});
test('signatures électriques', () => {
  let e = neuf('bobineEV'); assert.ok(V(e, 'EV1:1', 'EV1:2') > 228); assert.equal(Elec.courant(e.r, 'X10:b>EV1:1'), 0); assert.equal(M.marche(e).compresseur, false);
  e = neuf('bobineKM1'); assert.ok(V(e, 'KM1:A1', 'KM1:A2') > 228 && !e.KM1); consigner(e); assert.equal(Elec.ohm(M.reseau(e), 'KM1:A1', 'KM1:A2'), Infinity);
  e = neuf('filX8'); assert.ok(V(e, 'X8:h', 'X11:h') > 228); assert.ok(V(e, 'KM1:A1', 'KM1:A2') < 1);
  e = neuf('filX10'); assert.ok(V(e, 'B3:4', 'X11:b') > 228); assert.ok(V(e, 'X10:b', 'X11:b') < 1);
  e = neuf('B3'); assert.ok(V(e, 'X9:b', 'X11:b') > 228 && V(e, 'X10:b', 'X11:b') < 1);
  e = neuf('B5'); assert.ok(M.bar(e, 'BP') > 1.8 && V(e, 'X6:b', 'X11:b') > 228 && V(e, 'X8:b', 'X11:b') < 1);
  for (const p of ['M3', 'B2']) { e = neuf(p); assert.ok(M.marche(e).H2); rearme(e); jusqua(e, () => M.bar(e, 'HP') > 10); assert.equal(M.marche(e).vc, false); assert.equal(V(e, 'X14:b', 'X3:b') > 228, p === 'M3'); jusqua(e, () => e.B1); }
  e = neuf('M1'); assert.equal(M.marche(e).ve, false);
  e = neuf('auxKM1'); jusqua(e, () => e.KM1); assert.ok(V(e, 'KM1:13', 'X11:h') > 228 && V(e, 'KM1:14', 'X11:h') < 1); fais(e, 'S2', 'basculer'); assert.ok(M.marche(e).ve);
  e = neuf('M2coupe'); assert.ok(e.KM1 && V(e, 'M2:L', 'M2:N') > 228); assert.equal(Elec.courant(e.r, 'X4:b>M2:L'), 0);
  e = neuf('M2bloque'); rearme(e); jusqua(e, () => e.KM1); assert.ok(Elec.courant(M.reseau(e), 'X4:b>M2:L') > 15); entre(jusqua(e, () => e.F1), 4, 20, 'déclenchement F1');
  e = neuf('poleKM1'); rearme(e); jusqua(e, () => M.marche(e).compresseur); attends(e, 20); entre(V(e, 'KM1:3', 'KM1:4'), 30, 75, 'chute sur le pôle'); jusqua(e, () => e.F1);
  e = neuf('reglageF1'); rearme(e); jusqua(e, () => M.marche(e).compresseur); attends(e, 20); assert.ok(Elec.courant(e.r, 'F1:6>X4:h') < 5.2); jusqua(e, () => e.F1);
});
test('ohmmètre : bobines, moteurs, contacts', () => {
  const e = neuf('aucune'); assert.equal(Elec.ohm(M.reseau(e), 'KM1:A1', 'KM1:A2'), null); consigner(e); const r = M.reseau(e);
  entre(Elec.ohm(r, 'KM1:A1', 'KM1:A2'), 500, 700, 'bobine'); entre(Elec.ohm(r, 'M2:L', 'M2:N'), 2.5, 3.1, 'compresseur'); assert.equal(Elec.ohm(r, 'KM1:3', 'KM1:4'), Infinity);
  assert.equal(Elec.ohm(r, 'X1:h', 'X2:h'), null, 'amont de Q1 sous tension'); fais(e, 'KM1', 'forcer'); assert.ok(Elec.ohm(M.reseau(e), 'KM1:3', 'KM1:4') < 1);
});

// ---------- méthode, sécurité et note
for (const P of Pannes.CAUSES) test(`panne réparable et 20/20 : ${P.id}`, () => {
  const e = neuf(P.id); assert.ok(mesure(e, 'V', 'X1:h', 'X2:h').ok);
  if (Object.entries({ geste: 1 }).some(([k]) => M.COMPOSANTS[P.repare[0]].gestes[P.repare[1]][1] !== k)) consigner(e);
  fais(e, ...P.repare); assert.ok(e.repare); if (e.cadenas) fais(e, 'Q1', 'cadenas'); if (!e.Q1) fais(e, 'Q1', 'basculer'); rearme(e);
  jusqua(e, () => e.controle >= M.CONTROLE, 4000); assert.ok(!e.F1 && !e.B1); M.terminer(e); assert.deepEqual(codes(e), []); assert.equal(M.note(e), 20);
});
test('intervenir sans consigner est refusé et coûte cher', () => { const e = neuf('M3'); mesure(e, 'V', 'X4:h', 'X3:h'); assert.equal(g(e, 'M3', 'remplacer').ok, false); assert.deepEqual(codes(e), ['sousTension']); assert.ok(!e.repare); });
test('cadenas sans VAT', () => { const e = neuf('M3'); mesure(e, 'T'); fais(e, 'Q1', 'basculer'); fais(e, 'Q1', 'cadenas'); fais(e, 'M3', 'remplacer'); assert.deepEqual(codes(e), ['sansVat']); });
test('pièces changées pour rien', () => { const e = neuf('M3'); mesure(e, 'V', 'X4:h', 'X3:h'); consigner(e); for (const c of ['B1', 'B2', 'B3', 'B5', 'M1']) fais(e, c, 'remplacer'); assert.equal(codes(e).filter(c => c === 'inutile').length, 3); M.terminer(e); assert.ok(codes(e).includes('nonRepare')); assert.equal(M.note(e), 0); });
test('appoint et recharge ne réparent pas une fuite', () => { for (const q of ['appoint', 'recharge']) { const e = neuf('fuite'); mesure(e, 'P'); consigner(e); fais(e, 'fluide', q); assert.deepEqual(codes(e), ['appoint']); assert.equal(e.repare, false); } });
test('ohmmètre sous tension', () => { const e = neuf('bobineKM1'); assert.equal(mesure(e, 'ohm', 'KM1:A1', 'KM1:A2').ok, false); assert.deepEqual(codes(e), ['ohmTension']); });
test('protections oubliées, électricité et froid', () => { const e = M.nouvelEtat('fuite', 'evaluation'); mesure(e, 'V', 'X1:h', 'X2:h'); mesure(e, 'V', 'X4:h', 'X3:h'); M.agir(e, { type: 'mano', cote: 'BP' }); assert.deepEqual(codes(e), ['epiElec', 'epiFroid']); });
test('réarmement sans mesure', () => { const e = neuf('M3'); fais(e, 'B1', 'rearmer'); assert.deepEqual(codes(e), ['rearme']); });
test('partir sans contrôler, ou en laissant Q1 ouvert', () => { const e = neuf('M3'); mesure(e, 'V', 'X4:h', 'X3:h'); consigner(e); fais(e, 'M3', 'remplacer'); M.terminer(e); assert.deepEqual(codes(e), ['nonControle']); });
test('électrovanne bloquée : l’arrêt par pump down suffit comme contrôle', () => { const e = neuf('evOuverte'); mesure(e, 'V', 'EV1:1', 'EV1:2'); consigner(e); fais(e, 'EV1', 'corps'); fais(e, 'Q1', 'cadenas'); fais(e, 'Q1', 'basculer'); assert.ok(jusqua(e, () => e.controle >= M.CONTROLE, 400) < 200); assert.equal(M.marche(e).compresseur, false); });
test('relais embroché : aucun fil entre KM1 et F1, la phase traverse deux pôles', () => {
  assert.ok(!Elec.FILS.some(f => [f.a, f.b].every(b => /^(KM1|F1):[1-6]$/.test(b)) && f.id !== 'F1:4>KM1:5'));
  const e = neuf('aucune'), i = b => Elec.courant(e.r, b); entre(i('F1:4>KM1:5'), i('F1:6>X4:h') - .01, i('F1:6>X4:h') + .01, 'même courant');
  consigner(e); assert.ok(Elec.ohm(M.reseau(e), 'KM1:2', 'F1:2') < .2);
});
test('Q2 ne se manœuvre pas en charge', () => { const e = neuf('aucune'); assert.ok(e.KM1); assert.equal(g(e, 'Q2', 'basculer').ok, false); fais(e, 'Q1', 'basculer'); fais(e, 'Q2', 'basculer'); assert.equal(e.Q2, 0); });
test('cadenas : Q1 ne se referme pas', () => { const e = neuf('aucune'); assert.equal(g(e, 'Q1', 'cadenas').ok, false); consigner(e); assert.equal(g(e, 'Q1', 'basculer').ok, false); });
test('chaque borne citée par un fil existe dans une fiche', () => { for (const f of Elec.FILS) for (const b of [f.a, f.b]) assert.ok(M.COMPOSANTS[b.split(':')[0]], b); });
