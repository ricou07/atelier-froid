// Usage : node --test sources/simulateur-mise-en-service/moteur.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../simulateur-mise-en-service/moteur.js');

const codes = e => e.erreurs.map(x => x.code).sort();
const fais = (e, ...l) => { for (const a of l) { const r = M.agir(e, a); assert.ok(r.ok, `${JSON.stringify(a)} : ${r.raison}`); } };
const attends = (e, s) => { for (let t = 0; t < s; t += 0.05) M.avancer(e, 0.05); };
const tour = (piece, delta) => ({ type: 'tourner', piece, delta }), quart = piece => ({ type: 'quart', piece }), bouchon = ou => ({ type: 'bouchon', ou });
const nouveau = (ex, alea = 0.9) => M.nouvelEtat(ex, 'evaluation', () => alea);
/** Suit les consignes jusqu'à ce que stop(consigne, état) soit vrai. */
function suis(e, stop = c => c.fini) {
  for (let i = 0; i < 900; i++) { const c = M.consigne(e); if (stop(c, e)) return c; if (c.action) fais(e, c.action); else attends(e, 0.25); }
  assert.fail('sans fin : ' + M.consigne(e).texte);
}
const jusque = (ex, motif) => { const e = nouveau(ex); suis(e, c => motif.test(c.texte)); return e; };
const seule = (e, code) => assert.deepEqual(codes(e), [code]);

for (const ex of ['vide', 'service', 'tout']) for (const g of [0, 0.4, 0.99]) test(`suivre les consignes mène à 20 (${ex}, ${g})`, () => {
  const e = nouveau(ex, g); let avant = 0;
  suis(e, c => { assert.ok(c.etape >= avant, `retour à l’étape ${c.etape} : ${c.texte}`); avant = c.etape; return c.fini; });
  M.terminer(e); assert.deepEqual(codes(e), []); assert.equal(M.note(e), 20);
});

// ---------- pressions
test('P essai lue sur la réglette et au manomètre', () => {
  assert.equal(M.REGLETTE[M.T_REF + M.DT_TOTAL + M.MARGE], M.P_ESSAI);
  const e = jusque('vide', /Pulvérise/); attends(e, 10); assert.ok(Math.abs(M.bar(e, 'bp') - 39.2) < 0.5, M.bar(e, 'bp'));
});
test('vide en 15 à 45 secondes, remontée sous 4 mbar', () => {
  const e = jusque('vide', /Attends 1 mbar/), t = e.t; suis(e, c => /remontée/.test(c.texte));
  assert.ok(e.t - t > 15 && e.t - t < 45, e.t - t);
  suis(e, c => /le vide est bon/.test(c.texte)); const p = M.abs(e.v.vac) * 1000; assert.ok(p > 1.2 && p < 4, p);
});
test('pressions du fluide : 13,7 à l’arrêt, 8,5 en marche', () => {
  const e = jusque('service', /disjoncteur/); attends(e, 5); assert.ok(Math.abs(M.bar(e, 'bp') - 13.7) < 0.2);
  suis(e, c => c.etape === 9); attends(e, 10); assert.ok(Math.abs(M.bar(e, 'bp') - 8.5) < 0.2);
});
test('un écrou mal serré : bulles, puis réparation', () => {
  const e = jusque('vide', /Pulvérise/); fais(e, tour('iL', -1), { type: 'savon', ou: 'iL' }); assert.equal(e.bulles.iL, true); assert.equal(e.test, false);
  suis(e); M.terminer(e); assert.equal(M.note(e), 20);
});
test('un écrou mal serré : le vide ne descend pas', () => {
  const e = jusque('vide', /Attends 1 mbar/); fais(e, tour('eG', -1)); attends(e, 60); assert.ok(M.abs(e.v.vac) > 0.004);
});

// ---------- une erreur, un test
test('EPI', () => { const e = nouveau('vide'); fais(e, tour('iL', 3)); seule(e, 'epi'); });
test('déclic : un seul geste ne serre jamais trop, le suivant oui', () => {
  const e = jusque('vide', /serre le petit/); fais(e, tour('iL', 9)); assert.equal(e.serre.iL, 3); assert.deepEqual(codes(e), []);
  fais(e, tour('iL', 0.3)); seule(e, 'tropSerre');
});
test('au départ : manodétendeur desserré, connecteur ouvert', () => { for (const g of [0, 0.4, 0.99]) { const e = nouveau('vide', g); assert.equal(e.ouv.robinet, 1); assert.equal(e.detente, 0); assert.equal(e.ouv.bouteille, 0); } });
test('connecteur fermé par erreur : la consigne le fait rouvrir avant de le visser', () => { const e = jusque('vide', /visse le connecteur/); fais(e, tour('robinet', -1)); assert.match(M.consigne(e).texte, /position ouverte/); assert.equal(M.consigne(e).action.piece, 'robinet'); suis(e); M.terminer(e); assert.equal(M.note(e), 20); });
test('essuyer l’eau savonneuse sans perdre le contrôle', () => {
  const e = jusque('vide', /Essuie/); fais(e, { type: 'essuyer', ou: 'iG' }); assert.equal(e.mousse.iG, false); assert.equal(e.savon.iG, true); assert.equal(e.test, true);
  assert.equal(M.agir(e, { type: 'essuyer', ou: 'iG' }).ok, false); suis(e); assert.ok(!Object.values(e.mousse).some(Boolean));
});
test('surpression', () => { const e = jusque('vide', /Attends la pression/); fais(e, tour('detente', 1)); attends(e, 15); seule(e, 'surpression'); });
test('eau savonneuse sans pression', () => { const e = jusque('vide', /Branche le flexible jaune à la sortie/); fais(e, { type: 'savon', ou: 'iL' }); seule(e, 'pressionEssai'); assert.ok(!e.savon.iL); });
test('pas de test avant le vide', () => {
  const e = jusque('vide', /Branche le flexible jaune à la sortie/); fais(e, { type: 'vacuo' }, { type: 'jaune', vers: 'pompe' }, quart('vJ'), quart('vP'), { type: 'pompe' }); seule(e, 'sansTest'); suis(e);
});
test('bouteille ouverte au débranchement', () => { const e = jusque('vide', /Ferme la bouteille/); fais(e, quart('vJ'), { type: 'jaune' }); seule(e, 'bouteilleOuverte'); suis(e); });
test('dégazage sans chiffon', () => { const e = jusque('vide', /Mets un chiffon/); fais(e, quart('vJ')); attends(e, 1); seule(e, 'jetAzote'); });
test('azote dans la pompe', () => { const e = jusque('vide', /Mets un chiffon/); fais(e, { type: 'vacuo' }, { type: 'jaune', vers: 'pompe' }, quart('vJ')); seule(e, 'azotePompe'); suis(e); });
test('pompe arrêtée vanne ouverte : l’air revient', () => {
  const e = jusque('vide', /Ferme la vanne de la pompe/); fais(e, { type: 'pompe' }); attends(e, 5); seule(e, 'retourAir'); assert.ok(M.abs(e.v.circ) > 0.5); suis(e);
});
test('flexible jaune retiré vanne ouverte', () => { const e = jusque('vide', /Surveille/); fais(e, { type: 'jaune' }); seule(e, 'retourAir'); });
test('remontée non contrôlée', () => {
  const e = jusque('tout', /Surveille/); attends(e, 2); fais(e, tour('volBP', 1), quart('vJ'), { type: 'pompe' }, { type: 'jaune' }, bouchon('liq'), tour('liq', -4)); seule(e, 'sansControle');
});
test('flexible HP oublié', () => {
  const e = jusque('vide', /Ouvre le volant HP/); fais(e, { type: 'pompe' }, quart('vP'), { type: 'cable' }); attends(e, 40); fais(e, quart('vP')); attends(e, 9);
  fais(e, tour('volBP', 1), quart('vJ'), { type: 'pompe' }, { type: 'jaune' }); M.terminer(e); seule(e, 'hpOublie');
});
test('fluide libéré sans vide', () => { const e = jusque('tout', /Monte le vacuomètre/); fais(e, bouchon('liq'), tour('liq', -4)); assert.ok(codes(e).includes('sansVide')); assert.ok(!M.retenues(e).some(x => x.code === 'hpOublie')); });
test('électricité oubliée', () => { const e = jusque('vide', /^L’installation/); fais(e, { type: 'cable' }); M.terminer(e); seule(e, 'elecOubliee'); });
test('câble sous tension', () => { const e = nouveau('service'); suis(e, c => /bouchon/.test(c.texte)); fais(e, { type: 'disj' }, { type: 'cable' }); seule(e, 'sousTension'); });
test('vanne gaz en premier', () => { const e = nouveau('service'); suis(e, c => /bouchon/.test(c.texte)); fais(e, bouchon('gaz'), tour('gaz', -4)); seule(e, 'ordre'); suis(e); });
test('fluide perdu par un raccord', () => { const e = jusque('service', /disjoncteur/); fais(e, tour('eL', -1)); attends(e, 1); seule(e, 'fuiteFluide'); });
test('fluide vers la pompe', () => { const e = jusque('tout', /volant BP du manifold : le vide est bon/); fais(e, bouchon('liq'), tour('liq', -4)); attends(e, 1); fais(e, { type: 'pompe' }); seule(e, 'fluidePompe'); });
test('démarrage vannes fermées', () => { const e = nouveau('service'); suis(e, c => /bouchon/.test(c.texte)); fais(e, { type: 'disj' }, { type: 'clim' }); seule(e, 'climVannes'); assert.equal(e.clim, 'arret'); suis(e); });
test('pas de courant : le climatiseur ne part pas', () => { const e = jusque('service', /disjoncteur/); assert.equal(M.agir(e, { type: 'clim' }).ok, false); });
test('contrôles, fuites et documents oubliés', () => {
  const e = jusque('service', /Passe le détecteur/); fais(e, tour('liq', 4)); suis(e, c => c.etape === 10); M.terminer(e); assert.deepEqual(codes(e), ['controles', 'documents', 'fuite1']);
});
test('mauvais documents', () => { const e = jusque('service', /Remplis les documents/); fais(e, { type: 'docs', choix: ['cerfa', 'suivi', 'feu'] }); M.terminer(e); seule(e, 'documents'); });
test('robinet trop tôt', () => { const e = jusque('service', /attends 0 bar/); attends(e, 3); fais(e, tour('robinet', -1)); seule(e, 'robinetTropTot'); suis(e); });
test('robinet trop tard', () => { const e = jusque('service', /0 bar : ferme/); attends(e, 15); seule(e, 'robinetTropTard'); });
test('débranchement sans pump down', () => { for (const ferme of [0, 1]) { const e = jusque('service', /pump down/); if (ferme) fais(e, tour('robinet', -1)); fais(e, tour('connecteur', -3)); seule(e, 'sansPumpDown'); } });
test('connecteur dévissé robinet ouvert à 0 bar', () => { const e = jusque('service', /0 bar : ferme/); fais(e, tour('connecteur', -3)); seule(e, 'robinetOuvert'); });
test('mauvaise vanne', () => { const e = jusque('service', /pump down/); fais(e, tour('gaz', 4)); seule(e, 'mauvaiseVanne'); });
test('vanne liquide non rouverte', () => { const e = jusque('service', /Rouvre la vanne liquide/); fais(e, tour('connecteur', -3)); M.terminer(e); assert.ok(codes(e).includes('liqFermee')); });
test('bouchon et dernière recherche de fuite', () => { const e = jusque('service', /remets le bouchon de la vanne gaz/); fais(e, { type: 'docs', choix: ['cerfa', 'suivi'] }); M.terminer(e); assert.deepEqual(codes(e), ['bouchon', 'fuite2']); });
test('rangement', () => { const e = jusque('vide', /Arrête la pompe/); M.terminer(e); seule(e, 'rangement'); });
test('jet de fluide par le flexible jaune', () => { const e = jusque('service', /disjoncteur/); fais(e, quart('vJ'), tour('volBP', -1)); attends(e, 1); seule(e, 'jet'); });
test('ne rien faire n’est jamais bon', () => { for (const ex of ['vide', 'service', 'tout']) { const e = nouveau(ex); M.terminer(e); assert.ok(M.note(e) <= 8); } });
test('chaque erreur du barème est testée', () => {
  const src = require('node:fs').readFileSync(__filename, 'utf8'); for (const c of Object.keys(M.ERREURS)) if (c !== 'inacheve') assert.ok(src.includes(`'${c}'`), c);
});
