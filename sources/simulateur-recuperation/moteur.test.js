// Tests des simulateurs de récupération. Usage : node --test sources/simulateur-recuperation/moteur.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../simulateur-recuperation/moteur.js');

const CLIM = 'clim', FROID = 'rotalock';
const codes = e => e.erreurs.map(x => x.code).sort();
const a = (type, plus) => ({ type, ...plus });
const tour = (piece, delta) => a('tourner', { piece, delta });
const attends = (e, s) => { for (let t = 0; t < s; t += 0.05) M.avancer(e, 0.05); };
const fais = (e, ...l) => { for (const x of l) { const r = M.agir(e, x); assert.ok(r.ok, `${JSON.stringify(x)} : ${r.raison}`); } };
/** tirage au sort reproductible */
const hasard = graine => () => { graine = (graine * 16807 + 11) % 2147483647; return graine / 2147483647; };

/** Suit les consignes du mode guidé jusqu'à ce que « stop » soit vrai (ou jusqu'au bout). */
function suis(e, stop = () => false) {
  for (let i = 0; i < 8000; i++) {
    const c = M.consigne(e);
    if (c.fini || stop(e, c)) return c;
    if (c.action) fais(e, c.action);
    M.avancer(e, 0.05);
  }
  assert.fail(`bloqué sur : ${M.consigne(e).texte}`);
}
/** Une partie avec une station vide ou déjà pleine de fluide. */
function partie(install, vide = true, graine = 7) {
  let e; do e = M.nouvelEtat(install, 'evaluation', hasard(graine++)); while (e.stationVide !== vide);
  return e;
}
const jusqua = (install, texte, vide, graine) => { const e = partie(install, vide, graine); const c = suis(e, (_, k) => k.texte.includes(texte)); assert.ok(!c.fini, `jamais vu : ${texte}`); return e; };
const attendu = (e, code) => assert.ok(codes(e).includes(code), `attendu ${code}, obtenu [${codes(e)}]`);
const finir = e => { suis(e); M.terminer(e); };

// ---------- parcours justes
for (const install of [CLIM, FROID]) for (const vide of [true, false]) test(`${install}, station ${vide ? 'vide' : 'avec du fluide'} : suivre les consignes donne 20/20`, () => {
  for (let g = 1; g <= 12; g++) {
    const e = partie(install, vide, g * 97); finir(e);
    assert.deepEqual(codes(e), []); assert.equal(M.note(e), 20);
    const I = M.INSTALL[install], recu = e.masses.apres - e.masses.avant;
    assert.ok(Math.abs(recu - I.recupere) < 0.011, `récupéré ${recu}`);
    assert.ok(e.t < 240, `trop long : ${e.t}`);
  }
});
test('les étapes se suivent dans l’ordre', () => {
  for (const [install, n] of [[CLIM, 7], [FROID, 8]]) for (const vide of [true, false]) {
    const vues = []; suis(partie(install, vide), (_, c) => { if (vues.at(-1) !== c.etape) vues.push(c.etape); return false; });
    assert.deepEqual(vues, Array.from({ length: n + 1 }, (_, k) => k));
  }
});
test('rien fait : 0/20', () => { for (const i of [CLIM, FROID]) { const e = partie(i); M.terminer(e); assert.equal(M.note(e), 0); } });

// ---------- pressions et masses
test('le manomètre lit la pression du circuit, puis elle tombe', () => {
  for (const [i, p, texte] of [[CLIM, 13.7, 'Ouvre la vanne du flexible de sortie'], [FROID, 4.7, 'Ouvre la vanne du flexible de sortie']]) {
    const e = jusqua(i, texte); attends(e, 3);
    assert.ok(Math.abs(M.bar(e, 'bp') - p) < 0.2, `${i} : ${M.bar(e, 'bp')}`);
    suis(e, (_, c) => c.texte.includes('remonte')); assert.ok(M.bar(e, 'bp') < 0);
  }
});
test('récupération en moins d’une minute', () => {
  for (const i of [CLIM, FROID]) { const e = jusqua(i, 'Appuie sur marche'), t = e.t; suis(e, x => x.alarme === 'bp'); assert.ok(e.t - t < 60 && e.t - t > 15, `${i} : ${e.t - t}`); }
});
test('après l’arrêt, la pression remonte puis ne remonte plus', () => {
  for (const i of [CLIM, FROID]) {
    const e = jusqua(i, 'remonte'); attends(e, 10); assert.ok(M.bar(e, 'bp') > 0.5, `${M.bar(e, 'bp')}`);
    suis(e, (_, c) => c.texte.includes('ne remonte plus')); attends(e, 10); assert.ok(M.bar(e, 'bp') < 0);
  }
});
test('la masse se conserve', () => {
  for (const i of [CLIM, FROID]) { const e = partie(i, true); suis(e, x => { assert.ok(Math.abs(M.inventaire(x) - M.INSTALL[i].charge) < 1e-6); return false; }); }
});
test('la station fermée en sortie se coupe à 38,5 bar', () => {
  const e = jusqua(CLIM, 'doucement vers 2'); fais(e, a('quart', { piece: 'vN' })); attends(e, 12);
  attendu(e, 'hp38'); assert.equal(e.marche, false); assert.equal(e.alarme, 'hp');
  fais(e, a('quart', { piece: 'vN' })); attends(e, 3); assert.ok(M.bar(e, 'sortie') < 20);
});
test('câble 80 % branché : la station ne démarre pas', () => {
  const e = jusqua(CLIM, 'câble 80'); fais(e, a('bouton', { valeur: 1.5 }));
  assert.equal(M.agir(e, a('marche')).ok, false); assert.equal(e.marche, false); assert.equal(e.alarme, 'plein');
});
test('bouton entre deux positions et arrêts répétés : pas de blocage', () => {
  const e = jusqua(CLIM, 'Laisse passer');
  for (const v of [1.2, 1.63, 1.9]) { fais(e, a('bouton', { valeur: v }), a('marche'), a('marche')); attends(e, 1); }
  finir(e); assert.ok(e.masses.apres > e.masses.avant);
});

// ---------- une faute, un test
test('gants, lunettes, local aéré', () => {
  const e = partie(CLIM); fais(e, a('arret')); attendu(e, 'epi'); attendu(e, 'aerer');
});
test('installation non consignée', () => {
  for (const [i, prise, visse] of [[CLIM, 'prise', tour('connecteur', 3)], [FROID, 'priseBP', tour('racBP', 3)]]) {
    const e = partie(i); if (i === FROID) fais(e, tour('tigeBP', -8));
    if (i === CLIM && e.ouv.robinet) fais(e, tour('robinet', -1));
    fais(e, a('bouchon', { ou: prise }), visse); attendu(e, 'consigne');
  }
});
test('bouteille d’un autre fluide, bouteille trop remplie', () => {
  for (const [faux, code] of [[b => b.fluide !== 'R32', 'mauvaisFluide'], [b => b.fluide === 'R32' && b.contenu > 5, 'tropPleine']]) {
    const e = jusqua(CLIM, 'Prends une bouteille');
    fais(e, a('bouteille', { i: e.rack.findIndex(faux) }), a('noter'), a('tare'));
    // la consigne demanderait de changer de bouteille : on force la suite
    e.force = true; suis(e, x => x.erreurs.length > 0 || x.alarme === 'bp'); attendu(e, code);
  }
});
test('masse pas notée, tare oubliée, filtre oublié', () => {
  const e = jusqua(CLIM, 'doucement vers 2'); const f = structuredClone(e);
  f.masses.avant = null; f.tare = 0; f.filtre = false; attends(f, 2);
  for (const c of ['masseAvant', 'tare', 'filtre']) attendu(f, c);
});
test('flexible de sortie sur la vanne liquide', () => {
  const e = jusqua(CLIM, 'Ouvre la vanne vapeur'); fais(e, a('bouchon', { ou: 'liquide' }), a('noir', { vers: 'liquide' }), tour('liquide', -1));
  fais(e, a('bouton', { valeur: 1.5 }), a('marche'), tour('volBP', -1)); attends(e, 3); attendu(e, 'priseLiquide');
});
test('pas de tirage au vide', () => {
  const e = jusqua(CLIM, 'pompe à vide');                 // station vide : jaune sur INPUT
  fais(e, tour('robinet', 1)); attendu(e, 'air');
});
test('air resté dans la station vide', () => {
  const e = jusqua(CLIM, 'pompe à vide'); e.v.bp = { air: 0.003, flu: 0 }; e.v.centre = { air: 0.003, flu: 0 };
  fais(e, a('bouchon', { ou: 'vapeur' }), a('noir', { vers: 'vapeur' }), a('quart', { piece: 'vN' }), tour('vapeur', -1)); attendu(e, 'air');
});
test('air piégé sous la vanne du flexible (Rotalock)', () => {
  const e = jusqua(FROID, 'aspirer l’air piégé'); e.ouv.vBP = e.ouv.vHP = 0;
  fais(e, tour('volBP', 1), tour('volHP', 1), tour('tigeBP', 0.8)); attendu(e, 'airPiege');
});
test('station pleine de fluide tirée au vide', () => {
  const e = jusqua(CLIM, 'pompe à vide', false);
  if (e.noir) fais(e, a('noir', { vers: null })); if (e.jaune) fais(e, a('jaune', { vers: null }));
  fais(e, a('noir', { vers: 'pompe' }), a('quart', { piece: 'vN' }), a('pompe')); attends(e, 1); attendu(e, 'fluidePompe');
});
test('pompe retirée sans fermer la vanne', () => {
  const e = jusqua(CLIM, 'Attends', true); attends(e, 14); fais(e, a('pompe')); attendu(e, 'pompeOuverte');
});
test('volant ouvert avant de démarrer, démarrage hors de START', () => {
  const e = jusqua(CLIM, 'sur START'); fais(e, tour('volBP', -1)); attendu(e, 'volantAvant');
  const f = jusqua(CLIM, 'sur START'); fais(f, a('bouton', { valeur: 2 }), a('marche')); attendu(f, 'depart');
});
test('la station cogne trop longtemps', () => {
  const e = jusqua(FROID, 'doucement vers 2'); fais(e, a('bouton', { valeur: 2 })); attends(e, 0.5); assert.equal(e.cogne, true);
  fais(e, a('bouton', { valeur: 1.5 })); attends(e, 0.5); assert.equal(e.cogne, false); assert.deepEqual(codes(e), []);
  fais(e, a('bouton', { valeur: 2 })); attends(e, 7); attendu(e, 'liquide');
});
test('un seul volant ouvert sur la chambre froide', () => {
  const e = jusqua(FROID, 'doucement vers 2'); fais(e, tour('volHP', 1), a('bouton', { valeur: 1.6 })); attends(e, 45); attendu(e, 'unSeulVolant');
});
test('vanne liquide du climatiseur fermée : il reste du fluide derrière', () => {
  const e = jusqua(CLIM, 'Ouvre la vanne du flexible de sortie'); fais(e, tour('liq', 4)); attendu(e, 'vanneFermee');
});
test('tige pas vérifiée, tige pas en arrière toute, tige trop vissée', () => {
  const e = jusqua(FROID, 'Prends une bouteille'); const f = structuredClone(e);
  f.verifie.BP = false; f.tige.BP = 0; fais(f, a('bouchon', { ou: 'priseBP' })); attendu(f, 'tige');
  const g = structuredClone(e); g.tige.BP = 0.5; fais(g, a('bouchon', { ou: 'priseBP' })); attendu(g, 'jet');
  const h = jusqua(FROID, 'décolle'); fais(h, tour('tigeBP', 3)); assert.deepEqual(codes(h), []);   // mi-course : la bonne position
  assert.ok(!/tige BP/.test(M.consigne(h).texte)); fais(h, tour('tigeBP', 2.3)); attendu(h, 'tigeTrop');
});
test('on s’arrête sans attendre que la pression remonte', () => {
  const e = jusqua(CLIM, 'remonte'); fais(e, tour('robinet', -1)); e.force = true; e.huile = 0; suis(e); e.huile = 0.01; M.terminer(e); attendu(e, 'reste');
});
test('purge oubliée, purge circuit ouvert', () => {
  const e = jusqua(CLIM, 'ne remonte plus'); fais(e, a('marche'), a('bouton', { valeur: 3 })); attends(e, 1); attendu(e, 'purgeOuverte');
  const f = jusqua(CLIM, 'ne remonte plus'); M.terminer(f); attendu(f, 'sansPurge'); attendu(f, 'rangement');
});
test('bouteille débranchée vanne ouverte', () => {
  const e = jusqua(CLIM, 'Débranche le flexible de sortie'); fais(e, tour('vapeur', -1), a('noir', { vers: null })); attendu(e, 'jet');
});
test('connecteur vissé ou dévissé robinet ouvert', () => {
  const e = jusqua(CLIM, 'Visse le connecteur'); fais(e, tour('robinet', 1), tour('connecteur', 3)); attendu(e, 'connecteurOuvert');
  const f = jusqua(CLIM, 'Dévisse le connecteur'); fais(f, tour('robinet', 1), tour('connecteur', -3)); attendu(f, 'robinetOuvert');
});
test('mauvais calcul, mauvais documents, bouchon oublié', () => {
  const e = jusqua(CLIM, 'documents'); const f = structuredClone(e);
  fais(e, a('fiche', { masse: 0.5, docs: ['cerfa'] })); e.bouchons.prise = false; M.terminer(e);
  for (const c of ['calcul', 'documents', 'bouchon']) attendu(e, c);
  assert.equal(M.note(e), 14);
  M.terminer(f); attendu(f, 'calcul'); attendu(f, 'documents');
});
test('une pesée avec le flexible branché ou la tare active est refusée', () => {
  const e = jusqua(CLIM, 'Débranche le flexible de sortie'); assert.equal(M.agir(e, a('noter')).ok, false);
  const f = jusqua(CLIM, 'annuler la tare'); assert.equal(M.agir(f, a('noter')).ok, false);
});
test('chaque faute a un titre, un texte et des points', () => {
  for (const [c, x] of Object.entries(M.ERREURS)) assert.ok(x.points > 0 && x.titre && x.texte, c);
});
