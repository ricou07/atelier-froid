// Tests du simulateur Rotalock. Usage : node --test sources/simulateur-rotalock/moteur.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../simulateur-rotalock/moteur.js');

const codes = e => e.erreurs.map(x => x.code).sort();
const fais = (e, ...actions) => { for (const a of actions) { const r = M.agir(e, a); assert.ok(r.ok, `${JSON.stringify(a)} : ${r.raison}`); } };
const attends = (e, s) => { for (let t = 0; t < s; t += 0.05) M.avancer(e, 0.05); };
const jusqua = (e, f, max = 60) => { let t = 0; while (!f() && t < max) { M.avancer(e, 0.05); t += 0.05; } assert.ok(f(), 'jamais atteint'); return t; };
const seule = (e, code, points) => { assert.deepEqual(codes(e), [code]); assert.equal(M.note(e), 20 - points); };

const epi = [{ type: 'epi', quoi: 'gants' }, { type: 'epi', quoi: 'lunettes' }];
const tour = (piece, delta) => ({ type: 'tourner', piece, delta });
const quart = piece => ({ type: 'quart', piece });
const bouchon = ou => ({ type: 'bouchon', ou });
const poser = (flex, ou = flex) => ({ type: 'poser', flex, ou });
const detecter = ou => ({ type: 'detecter', ou });
const forcer = on => ({ type: 'forcer', on });
const jaune = { type: 'jaune' }, pompe = { type: 'pompe' };
const fermeV = c => tour('vol' + c, 1), ouvreV = c => tour('vol' + c, -1);
const arriere = c => tour('tige' + c, -5), avant = c => tour('tige' + c, 5), decolle = c => tour('tige' + c, 0.75);
const TOUS = ['priseBP', 'priseHP', 'tigeBP', 'tigeHP'];
const nouveau = (ex, graine = 0) => M.nouvelEtat(ex, 'evaluation', () => graine);

// ---------- pose
function preparer(e) {
  fais(e, ...epi);
  for (const c of ['BP', 'HP']) if (e.ouv['vol' + c]) fais(e, fermeV(c));
  for (const v of ['vBP', 'vHP', 'vJ']) if (e.ouv[v]) fais(e, quart(v));
  fais(e, bouchon('tigeBP'), bouchon('tigeHP'), arriere('BP'), arriere('HP'), bouchon('priseBP'), bouchon('priseHP'));
}
const brancher = e => fais(e, poser('BP'), tour('raccBP', 3), poser('HP'), tour('raccHP', 3));
function videManifold(e) { fais(e, jaune, quart('vJ'), ouvreV('BP'), ouvreV('HP'), pompe); attends(e, 12); }
const isoler = e => fais(e, fermeV('BP'), fermeV('HP'), quart('vJ'), pompe, jaune);
function pose(e) {
  preparer(e); brancher(e); videManifold(e);
  fais(e, quart('vBP'), quart('vHP')); attends(e, 8);
  isoler(e); fais(e, decolle('BP'), decolle('HP')); attends(e, 6);
}
// ---------- dépose
function pumpDown(e) {
  fais(e, quart('vHP'), ouvreV('BP'), ouvreV('HP')); attends(e, 2);
  fais(e, avant('HP')); jusqua(e, () => !M.marche(e)); attends(e, 6);
}
function forcerJusquauBout(e) {
  let fois = 0;
  while (M.bar(e, 'circBP') > 0.2 && fois < 9) { fais(e, forcer(true)); jusqua(e, () => M.bar(e, 'circBP') <= 0.1); fais(e, forcer(false)); attends(e, 6); fois++; }
  return fois;
}
function isolerDepose(e) { fais(e, quart('vBP'), arriere('BP'), arriere('HP')); attends(e, 6); }
function finDepose(e) { for (const b of TOUS) if (!e.bouchons[b]) fais(e, bouchon(b)); fais(e, ...TOUS.map(detecter)); }
const debrancher = e => fais(e, tour('raccBP', -3), tour('raccHP', -3));
function depose(e) { pumpDown(e); forcerJusquauBout(e); isolerDepose(e); debrancher(e); finDepose(e); }

// ---------- parcours justes
for (const g of [0, 0.99]) test(`pose parfaite : 20/20, BP et HP lues (${g})`, () => {
  const e = nouveau('pose', g); pose(e);
  assert.ok(Math.abs(M.bar(e, 'bp') - 2.4) < 0.1 && Math.abs(M.bar(e, 'hp') - 15.2) < 0.1, `${M.bar(e, 'bp')} ${M.bar(e, 'hp')}`);
  M.terminer(e); assert.deepEqual(codes(e), []); assert.equal(M.note(e), 20);
});
test('dépose parfaite : 20/20, l’installation a redémarré', () => {
  const e = nouveau('depose'); fais(e, ...epi); depose(e); attends(e, 10);
  assert.ok(M.marche(e)); assert.ok(Math.abs(M.bar(e, 'circBP') - 2.4) < 0.1);
  M.terminer(e); assert.deepEqual(codes(e), []); assert.equal(M.note(e), 20);
});
test('les deux à la suite : 20/20', () => {
  const e = nouveau('tout'); pose(e); fais(e, { type: 'suite' }); assert.equal(e.phase, 'depose');
  depose(e); M.terminer(e); assert.deepEqual(codes(e), []);
});
for (const ex of ['pose', 'depose', 'tout']) for (const graine of [0, 0.4, 0.99])
  test(`suivre les consignes mène à 20 (${ex}, ${graine})`, () => {
    const e = M.nouvelEtat(ex, 'guide', () => graine); let fini = false;
    for (let i = 0; i < 600 && !fini; i++) {
      const c = M.consigne(e); assert.ok(c.etape >= 0 && c.etape <= c.total);
      if (c.fini) fini = true; else if (c.action) fais(e, c.action); else attends(e, 0.2);
    }
    assert.ok(fini, 'consignes sans fin : ' + M.consigne(e).texte);
    M.terminer(e); assert.deepEqual(codes(e), []); assert.equal(M.note(e), 20);
  });
test('après n’importe quels gestes, les consignes ramènent toujours à une fin', () => {
  let s = 7; const h = () => (s = s * 16807 % 2147483647) / 2147483647, parmi = l => l[Math.floor(h() * l.length)];
  const gestes = [...['vBP', 'vHP', 'vJ'].map(quart), jaune, pompe, forcer(true), forcer(false), ...TOUS.map(bouchon), poser('BP', 'HP'), poser('HP', 'BP'), poser('BP'), poser('HP')];
  for (let n = 0; n < 500; n++) {
    const e = M.nouvelEtat(parmi(['pose', 'depose', 'tout']), 'guide', h);
    for (let i = 0; i < 25; i++) { M.agir(e, h() < 0.5 ? parmi(gestes) : tour(parmi(Object.keys(M.TOURS)), h() * 10 - 5)); attends(e, h() * 2); }
    let c; for (let i = 0; i < 900; i++) { c = M.consigne(e); if (c.fini) break; if (c.action) fais(e, c.action); else attends(e, 0.2); }
    assert.ok(c.fini, `essai ${n} bloqué sur : ${c.texte}`);
    for (const v of Object.values(e.v)) assert.ok(v.air >= 0 && v.flu >= 0 && M.abs(v) < 17);
  }
});

// ---------- pressions
test('vide du manifold en 10 secondes environ, vannes des flexibles fermées', () => {
  const e = nouveau('pose'); preparer(e); brancher(e); videManifold(e);
  assert.ok(M.bar(e, 'bp') < -0.95 && M.bar(e, 'hp') < -0.95); assert.ok(M.bar(e, 'basBP') > -0.05);
});
test('pump down : le pressostat coupe à 0,3 bar, puis la BP remonte vers 0,6 bar', () => {
  const e = nouveau('depose'); fais(e, ...epi, quart('vHP'), ouvreV('BP'), ouvreV('HP')); attends(e, 2);
  assert.ok(Math.abs(M.bar(e, 'hp') - M.bar(e, 'bp')) < 0.1, 'la HP s’est vidée dans la BP');
  fais(e, avant('HP')); const t = jusqua(e, () => !M.marche(e)); assert.ok(t > 6 && t < 14, `${t} s`);
  assert.ok(M.bar(e, 'circBP') <= 0.31); attends(e, 8); assert.ok(M.bar(e, 'circBP') > 0.45 && M.bar(e, 'circBP') < 0.75, `${M.bar(e, 'circBP')}`);
});
test('il faut forcer le contacteur deux ou trois fois', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); const n = forcerJusquauBout(e); assert.ok(n >= 2 && n <= 3, `${n} fois`);
});
test('tige HP vissée à moitié : pas de pump down', () => {
  const e = nouveau('depose'); fais(e, ...epi, tour('tigeHP', 3.6)); attends(e, 60); assert.ok(M.marche(e) && M.bar(e, 'circBP') > 1);
});

// ---------- une erreur = un test
test('gants et lunettes oubliés', () => { const e = nouveau('depose'); depose(e); M.terminer(e); seule(e, 'epi', 6); });
test('bouchon de prise retiré, tige décollée : jet', () => {
  const e = nouveau('pose'); fais(e, ...epi, bouchon('priseBP')); attends(e, 0.2);
  assert.ok(e.jet > 0); assert.equal(M.note(e), 14); assert.deepEqual(M.retenues(e).map(x => x.code), ['jet']);
});
test('tige non vérifiée', () => { const e = nouveau('pose'); fais(e, ...epi, bouchon('priseHP')); attends(e, 1); seule(e, 'verif', 2); });
test('flexibles inversés', () => {
  const e = nouveau('pose'); preparer(e); fais(e, poser('BP', 'HP'), tour('raccBP', 3)); seule(e, 'inversion', 3);
  fais(e, tour('raccBP', -3)); assert.equal(e.sur.BP, null);
});
test('pas de tirage au vide', () => {
  const e = nouveau('pose'); preparer(e); brancher(e); fais(e, quart('vBP'), quart('vHP'), decolle('BP'), decolle('HP')); attends(e, 3); M.terminer(e);
  assert.equal(M.note(e), 14); assert.ok(codes(e).includes('sansVide'));
});
test('air piégé non aspiré', () => {
  const e = nouveau('pose'); preparer(e); brancher(e); videManifold(e); isoler(e);
  fais(e, decolle('BP'), decolle('HP'), quart('vBP'), quart('vHP')); attends(e, 3); M.terminer(e); seule(e, 'airPiege', 3);
});
test('tige décollée, pompe encore ouverte sur le manifold', () => {
  const e = nouveau('pose'); preparer(e); brancher(e); videManifold(e); fais(e, quart('vBP'), quart('vHP')); attends(e, 8); fais(e, decolle('BP'));
  seule(e, 'fluidePompe', 6);
});
test('pompe arrêtée vanne jaune ouverte : l’air revient', () => {
  const e = nouveau('pose'); preparer(e); brancher(e); videManifold(e); fais(e, pompe); attends(e, 8);
  seule(e, 'pompeVanneOuverte', 3); assert.ok(M.bar(e, 'bp') > -0.1);
});
test('tige trop vissée à la pose, puis laissée en siège avant', () => {
  const e = nouveau('pose'); pose(e); fais(e, tour('tigeHP', 1.75), tour('tigeBP', 1.75)); assert.deepEqual(codes(e), []);   // mi-course : permis
  fais(e, tour('tigeHP', 1.7)); assert.deepEqual(codes(e), ['tigeTrop']);
  fais(e, avant('HP')); M.terminer(e); assert.equal(M.note(e), 14);
});
test('volants ouverts sans fermer la vanne du flexible HP', () => {
  const e = nouveau('depose'); fais(e, ...epi, ouvreV('BP'), ouvreV('HP')); attends(e, 8);
  seule(e, 'bypass', 3); assert.ok(M.bar(e, 'circBP') > 2.6);
});
test('Rotalock BP vissée à la place de la HP', () => { const e = nouveau('depose'); fais(e, ...epi, avant('BP')); seule(e, 'mauvaiseVanne', 3); });
test('BP isolée sans forcer le contacteur', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); isolerDepose(e); debrancher(e); finDepose(e); M.terminer(e);
  assert.ok(codes(e).includes('bpPasVide')); assert.ok(M.note(e) < 20);
});
test('contacteur forcé une seule fois : la BP remonte encore', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); fais(e, forcer(true)); jusqua(e, () => M.bar(e, 'circBP') <= 0.1); fais(e, forcer(false));
  isolerDepose(e); debrancher(e); finDepose(e); M.terminer(e); seule(e, 'bpPasVide', 3);
});
test('contacteur forcé trop longtemps', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); fais(e, forcer(true)); attends(e, 15); fais(e, forcer(false)); seule(e, 'forceTrop', 3);
});
test('flexible BP débranché sans pump down', () => {
  const e = nouveau('depose'); fais(e, ...epi, quart('vHP'), quart('vBP'), arriere('BP'), arriere('HP')); debrancher(e); finDepose(e); M.terminer(e);
  assert.equal(M.note(e), 14); assert.ok(codes(e).includes('sansPumpDown'));
});
test('Rotalock HP rouverte avant d’isoler la BP', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); forcerJusquauBout(e); fais(e, arriere('HP')); attends(e, 10);
  fais(e, quart('vBP'), arriere('BP')); debrancher(e); finDepose(e); M.terminer(e); assert.equal(M.note(e), 14);
});
test('flexible dévissé, tige encore décollée : jet', () => { const e = nouveau('depose'); fais(e, ...epi, tour('raccHP', -3)); seule(e, 'jet', 6); });
test('BP vide mais prise non isolée au débranchement', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); forcerJusquauBout(e); fais(e, quart('vBP'), tour('raccBP', -3)); seule(e, 'tigeOuverte', 3);
});
test('petite fuite HP inévitable : pas une faute', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); forcerJusquauBout(e); isolerDepose(e); fais(e, tour('raccHP', -3));
  assert.ok(e.jet > 0 && e.petit); assert.deepEqual(codes(e), []);
});
test('HP non vidée : il reste du fluide dans le manifold', () => {
  const e = nouveau('depose'); fais(e, ...epi, quart('vHP'), avant('HP')); jusqua(e, () => !M.marche(e)); attends(e, 6); forcerJusquauBout(e);
  isolerDepose(e); debrancher(e); finDepose(e); M.terminer(e); seule(e, 'manifoldPlein', 3);
});
test('Rotalock HP laissée en siège avant', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); forcerJusquauBout(e); fais(e, quart('vBP'), arriere('BP'), tour('raccBP', -3)); M.terminer(e);
  assert.ok(codes(e).includes('ligneFermee'));
});
test('bouchon oublié', () => { const e = nouveau('depose'); fais(e, ...epi); depose(e); fais(e, bouchon('tigeHP')); M.terminer(e); assert.ok(codes(e).includes('bouchon')); });
test('recherche de fuite oubliée', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); forcerJusquauBout(e); isolerDepose(e); debrancher(e); fais(e, ...TOUS.map(bouchon)); M.terminer(e); seule(e, 'fuite', 2);
});
test('pompe laissée branchée à la fin de la pose', () => {
  const e = nouveau('pose'); preparer(e); brancher(e); videManifold(e); fais(e, quart('vBP'), quart('vHP')); attends(e, 8);
  fais(e, fermeV('BP'), fermeV('HP'), quart('vJ'), pompe, decolle('BP'), decolle('HP')); attends(e, 3); M.terminer(e); seule(e, 'rangement', 3);
});
test('« J’ai terminé » sans rien faire ne donne pas une bonne note', () => {
  for (const ex of ['pose', 'depose', 'tout']) { const e = nouveau(ex); M.terminer(e); assert.ok(M.note(e) <= 8, `${ex} ${M.note(e)}`); }
});
test('s’arrêter après la pose dans « les deux » reste inachevé', () => { const e = nouveau('tout'); pose(e); M.terminer(e); assert.ok(codes(e).includes('inacheve')); });
test('une erreur n’est comptée qu’une fois, la note ne descend pas sous 0', () => {
  const e = nouveau('pose'); for (let i = 0; i < 3; i++) M.signaler(e, 'jet'); assert.equal(M.note(e), 14);
  for (const c of Object.keys(M.ERREURS)) M.signaler(e, c); assert.equal(M.note(e), 0);
});
test('gestes impossibles refusés avec une explication', () => {
  const e = nouveau('pose'), d = nouveau('depose');
  for (const [x, a] of [[e, poser('BP')], [e, tour('tigeBP', 1)], [e, detecter('priseBP')], [e, { type: 'suite' }], [e, tour('raccBP', 1)], [d, forcer(true)], [d, bouchon('priseBP')], [d, pompe], [d, detecter('tigeBP')]]) {
    const r = M.agir(x, a); assert.equal(r.ok, false); assert.ok(r.raison.length > 10);
  }
});
test('l’état se copie, pour le bouton Annuler', () => { const e = nouveau('depose'), copie = structuredClone(e); fais(e, avant('HP')); assert.equal(copie.tige.HP, 0.8); });
