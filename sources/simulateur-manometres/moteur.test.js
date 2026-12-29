// Tests du simulateur. Usage : node --test sources/simulateur-manometres/moteur.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../simulateur-manometres/moteur.js');

const TOUT_OUVERT = () => 0;      // tirage au sort : toutes les vannes au départ ouvertes
const codes = e => e.erreurs.map(x => x.code).sort();
const fais = (e, ...actions) => { for (const a of actions) { const r = M.agir(e, a); assert.ok(r.ok, `${JSON.stringify(a)} : ${r.raison}`); } };
const attends = (e, s) => { for (let t = 0; t < s; t += 0.05) M.avancer(e, 0.05); };

const epi = [{ type: 'epi', quoi: 'gants' }, { type: 'epi', quoi: 'lunettes' }];
const tour = (piece, delta) => ({ type: 'tourner', piece, delta });
const quart = piece => ({ type: 'quart', piece });
const bouchon = ou => ({ type: 'bouchon', ou });
const jaune = { type: 'jaune' }, pompe = { type: 'pompe' };
const ferme = { volBP: tour('volBP', 1), volHP: tour('volHP', 1), robinet: tour('robinet', -1), liq: tour('liq', 4), gaz: tour('gaz', 4) };
const ouvre = { volBP: tour('volBP', -1), volHP: tour('volHP', -1), robinet: tour('robinet', 1), liq: tour('liq', -4), gaz: tour('gaz', -4) };
const visse = tour('connecteur', 3), devisse = tour('connecteur', -3);

function toutFermer(e) {
  for (const v of ['volBP', 'volHP', 'robinet']) if (e.ouv[v]) fais(e, ferme[v]);
  for (const v of ['vBP', 'vHP', 'vJ']) if (e.ouv[v]) fais(e, quart(v));
}
function poseJusquauVide(e) {
  fais(e, ...epi); toutFermer(e);
  fais(e, bouchon('prise'), visse, jaune, quart('vJ'), ouvre.volBP, ouvre.volHP, pompe);
  attends(e, 10);
}
function isoler(e) { fais(e, ferme.volBP, ferme.volHP, quart('vJ'), pompe, jaune); }
function pose(e) {
  poseJusquauVide(e);
  fais(e, quart('vBP')); attends(e, 6);
  fais(e, quart('vBP')); isoler(e);
  fais(e, ouvre.robinet, quart('vBP')); attends(e, 3);
}
function pumpDown(e) {
  fais(e, bouchon('liq'), ferme.liq);
  for (let t = 0; t < 60 && M.bar(e, 'bp') > 0.1; t += 0.05) M.avancer(e, 0.05);
}
function finDepose(e) {
  for (const b of ['prise', 'liq', 'gaz']) if (!e.bouchons[b]) fais(e, bouchon(b));
  fais(e, { type: 'detecter', ou: 'prise' }, { type: 'detecter', ou: 'liq' });
}
function depose(e) {
  pumpDown(e);
  fais(e, ferme.robinet, ouvre.liq); attends(e, 3);
  fais(e, devisse); finDepose(e);
}
const nouveau = ex => M.nouvelEtat(ex, 'evaluation', TOUT_OUVERT);

// ---------- parcours justes
test('pose parfaite : 20/20 et pression lue', () => {
  const e = nouveau('pose'); pose(e);
  assert.ok(Math.abs(M.bar(e, 'bp') - 13.7) < 0.3, `lu ${M.bar(e, 'bp')}`);
  M.terminer(e); assert.deepEqual(codes(e), []); assert.equal(M.note(e), 20);
});
test('dépose parfaite : 20/20', () => {
  const e = nouveau('depose'); fais(e, ...epi); depose(e);
  M.terminer(e); assert.deepEqual(codes(e), []); assert.equal(M.note(e), 20);
});
test('les deux à la suite : 20/20', () => {
  const e = nouveau('tout'); pose(e);
  fais(e, { type: 'clim' }); assert.equal(e.phase, 'depose'); attends(e, 15);
  assert.ok(Math.abs(M.bar(e, 'bp') - 8.5) < 0.3, `lu ${M.bar(e, 'bp')}`);
  depose(e); M.terminer(e); assert.deepEqual(codes(e), []); assert.equal(M.note(e), 20);
});
for (const ex of ['pose', 'depose', 'tout']) for (const graine of [0, 0.4, 0.99])
  test(`suivre les consignes mène à 20 (${ex}, ${graine})`, () => {
    const e = M.nouvelEtat(ex, 'guide', () => graine);
    let fini = false;
    for (let i = 0; i < 400 && !fini; i++) {
      const c = M.consigne(e);
      assert.ok(c.etape >= 1 && c.etape <= c.total);
      if (c.fini) fini = true; else if (c.action) fais(e, c.action); else attends(e, 0.5);
    }
    assert.ok(fini, 'consignes sans fin : ' + M.consigne(e).texte);
    M.terminer(e); assert.deepEqual(codes(e), []); assert.equal(M.note(e), 20);
  });

// ---------- pressions
test('le vide est atteint en 10 secondes environ', () => {
  const e = nouveau('pose'); poseJusquauVide(e);
  assert.ok(M.bar(e, 'bp') < -0.95 && M.bar(e, 'hp') < -0.95);
});
test('pump down : 0 bar en 20 secondes environ, puis la BP passe sous 0', () => {
  const e = nouveau('depose'); fais(e, ...epi, bouchon('liq'), ferme.liq);
  let t = 0; while (M.bar(e, 'bp') > 0) { M.avancer(e, 0.05); t += 0.05; }
  assert.ok(t > 17 && t < 24, `${t} s`);
  attends(e, 30); assert.ok(M.bar(e, 'bp') < -0.3);
});
test('le manomètre BP ne bouge plus une fois le robinet du connecteur fermé', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); fais(e, ferme.robinet, ouvre.liq); attends(e, 20);
  assert.ok(Math.abs(M.bar(e, 'bp')) < 0.2);
});
test('vanne HP restée ouverte : le vide ne se fait pas', () => {
  const e = nouveau('pose'); poseJusquauVide(e); fais(e, quart('vHP')); attends(e, 10);
  assert.ok(M.bar(e, 'hp') > -0.7);
});
test('vanne liquide à moitié fermée : on n’arrive pas à 0 bar', () => {
  const e = nouveau('depose'); fais(e, ...epi, bouchon('liq'), tour('liq', 2)); attends(e, 60);
  assert.ok(M.bar(e, 'bp') > 1);
});
test('les tours ne dépassent pas la butée', () => {
  const e = nouveau('depose'); fais(e, bouchon('liq'), tour('liq', 50)); assert.equal(e.ouv.liq, 0);
  fais(e, tour('liq', -50)); assert.equal(e.ouv.liq, 1);
});

// ---------- une ligne du tableau des erreurs = un test
const seule = (e, code, points) => {
  assert.deepEqual(codes(e), [code]); assert.equal(M.note(e), 20 - points);
};
test('gants et lunettes oubliés', () => {
  const e = nouveau('depose'); depose(e); M.terminer(e); seule(e, 'epi', 6);
});
test('connecteur vissé robinet ouvert, puis tout est rattrapé', () => {
  const e = nouveau('pose'); fais(e, ...epi); toutFermer(e);
  fais(e, ouvre.robinet, bouchon('prise'), visse); attends(e, 1);
  fais(e, ferme.robinet, jaune, quart('vJ'), ouvre.volBP, ouvre.volHP, pompe); attends(e, 10);
  fais(e, quart('vBP')); attends(e, 12); fais(e, quart('vBP')); isoler(e);
  fais(e, ouvre.robinet, quart('vBP')); attends(e, 2); M.terminer(e);
  seule(e, 'connecteurOuvert', 3);
});
test('flexible ouvert sous pression : jet', () => {
  const e = nouveau('pose'); pose(e); fais(e, ouvre.volBP); attends(e, 1); fais(e, quart('vJ')); attends(e, 1);
  assert.ok(codes(e).includes('jet')); assert.ok(e.jet > 0);
});
test('connecteur dévissé robinet ouvert sous pression : jet', () => {
  const e = nouveau('depose'); fais(e, ...epi, devisse); finDepose(e); M.terminer(e); seule(e, 'jet', 6);
});
test('pas de tirage au vide', () => {
  const e = nouveau('pose'); fais(e, ...epi); toutFermer(e);
  fais(e, bouchon('prise'), visse, ouvre.robinet, quart('vBP')); attends(e, 2); M.terminer(e);
  assert.equal(M.note(e), 14); assert.ok(codes(e).includes('sansVide'));
});
test('air piégé non aspiré', () => {
  const e = nouveau('pose'); poseJusquauVide(e); isoler(e);
  fais(e, ouvre.robinet, quart('vBP')); attends(e, 2); M.terminer(e); seule(e, 'airPiege', 3);
});
test('circuit ouvert vers la pompe en marche', () => {
  const e = nouveau('pose'); poseJusquauVide(e); fais(e, quart('vBP')); attends(e, 6); fais(e, ouvre.robinet); attends(e, 0.5);
  assert.deepEqual(codes(e), ['fluidePompe']);
});
test('pompe arrêtée vanne jaune ouverte : l’air revient', () => {
  const e = nouveau('pose'); poseJusquauVide(e); fais(e, pompe); attends(e, 8);
  assert.deepEqual(codes(e), ['pompeVanneOuverte']); assert.ok(M.bar(e, 'bp') > -0.1);
});
test('flexible jaune débranché vanne ouverte : l’air revient', () => {
  const e = nouveau('pose'); poseJusquauVide(e); fais(e, jaune); attends(e, 8);
  assert.deepEqual(codes(e), ['pompeVanneOuverte']);
});
test('robinet fermé avant 0 bar', () => {
  const e = nouveau('depose'); fais(e, ...epi, bouchon('liq'), ferme.liq); attends(e, 8);
  fais(e, ferme.robinet, ouvre.liq, devisse); finDepose(e); M.terminer(e); seule(e, 'robinetTropTot', 3);
});
test('débranchement sans pump down', () => {
  const e = nouveau('depose'); fais(e, ...epi, ferme.robinet, devisse, bouchon('prise'), { type: 'detecter', ou: 'prise' }, { type: 'detecter', ou: 'liq' });
  M.terminer(e); seule(e, 'sansPumpDown', 6);
});
test('débranchement sous pression : le flexible se vide, l’aiguille tombe à 0', () => {
  const e = nouveau('depose'); fais(e, ...epi, ferme.robinet, devisse); attends(e, 1);
  assert.ok(Math.abs(M.bar(e, 'bp')) < 0.1); assert.deepEqual(codes(e), ['sansPumpDown']);
});
test('robinet fermé trop tard', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); attends(e, 15);
  fais(e, ferme.robinet, ouvre.liq, devisse); finDepose(e); M.terminer(e); seule(e, 'robinetTropTard', 3);
});
test('vanne liquide non rouverte', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); fais(e, ferme.robinet, devisse); finDepose(e);
  M.terminer(e); seule(e, 'liqFermee', 6);
});
test('vanne gaz fermée à la place : la pression ne descend pas', () => {
  const e = nouveau('depose'); fais(e, ...epi, bouchon('gaz'), ferme.gaz); attends(e, 20);
  assert.deepEqual(codes(e), ['mauvaiseVanne']); assert.ok(M.bar(e, 'bp') > 8);
});
test('bouchon oublié', () => {
  const e = nouveau('depose'); fais(e, ...epi); depose(e); fais(e, bouchon('liq')); M.terminer(e); seule(e, 'bouchon', 2);
});
test('recherche de fuite oubliée', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); fais(e, ferme.robinet, ouvre.liq, devisse, bouchon('prise'), bouchon('liq'));
  M.terminer(e); seule(e, 'fuite', 2);
});

// ---------- points à surveiller
test('« J’ai terminé » sans rien faire ne donne pas une bonne note', () => {
  for (const ex of ['pose', 'depose', 'tout']) { const e = nouveau(ex); M.terminer(e); assert.ok(M.note(e) <= 8, `${ex} ${M.note(e)}`); }
});
test('s’arrêter après la pose dans « les deux » reste inachevé', () => {
  const e = nouveau('tout'); pose(e); M.terminer(e); assert.ok(codes(e).includes('inacheve'));
});
test('pompe laissée branchée à la fin de la pose', () => {
  const e = nouveau('pose'); poseJusquauVide(e); fais(e, quart('vBP')); attends(e, 6); fais(e, quart('vBP'));
  fais(e, ferme.volBP, ferme.volHP, quart('vJ'), pompe, ouvre.robinet, quart('vBP')); attends(e, 1); M.terminer(e); seule(e, 'rangement', 3);
});
test('connecteur dévissé robinet ouvert à 0 bar', () => {
  const e = nouveau('depose'); fais(e, ...epi); pumpDown(e); fais(e, devisse, ouvre.liq); finDepose(e); M.terminer(e); seule(e, 'robinetOuvert', 3);
});
test('une erreur n’est comptée qu’une fois, la note ne descend pas sous 0', () => {
  const e = nouveau('pose'); for (let i = 0; i < 3; i++) M.signaler(e, 'jet'); assert.equal(M.note(e), 14);
  for (const c of Object.keys(M.ERREURS)) M.signaler(e, c); assert.equal(M.note(e), 0);
});
test('gestes impossibles refusés avec une explication', () => {
  const e = nouveau('pose');
  for (const a of [visse, { type: 'clim' }, tour('liq', 1), { type: 'detecter', ou: 'prise' }]) {
    const r = M.agir(e, a); assert.equal(r.ok, false); assert.ok(r.raison.length > 10);
  }
  const d = nouveau('depose'); assert.equal(M.agir(d, bouchon('prise')).ok, false);
});
test('l’état se copie, pour le bouton Annuler', () => {
  const e = nouveau('depose'); const copie = structuredClone(e); pumpDown(e);
  assert.equal(copie.ouv.liq, 1); assert.equal(M.bar(copie, 'bp') > 8, true);
});
