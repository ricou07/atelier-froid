// Page des simulateurs de récupération : outils, gestes, consignes, bilan. Les règles sont dans moteur.js, le dessin dans scene.js.
// Chaque page (simulateur-recuperation-clim/, simulateur-recuperation-rotalock/) choisit son installation : <body data-install="...">.
(() => {
const INSTALLATION = document.body.dataset.install, CLIM = INSTALLATION === 'clim', P = Moteur.INSTALL[INSTALLATION];
const TITRE = CLIM ? 'd’un climatiseur' : 'd’une chambre froide', FICHE = CLIM ? '../recuperation-fluide/' : '../recuperation-rotalock/';
const kg = x => SceneRecup.virgule(x, 2) + ' kg', $ = id => document.getElementById(id);

// ---------- la page
document.body.insertAdjacentHTML('afterbegin', `
<div id="app">
  <header id="haut">
    <a id="maison" href="../"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 12 3l9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>Accueil</a>
    <span id="compteur"></span>
    <button id="son" type="button" aria-label="Couper le son" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path class="ondes" d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/><path class="croix" d="m17 9.5 5 5m0-5-5 5"/></svg></button>
  </header>
  <div id="consigne" role="status" aria-live="polite"></div>
  <main id="scene"><svg id="dessin" role="group" aria-label="Installation, manifold, station de récupération, pompe à vide et bouteille"></svg></main>
  <section id="facade" aria-label="Façade de la station de récupération">
    <svg id="tableau" role="group" aria-label="Boutons et manomètres de la station"></svg>
    <div id="lecture"></div>
    <div class="sens"><button id="moins" type="button"><span>↺</span>vers 0</button><button id="plus" type="button"><span>↻</span>vers 3</button><button id="ranger" type="button">OK</button></div>
  </section>
  <section id="loupe" aria-label="Vue rapprochée" hidden>
    <svg id="tourne" aria-hidden="true"></svg>
    <div class="reglage"><h2 id="loupe-nom"></h2><p><b id="loupe-tours"></b><span id="loupe-fin"></span></p><div class="jauge"><i id="loupe-jauge"></i></div>
      <div class="sens"><button id="gauche" type="button"></button><button id="droite" type="button"></button></div><button id="fermer" type="button">OK</button></div>
  </section>
  <p id="loupe-vide">Touche un volant, un raccord ou une vanne : tu le verras ici en grand pour le tourner.</p>
  <div id="outils" role="toolbar" aria-label="Outils et protections"></div>
  <ol id="journal" aria-label="Ce que tu as fait"></ol>
  <footer id="actions"><button id="annuler" type="button">↶ Annuler</button><button id="termine" type="button">J’ai terminé</button></footer>
</div>
<div id="message" role="status" aria-live="assertive"></div>
<dialog id="depart" aria-labelledby="titre-depart"><form method="dialog">
  <img class="logo" src="../assets/logo.png" alt="Lycée Professionnel Privé Marc Seguin"><span class="chip">SIMULATEUR</span>
  <h1 id="titre-depart">Récupérer le fluide <span>${TITRE}</span></h1>
  <p class="intro">${CLIM ? 'Ce climatiseur part à la casse. Il contient 0,90 kg de R32.' : 'La bouteille de stockage est à changer. L’installation contient 6,00 kg de R134a.'} À toi de tout récupérer, sans rien lâcher dans l’air.</p>
  <fieldset><legend>Ton mode</legend><div class="choix">
    <label><input type="radio" name="mode" value="guide" checked><span><b>Guidé</b>Consignes et explications</span></label>
    <label><input type="radio" name="mode" value="evaluation"><span><b>Évaluation</b>Aucune aide, note sur 20</span></label></div></fieldset>
  <button id="go" type="submit">Commencer</button><a href="../">← Retour à l’accueil du site</a></form></dialog>
<dialog id="erreur" aria-labelledby="erreur-titre"><h2 id="erreur-titre"></h2><div id="erreur-texte"></div>
  <div class="deux"><button id="erreur-annuler" type="button">↶ Annuler ce geste</button><button id="erreur-continuer" type="button">Continuer</button></div></dialog>
<dialog id="rack" aria-labelledby="rack-titre"><h2 id="rack-titre">Choisis une bouteille</h2><p>Lis l’étiquette et la masse. Bouteille de 12 litres, ${kg(Moteur.BOUTEILLE_VIDE)} à vide.</p><div id="rack-liste"></div><button type="button" class="simple" data-fermer>Fermer</button></dialog>
<dialog id="peser" aria-labelledby="peser-titre"><h2 id="peser-titre">Balance</h2><output id="ecran"></output><p id="peser-info"></p>
  <div class="deux"><button id="b-tare" type="button">TARE</button><button id="b-noter" type="button">Noter la masse</button></div><button type="button" class="simple" data-fermer>Fermer</button></dialog>
<dialog id="papiers" aria-labelledby="papiers-titre"><form id="papiers-form"><h2 id="papiers-titre">Bloc-notes</h2><div id="masses"></div>
  <label class="saisie">Masse de fluide récupérée <span><input id="masse" inputmode="decimal" autocomplete="off" placeholder="0,00" aria-describedby="papiers-info"> kg</span></label>
  <fieldset><legend>Les documents à remplir</legend><div id="docs"></div></fieldset><p id="papiers-info" role="alert"></p>
  <div class="deux"><button type="button" data-fermer>Fermer</button><button type="submit">Valider</button></div></form></dialog>
<dialog id="bilan" aria-labelledby="bilan-titre"></dialog>`);

const trait = d => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const MAIN = 'M10 28V18l-4-5c-1-2 1-4 3-2l3 3V5.500c0-2 3-2 3 0V13 4c0-2 3-2 3 0v9-7.500c0-2 3-2 3 0V14v-5c0-2 3-2 3 0v11l-2 8z';
const OUTILS = [
  { id: 'gants', nom: 'Gants', epi: true, ico: trait(`<path d="${MAIN}" class="plein-epi"/><path d="M10 24h12"/>`) },
  { id: 'lunettes', nom: 'Lunettes', epi: true, ico: trait('<path d="M3 13q13-5 26 0v5q0 5-6 5-5 0-6-4h-2q-1 4-6 4-6 0-6-5z" class="plein-epi"/><path d="M8 17l3-3M20 17l3-3"/>') },
  { id: 'aere', nom: 'Aérer', epi: true, ico: trait('<path d="M3 11h16c5 0 5-7 1-7-2 0-3 1-3 3M3 17h22c5 0 5 8 1 8-2 0-3-1-3-3M3 23h12c4 0 4 6 1 6"/>') },
  { id: 'main', nom: 'Main', ico: trait(`<path d="${MAIN}"/>`) },
  { id: 'cle', nom: 'Clé', ico: trait('<path d="M21 4a7 7 0 0 0-8 9L4 22a3.500 3.500 0 0 0 5 6l10-9a7 7 0 0 0 9-8l-5 4-4-1-1-4z"/>') },
  CLIM ? { id: 'hex', nom: '6 pans', ico: trait('<path d="M9 28V9q0-4 4-4h14" stroke-width="5"/><path d="M9 28V9q0-4 4-4h14" stroke="#163048" stroke-width="1"/>') }
    : { id: 'cliquet', nom: 'Cliquet', ico: trait('<path d="M12 20 25 7" stroke-width="6"/><circle cx="10" cy="22" r="6.500"/><path d="M8 20h4v4H8z" fill="currentColor"/>') },
];
const NOMS = { volBP: 'Volant BP', volHP: 'Volant HP', vBP: 'Vanne du flexible BP', vHP: 'Vanne du flexible HP', vJ: 'Vanne du flexible jaune', vN: 'Vanne du flexible de sortie', robinet: 'Robinet du connecteur', connecteur: 'Connecteur rapide',
  liq: 'Vanne liquide du climatiseur', gaz: 'Vanne gaz du climatiseur', prise: 'Prise de pression', priseBP: 'Prise BP', priseHP: 'Prise HP', racBP: 'Flexible bleu', racHP: 'Flexible rouge', tigeBP: 'Tige BP', tigeHP: 'Tige HP',
  vapeur: 'Vanne vapeur de la bouteille', liquide: 'Vanne liquide de la bouteille', raccV: 'Raccord vapeur de la bouteille', raccL: 'Raccord liquide de la bouteille', boutJ: 'Bout du flexible jaune', boutN: 'Bout du flexible de sortie',
  input: 'Entrée INPUT de la station', filtre: 'Filtre déshydrateur', portPompe: 'Raccord de la pompe à vide', pompe: 'Interrupteur de la pompe à vide', station: 'Façade de la station', choix: 'Choisir une bouteille', bouteille: 'Bouteille de récupération',
  balance: 'Balance', fiche: 'Bloc-notes', arret: CLIM ? 'Unité extérieure' : 'Régulation', disj: 'Disjoncteur', marche: 'Marche ou arrêt de la station', ofp: 'Câble 80 % O.F.P.', k0: 'Bouton sur 0', k1: 'Bouton sur 1', kS: 'Bouton sur START', k2: 'Bouton sur 2', k3: 'Bouton sur 3' };
const minus = s => s.replace(/^./, x => x.toLowerCase());
const FLEX = { jaune: 'Flexible jaune', noir: 'Flexible de sortie' }, LIEU = { pompe: 'branché sur la pompe à vide', input: 'branché sur INPUT', vapeur: 'branché sur la vanne vapeur', liquide: 'branché sur la vanne liquide' };

let e, outil, pile = [], tenu = null, loupe = null, enPause = true, facadeOuverte = false, lecture = { BP: 0, HP: 0, station: 0, sortie: 0 };
const guide = () => e.mode === 'guide';
const scene = SceneRecup.creerScene($('dessin'), INSTALLATION), facade = SceneRecup.creerFacade($('tableau'));
const facadeVisible = () => getComputedStyle($('facade')).display !== 'none', grandEcran = () => getComputedStyle($('ranger')).display === 'none';

// ---------- outils
$('outils').innerHTML = OUTILS.map(o => `<button type="button" data-outil="${o.id}" class="${o.epi ? 'epi' : ''}" aria-pressed="false">${o.ico}${o.nom}</button>`).join('');
$('outils').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const o = OUTILS.find(x => x.id === b.dataset.outil);
  if (o.epi) { geste({ type: 'epi', quoi: o.id }); return; }
  outil = o.id; tenu = null; Sons.clic(); majOutils();
};
function majOutils() { document.querySelectorAll('[data-outil]').forEach(b => { const id = b.dataset.outil; b.setAttribute('aria-pressed', OUTILS.find(o => o.id === id).epi ? e[id] : id === outil); }); }

// ---------- pièces du dessin et de la façade
document.querySelectorAll('#dessin .piece, #tableau .piece').forEach(g => {
  const n = g.dataset.piece; g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', NOMS[n]);
  g.addEventListener('click', () => toucher(n));
  g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (!ev.repeat) toucher(n); } });
});
// petit écran : un appui juste à côté d'une pièce compte pour la plus proche
$('dessin').addEventListener('click', ev => {
  if (ev.target.closest('.piece')) return;
  let mieux = null, dist = 16;
  document.querySelectorAll('#dessin .piece').forEach(g => {
    if (getComputedStyle(g).pointerEvents === 'none') return;
    const r = g.querySelector('.zone').getBoundingClientRect(); if (!r.width) return;
    const d = Math.hypot(Math.max(r.left - ev.clientX, 0, ev.clientX - r.right), Math.max(r.top - ev.clientY, 0, ev.clientY - r.bottom));
    if (d < dist) { dist = d; mieux = g.dataset.piece; }
  });
  if (mieux) toucher(mieux);
});

const ARRIVEE = { input: ['jaune', 'input'], raccV: ['noir', 'vapeur'], raccL: ['noir', 'liquide'] };
/** Un raccord où l'on branche un flexible : on pose celui qu'on tient, ou on débranche celui qui y est. */
function raccord(n) {
  const dessus = ['jaune', 'noir'].find(f => n === 'portPompe' ? e[f] === 'pompe' : ARRIVEE[n][0] === f && e[f] === ARRIVEE[n][1]);
  if (tenu) {
    if (n !== 'portPompe' && ARRIVEE[n][0] !== tenu) return dire(n === 'input' ? 'Sur INPUT, on branche le flexible jaune, celui du manifold.' : 'Sur la bouteille, on branche le flexible de sortie, celui d’OUTPUT.');
    if (geste({ type: tenu, vers: n === 'portPompe' ? 'pompe' : ARRIVEE[n][1] })) tenu = null;
    return;
  }
  if (dessus) return geste({ type: dessus, vers: null });
  if (n === 'raccV' || n === 'raccL') return geste({ type: 'bouchon', ou: ARRIVEE[n][1] });
  if (n === 'input' && e.filtre) return geste({ type: 'filtre' });
  dire('Prends d’abord un flexible : touche son bout.');
}
/** Ce que fait l'outil choisi sur la pièce touchée. */
function toucher(n) {
  if (enPause || e.fini) return;
  if (n in SceneRecup.POSITIONS) return viser(SceneRecup.POSITIONS[n]);
  if (n === 'marche' || n === 'ofp') return geste({ type: n });
  if (n === 'station') { fermerLoupe(); facadeOuverte = true; majFacade(); if (grandEcran()) annoncer('La façade est à droite : bouton, manomètres et voyants.'); return; }
  if (n === 'choix' || n === 'bouteille') return ouvrirRack();
  if (n === 'balance') return ouvrirBalance();
  if (n === 'fiche') return ouvrirFiche();
  const prise = n.startsWith('prise'), tige = n.startsWith('tige'), clim6 = n === 'liq' || n === 'gaz';
  if (outil === 'cle') return prise ? geste({ type: 'bouchon', ou: n }) : dire('La clé sert aux bouchons des prises de pression.');
  if (outil === 'hex') return clim6 ? ouvrirLoupe(n) : dire('La clé 6 pans sert aux vannes du climatiseur.');
  if (outil === 'cliquet') return tige ? ouvrirLoupe(n) : dire('La clé à cliquet sert aux tiges des Rotalock.');
  if (n === 'arret' || n === 'disj' || n === 'pompe' || n === 'filtre') return geste({ type: n });
  if (n === 'boutJ' || n === 'boutN') { const f = n === 'boutJ' ? 'jaune' : 'noir'; tenu = tenu === f ? null : f; Sons.clic(); if (tenu) annoncer(`${FLEX[f]} en main : touche l’endroit où le brancher.`); return; }
  if (n === 'portPompe' || n in ARRIVEE) return raccord(n);
  if (/^v[BHJN]P?$/.test(n)) return geste({ type: 'quart', piece: n });
  if (tige) return dire('Une tige de Rotalock se tourne avec la clé à cliquet.');
  if (clim6) return dire('Cette vanne se tourne avec la clé 6 pans.');
  if (prise || n === 'connecteur') { const ou = CLIM ? 'prise' : n; return e.bouchons[ou] ? dire('Le bouchon de la prise est serré : prends la clé.') : ouvrirLoupe(CLIM ? 'connecteur' : 'rac' + n.slice(-2)); }
  ouvrirLoupe(n);
}

// ---------- un geste : on mémorise l'état d'avant, on agit, on commente
function geste(a, memoire = true) {
  if (enPause && !a.fenetre || e.fini) return false;
  const avant = memoire ? structuredClone(e) : null, nb = e.erreurs.length, r = Moteur.agir(e, a);
  if (!r.ok) { dire(r.raison, a.type === 'marche'); return false; }
  if (memoire) { memoriser(avant); Sons.clic(); noter(phrase(a)); }
  suite(nb); majOutils();
  return true;
}
function memoriser(etat) { pile.push(etat); if (pile.length > 80) pile.shift(); $('annuler').disabled = false; }
const nomPosition = b => b < .2 ? '0, arrêt' : b < .8 ? 'entre 0 et 1' : b <= 1.2 ? '1, lent' : b >= Moteur.START[0] && b <= Moteur.START[1] ? 'START' : b < 1.9 ? 'entre START et 2' : b <= 2.1 ? '2, rapide' : b < 2.7 ? 'entre 2 et 3' : '3, purge';
function phrase(a) {
  const etat = (v, n) => (v === 0 ? 'fermé' : v === 1 ? 'ouvert' : 'à moitié ouvert') + (/^Vanne/.test(NOMS[n]) ? 'e' : '');
  switch (a.type) {
    case 'epi': return { gants: `Gants ${e.gants ? 'mis' : 'retirés'}`, lunettes: `Lunettes ${e.lunettes ? 'mises' : 'retirées'}`, aere: e.aere ? 'Local aéré' : 'Aération arrêtée' }[a.quoi];
    case 'arret': return `${CLIM ? 'Climatiseur' : 'Installation'} à l’arrêt`;
    case 'disj': return 'Disjoncteur ouvert et condamné';
    case 'bouteille': return a.i === null ? 'Bouteille retirée' : `Bouteille ${e.rack[a.i].fluide} posée sur la balance`;
    case 'noter': return e.masses.apres === null ? `Masse avant : ${kg(e.masses.avant)}` : `Masse après : ${kg(e.masses.apres)}`;
    case 'tare': return e.tare ? 'Tare faite' : 'Tare annulée';
    case 'quart': return `${NOMS[a.piece]} : ${etat(e.ouv[a.piece], a.piece)}`;
    case 'tourner':
      if (a.piece in e.vis) return `${NOMS[a.piece]} : ${e.vis[a.piece] === 3 ? 'vissé' : e.vis[a.piece] === 0 ? 'dévissé' : 'à moitié vissé'}`;
      if (a.piece.startsWith('tige')) { const t = e.tige[a.piece.slice(-2)]; return `${NOMS[a.piece]} : ${t === 0 ? 'en arrière toute' : `décollée de ${SceneRecup.virgule(t)} tour${t >= 2 ? 's' : ''}`}`; }
      return `${NOMS[a.piece]} : ${etat(e.ouv[a.piece], a.piece)}`;
    case 'bouchon': return `Bouchon (${minus(NOMS[a.ou])}) : ${e.bouchons[a.ou] ? 'remis' : 'retiré'}`;
    case 'filtre': return e.filtre ? 'Filtre placé sur INPUT' : 'Filtre retiré';
    case 'ofp': return e.ofp ? 'Câble 80 % branché' : 'Câble 80 % retiré';
    case 'jaune': case 'noir': return `${FLEX[a.type]} : ${LIEU[a.vers] || 'débranché'}`;
    case 'pompe': return `Pompe à vide : ${e.pompe ? 'en marche' : 'arrêtée'}`;
    case 'bouton': return `Bouton de la station : ${nomPosition(e.bouton)}`;
    case 'marche': return `Station : ${e.marche ? 'en marche' : 'arrêtée'}`;
    case 'fiche': return `Bloc-notes rempli : ${kg(e.fiche.masse)} récupérés`;
  }
}
function noter(texte, faute) {
  const li = document.createElement('li'), t = document.createElement('time');
  t.textContent = duree(e.t); li.append(t, texte); if (faute) li.className = 'faute';
  $('journal').append(li); $('journal').scrollTop = 1e6;
}
const duree = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Nouvelles erreurs depuis le geste ou l'instant d'avant. */
let aMontrer = [];
function suite(nb) {
  if (e.erreurs.length <= nb || !guide()) return;       // en évaluation, l'élève ne voit que les conséquences
  const l = e.erreurs.slice(nb).map(x => Moteur.ERREURS[x.code]); l.forEach(x => noter(x.titre, true)); Sons.faute(); lacher(); finBouton();
  const attente = aMontrer.length; aMontrer.push(...l); if (attente) return;
  setTimeout(() => {
    const m = aMontrer; aMontrer = []; if (e.fini || !m.length || $('erreur').open) return;
    $('erreur-titre').textContent = m[0].titre; $('erreur-texte').replaceChildren(...m.flatMap((x, i) => { const p = document.createElement('p'); p.textContent = x.texte; if (!i) return [p]; const h = document.createElement('h3'); h.textContent = x.titre; return [h, p]; }));
    document.querySelectorAll('dialog[open]').forEach(d => d.close()); enPause = true; $('erreur').showModal();
  }, e.jet > 0 ? 1100 : 250);
}
function annuler() {
  if (!pile.length) return;
  e = pile.pop(); tenu = null; $('annuler').disabled = !pile.length; fermerLoupe(); majOutils(); noter('Dernier geste annulé');
}
$('annuler').onclick = () => { if (!enPause) annuler(); };
$('erreur-continuer').onclick = () => $('erreur').close();
$('erreur-annuler').onclick = () => { annuler(); $('erreur').close(); };

let minuteur;
function annoncer(texte) { const m = $('message'); m.textContent = texte; m.className = 'on'; clearTimeout(minuteur); minuteur = setTimeout(() => { m.className = ''; }, 3000); }
const dire = (raison, toujours) => { Sons.butee(); annoncer(guide() || toujours ? raison : 'Impossible pour l’instant, ou pas avec cet outil.'); return false; };

// ---------- fenêtres : bouteilles, balance, bloc-notes. Le temps s'arrête pendant qu'elles sont ouvertes.
function ouvrir(id) { lacher(); finBouton(); fermerLoupe(); enPause = true; $(id).showModal(); }
for (const id of ['erreur', 'rack', 'peser', 'papiers']) $(id).addEventListener('close', () => { if (!document.querySelector('dialog[open]')) enPause = false; });
document.querySelectorAll('[data-fermer]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
function ouvrirRack() {
  $('rack-liste').innerHTML = e.rack.map((b, i) => `<button type="button" data-i="${i}" aria-pressed="${e.bouteille === i}">${SceneRecup.vignetteBouteille(b, i)}<b>${b.fluide}</b><span>elle pèse<br><strong>${kg(Moteur.BOUTEILLE_VIDE + b.contenu)}</strong></span><small>${b.fluide === P.fluide ? `max ${SceneRecup.virgule(P.max)} kg<br>de fluide` : 'récupération'}</small></button>`).join('');
  ouvrir('rack');
}
$('rack-liste').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const i = +b.dataset.i; if (i === e.bouteille) return $('rack').close();
  const r = Moteur.agir(structuredClone(e), { type: 'bouteille', i }); $('rack').close(); enPause = false;
  if (!r.ok) dire(r.raison, true); else geste({ type: 'bouteille', i });
};
function ouvrirBalance() { if (e.bouteille === null) return ouvrirRack(); $('peser-info').textContent = ''; majBalance(); ouvrir('peser'); }
function majBalance() { $('ecran').textContent = kg(Moteur.balance(e)); $('b-tare').textContent = e.tare ? 'Annuler la TARE' : 'TARE'; $('b-noter').textContent = e.recu > 0 ? 'Noter la masse après' : 'Noter la masse avant'; }
for (const [id, type] of [['b-tare', 'tare'], ['b-noter', 'noter']]) $(id).onclick = () => {
  const r = Moteur.agir(structuredClone(e), { type }); if (!r.ok) { Sons.butee(); $('peser-info').textContent = r.raison; return; }
  geste({ type, fenetre: true }); majBalance(); $('peser-info').textContent = type === 'noter' ? `${phrase({ type })}. C’est écrit sur le bloc-notes.` : e.tare ? 'L’écran affiche maintenant la masse récupérée.' : 'L’écran affiche la masse de la bouteille.';
};
// ordre des documents mélangé une fois par page
const listeDocs = Object.entries(Moteur.DOCS).map(d => [Math.random(), d]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
$('docs').innerHTML = listeDocs.map(([k, n]) => `<label><input type="checkbox" value="${k}"><span>${n}</span></label>`).join('');
function ouvrirFiche() {
  const { avant, apres } = e.masses, l = (n, x) => `<p><span>${n}</span><b>${x === null ? 'pas notée' : kg(x)}</b></p>`;
  $('masses').innerHTML = l('Masse de la bouteille avant', avant) + l('Masse de la bouteille après', apres); $('papiers-info').textContent = '';
  $('masse').value = e.fiche ? SceneRecup.virgule(e.fiche.masse, 2) : ''; document.querySelectorAll('#docs input').forEach(c => { c.checked = !!e.fiche && e.fiche.docs.includes(c.value); });
  ouvrir('papiers');
}
$('papiers-form').onsubmit = ev => {
  ev.preventDefault(); const masse = parseFloat($('masse').value.replace(',', '.').replace('−', '-')), docs = [...document.querySelectorAll('#docs input:checked')].map(c => c.value), info = t => { Sons.butee(); $('papiers-info').textContent = t; };
  if (e.masses.apres === null) return info('Repèse d’abord la bouteille après la récupération.');
  if (!Number.isFinite(masse)) return info('Écris la masse récupérée, en kg.');
  if (!docs.length) return info('Coche les documents à remplir.');
  if (guide()) {     // en guidé, on corrige avant de valider
    if (Math.abs(masse - (e.masses.apres - (e.masses.avant || 0))) > .0151) return info('Vérifie ton calcul : masse après moins masse avant.');
    if (docs.sort().join() !== Moteur.BONS_DOCS.join()) return info('Vérifie les documents : il en faut trois, deux fiches de suivi et une fiche d’intervention.');
  }
  geste({ type: 'fiche', masse, docs, fenetre: true }); $('papiers').close();
};

// ---------- façade : le gros bouton de la station
let vise = null, sensB = 0, angleB = null, avantB = null;
function majFacade() { $('facade').classList.toggle('ouverte', facadeOuverte); }
$('ranger').onclick = () => { finBouton(); facadeOuverte = false; majFacade(); };
function debutBouton() { if (!avantB && !enPause) avantB = structuredClone(e); }
function finBouton() {
  vise = null; sensB = 0; angleB = null; if (!avantB) return;
  const a = avantB; avantB = null;
  for (const p of [0, 1, 1.5, 2, 3]) if (Math.abs(e.bouton - p) < .1) Moteur.agir(e, { type: 'bouton', valeur: p });
  if (Math.abs(a.bouton - e.bouton) < .02) return;
  memoriser(a); noter(phrase({ type: 'bouton' }));
}
const reglerBouton = v => { const avant = Math.floor(e.bouton * 8); geste({ type: 'bouton', valeur: v }, false); if (Math.floor(e.bouton * 8) !== avant) Sons.cran(); };
function viser(v) { finBouton(); debutBouton(); vise = v; }
const M = document.querySelector('[data-molette-station]'), angleM = ev => { const r = M.querySelector('circle').getBoundingClientRect(); return Math.atan2(ev.clientY - r.top - r.height / 2, ev.clientX - r.left - r.width / 2); };
M.addEventListener('pointerdown', ev => { ev.preventDefault(); if (enPause) return; M.setPointerCapture(ev.pointerId); finBouton(); debutBouton(); angleB = angleM(ev); });
M.addEventListener('pointermove', ev => { if (angleB === null) return; const a = angleM(ev); let d = a - angleB; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; angleB = a; reglerBouton(e.bouton + d / (Math.PI / 2)); });
for (const f of ['pointerup', 'pointercancel']) M.addEventListener(f, finBouton);
for (const [id, s] of [['moins', -1], ['plus', 1]]) maintenir($(id), () => { finBouton(); debutBouton(); sensB = s; }, finBouton);

// ---------- vue rapprochée
function maintenir(b, debut, fin) {
  b.addEventListener('pointerdown', ev => { ev.preventDefault(); b.focus({ preventScroll: true }); b.setPointerCapture(ev.pointerId); debut(); });
  for (const f of ['pointerup', 'pointercancel', 'blur']) b.addEventListener(f, fin);
  b.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && !ev.repeat) { ev.preventDefault(); debut(); } });
  b.addEventListener('keyup', ev => { if (ev.key === 'Enter' || ev.key === ' ') fin(); });
  b.addEventListener('contextmenu', ev => ev.preventDefault());
}
function ouvrirLoupe(n) {
  const r = Moteur.agir(structuredClone(e), { type: 'tourner', piece: n, delta: 0 }); if (!r.ok) return dire(r.raison);
  const L = SceneRecup.LOUPES[n]; facadeOuverte = false; majFacade();
  loupe = { n, tourner: SceneRecup.dessinLoupe($('tourne'), n), cran: 0 };
  $('loupe-nom').textContent = L.nom; $('gauche').innerHTML = `<span>↺</span>${L.gauche}`; $('droite').innerHTML = `<span>↻</span>${L.droite}`; $('loupe').hidden = false; majLoupe();
}
function fermerLoupe() { lacher(); loupe = null; $('loupe').hidden = true; }
$('fermer').onclick = fermerLoupe;
// tours faits vers la droite depuis la butée de gauche
const tours = n => n in e.vis ? e.vis[n] : n.startsWith('tige') ? e.tige[n.slice(-2)] : (n === 'robinet' ? e.ouv.robinet : 1 - e.ouv[n]) * Moteur.TOURS[n];
function majLoupe() {
  if (!loupe) return;
  const n = loupe.n, t = tours(n), max = Moteur.TOURS[n], bout = t === 0 || t === max, tige = n.startsWith('tige');
  loupe.tourner(t * 360); $('loupe-tours').textContent = `${SceneRecup.virgule(t)} / ${max} tour${max > 1 ? 's' : ''}`;
  $('loupe-fin').textContent = n in e.vis ? (t === max ? 'VISSÉ' : t === 0 ? 'DÉVISSÉ' : '') : !guide() ? (bout ? 'EN BUTÉE' : '')
    : tige ? (t === 0 ? e.verifie[n.slice(-2)] ? 'ARRIÈRE TOUTE' : 'À VÉRIFIER' : t < .4 ? 'PRESQUE' : t <= 1.2 ? 'DÉCOLLÉE' : t < Moteur.TIGE[0] ? '' : t <= Moteur.TIGE[1] ? 'MI-COURSE' : t <= Moteur.TIGE_TROP ? '' : 'TROP VISSÉE') : e.ouv[n] === 0 ? 'FERMÉ' : e.ouv[n] === 1 ? 'OUVERT' : '';
  $('loupe-jauge').style.width = t / max * 100 + '%';
}
// un tour commencé = un seul geste pour Annuler et le journal
let prise = null, angle = null, sens = 0;
function saisir() { if (loupe && !prise && !enPause) prise = { avant: structuredClone(e), n: loupe.n, t: tours(loupe.n) }; }
function lacher() {
  sens = 0; angle = null; if (!prise) return;
  const p = prise; prise = null; const c = p.n.slice(-2), verif = p.n.startsWith('tige') && e.verifie[c] && !p.avant.verifie[c];
  if (Math.abs(tours(p.n) - p.t) < .01 && !verif) return;
  memoriser(p.avant); noter(phrase({ type: 'tourner', piece: p.n }));
  const t = tours(p.n), fini = t === 0 || t === Moteur.TOURS[p.n] || p.n.startsWith('tige') && t >= Moteur.TIGE[0] && t <= Moteur.TIGE[1];
  if (fini && getComputedStyle($('fermer')).display !== 'none') setTimeout(() => { if (loupe && loupe.n === p.n && !prise) fermerLoupe(); }, 650);   // téléphone : la vue se range seule
}
function tourner(delta) {
  if (!loupe || !prise || enPause) return;
  const max = Moteur.TOURS[loupe.n], avant = tours(loupe.n);
  if (!geste({ type: 'tourner', piece: loupe.n, delta }, false)) { lacher(); return; }
  if (!loupe) return;
  const t = tours(loupe.n), cran = Math.floor(t * 12);
  if ((t === 0 || t === max) && t !== avant) Sons.butee(); else if (cran !== loupe.cran) Sons.cran();
  loupe.cran = cran; majLoupe();
}
const T = $('tourne'), angleDe = ev => { const r = T.getBoundingClientRect(); return Math.atan2(ev.clientY - r.top - r.height / 2, ev.clientX - r.left - r.width / 2); };
T.addEventListener('pointerdown', ev => { ev.preventDefault(); T.setPointerCapture(ev.pointerId); saisir(); angle = angleDe(ev); });
T.addEventListener('pointermove', ev => { if (angle === null) return; const a = angleDe(ev); let d = a - angle; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; angle = a; tourner(d / (2 * Math.PI)); });
for (const f of ['pointerup', 'pointercancel']) T.addEventListener(f, lacher);
for (const [id, s] of [['gauche', -1], ['droite', 1]]) maintenir($(id), () => { saisir(); sens = s; }, lacher);
addEventListener('keydown', ev => {
  if (enPause) return;
  if (ev.key === 'Escape') { fermerLoupe(); facadeOuverte = false; majFacade(); }
  if (loupe && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') && !ev.repeat) { ev.preventDefault(); saisir(); sens = ev.key === 'ArrowRight' ? 1 : -1; }
});
addEventListener('keyup', ev => { if (sens && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) lacher(); });
addEventListener('blur', () => { lacher(); finBouton(); });

// ---------- horloge
let dernier = 0, vuTexte = '', tCogne = 0, alarmeVue = null;
const ALARMES = { hp: 'Voyant HP : la station s’est coupée.', bp: 'Voyant BP : la station s’est arrêtée toute seule.' };
function image(ts) {
  requestAnimationFrame(image);
  const dt = Math.min(.1, (ts - dernier) / 1000); dernier = ts; if (!e) return;
  if (!enPause && !e.fini) {
    if (sens) tourner(sens * dt);
    if (sensB) reglerBouton(e.bouton + sensB * dt * .8);
    if (vise !== null) { const d = vise - e.bouton, p = dt * 1.1; if (Math.abs(d) <= p) { reglerBouton(vise); finBouton(); } else reglerBouton(e.bouton + Math.sign(d) * p); }
    const nb = e.erreurs.length; Moteur.avancer(e, dt); suite(nb);
    if (e.cogne && (tCogne -= dt) <= 0) { Sons.butee(); tCogne = .2; }
    if (e.alarme !== alarmeVue) { alarmeVue = e.alarme; if (ALARMES[e.alarme]) { Sons.butee(); annoncer(ALARMES[e.alarme]); noter(ALARMES[e.alarme]); } }
  }
  const k = 1 - Math.exp(-dt * 9);            // les aiguilles ont un peu d'inertie
  for (const [n, v] of [['BP', 'bp'], ['HP', 'hp'], ['station', 'station'], ['sortie', 'sortie']]) lecture[n] += (Moteur.bar(e, v) - lecture[n]) * k;
  const c = guide() ? Moteur.consigne(e) : null, cible = c && !loupe && !(facadeOuverte && !grandEcran() && !surFacade(c.action)) ? cibleDe(c.action) : null;
  scene.maj(e, lecture, guide(), surFacade(c && c.action) && facadeVisible() ? null : surFacade(c && c.action) ? 'station' : cible, tenu);
  facade(e, lecture, surFacade(c && c.action) ? cible : null);
  const l = `<span>BP <b>${SceneRecup.virgule(lecture.BP)}</b> bar</span>${CLIM ? '' : `<span>HP <b>${SceneRecup.virgule(lecture.HP)}</b> bar</span>`}<span>Balance <b>${kg(Moteur.balance(e))}</b></span>`; if ($('lecture').innerHTML !== l) $('lecture').innerHTML = l;
  majLoupe(); afficherConsigne(c);
  const actif = e.marche || e.enService;      // sons.js parle de « clim » et de « circ » : ici, la station qui tourne
  Sons.ambiance({ clim: actif ? 'froid' : 'arret', v: { circ: { air: 0, flu: e.marche ? 9.5 - 5 * (1 - Math.min(1, Moteur.abs(e.v.station) / 5)) : 9.5 } }, pompe: e.pompe, jet: enPause ? 0 : e.jet, fini: e.fini || enPause });
}
const surFacade = a => !!a && ['bouton', 'marche', 'ofp'].includes(a.type);
/** Pièce à montrer pour l'action conseillée. */
function cibleDe(a) {
  if (!a || a.type === 'epi') return null;
  if (a.type === 'bouton') return a.valeur === 0 ? 'k0' : a.valeur === 1.5 ? 'kS' : a.valeur === 3 ? 'k3' : 'k2';
  if (a.type === 'bouteille') return e.bouteille === null ? 'choix' : 'bouteille';
  if (a.type === 'noter' || a.type === 'tare') return 'balance';
  if (a.type === 'bouchon') return { vapeur: 'raccV', liquide: 'raccL' }[a.ou] || a.ou;
  if (a.type === 'filtre') return e.filtre ? 'input' : 'filtre';
  if (a.type === 'jaune' || a.type === 'noir') { const la = { pompe: 'portPompe', input: 'input', vapeur: 'raccV', liquide: 'raccL' }; return la[e[a.type]] || (tenu === a.type ? la[a.vers] : a.type === 'jaune' ? 'boutJ' : 'boutN'); }
  if (a.type === 'tourner' && a.piece.startsWith('rac')) return 'prise' + a.piece.slice(-2);
  return a.piece || a.type;
}
const outilDe = a => !a || surFacade(a) || ['bouteille', 'noter', 'tare', 'fiche'].includes(a.type) ? null : a.type === 'epi' ? a.quoi : a.type === 'bouchon' ? (a.ou.startsWith('prise') ? 'cle' : 'main')
  : a.piece === 'liq' || a.piece === 'gaz' ? 'hex' : a.type === 'tourner' && a.piece.startsWith('tige') ? 'cliquet' : 'main';
function afficherConsigne(c) {
  const texte = c ? c.texte : CLIM ? 'Récupère tout le R32 du climatiseur (0,90 kg), puis pèse et remplis le bloc-notes.' : 'Récupère tout le R134a de la chambre froide (6,00 kg), puis pèse et remplis le bloc-notes.';
  const compteur = c ? c.etape ? `Étape ${c.etape} / ${c.total}` : 'Sécurité' : `Évaluation · ${duree(e.t)}`;
  if (compteur !== $('compteur').textContent) $('compteur').textContent = compteur;
  const appel = c && outilDe(c.action), cle = texte + appel + outil + (c && c.fini); if (cle === vuTexte) return;
  vuTexte = cle; $('consigne').textContent = texte; $('consigne').className = c ? texte.length > 95 ? 'long' : '' : 'eval';
  document.querySelectorAll('[data-outil]').forEach(b => b.classList.toggle('appel', b.dataset.outil === appel && appel !== outil));
  $('termine').classList.toggle('appel', !!(c && c.fini));
}
document.addEventListener('visibilitychange', () => { lacher(); finBouton(); Sons.pause(document.hidden); });

// ---------- départ et bilan
function commencer(mode) {
  e = Moteur.nouvelEtat(INSTALLATION, mode); outil = 'main'; tenu = null; pile = []; vuTexte = ''; aMontrer = []; alarmeVue = null; avantB = null; vise = null; facadeOuverte = false; majFacade();
  lecture = { BP: Moteur.bar(e, 'bp'), HP: Moteur.bar(e, 'hp'), station: Moteur.bar(e, 'station'), sortie: Moteur.bar(e, 'sortie') };
  $('journal').textContent = ''; $('annuler').disabled = true; $('annuler').hidden = !guide(); fermerLoupe(); majOutils(); enPause = false;
}
$('depart').addEventListener('cancel', ev => ev.preventDefault());
$('depart').querySelector('form').onsubmit = () => { Sons.demarrer(); commencer(document.querySelector('input[name=mode]:checked').value); };
$('son').onclick = () => { const m = $('son').getAttribute('aria-pressed') !== 'true'; $('son').setAttribute('aria-pressed', m); $('son').setAttribute('aria-label', m ? 'Remettre le son' : 'Couper le son'); Sons.muet(m); };

// en évaluation, un appui par erreur ne doit pas rendre la copie : on confirme
let sur;
function pasSur() { clearTimeout(sur); sur = null; $('termine').textContent = 'J’ai terminé'; }
$('termine').onclick = () => {
  if (enPause || e.fini) return;
  if (!guide() && !sur) { $('termine').textContent = 'Sûr ? Touche encore pour finir'; sur = setTimeout(pasSur, 3500); return; }
  pasSur(); lacher(); finBouton(); fermerLoupe(); facadeOuverte = false; majFacade(); Moteur.terminer(e); aMontrer = [];
  const n = Moteur.note(e), l = Moteur.retenues(e), ev = !guide(), B = $('bilan'), { avant, apres } = e.masses;
  B.innerHTML = `<h2 id="bilan-titre">Récupérer le fluide ${TITRE}</h2>
    ${ev ? `<p class="note ${n >= 16 ? 'haut' : n >= 10 ? 'moyen' : 'bas'}">${n}<small> / 20</small></p>` : ''}
    <p class="quand">Mode ${ev ? 'évaluation' : 'guidé'} · ${duree(e.t)} min · ${new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}</p>
    ${avant !== null && apres !== null ? `<p class="quand">${kg(apres)} − ${kg(avant)} = <b>${kg(apres - avant)}</b> de ${P.fluide} récupérés, sur ${kg(P.charge)}</p>` : ''}
    ${l.length ? `<ul>${l.map(x => { const E = Moteur.ERREURS[x.code]; return `<li><b>${E.titre}${ev ? `<em>−${E.points}</em>` : ''}</b>${E.texte}</li>`; }).join('')}</ul>`
      : `<p class="bravo">${ev ? 'Méthode respectée du début à la fin.' : 'Aucune erreur. Essaie maintenant en mode évaluation.'}</p>`}
    <div class="deux"><button type="button" data-suite="choix">Changer de mode</button><button type="button" data-suite="refaire">Recommencer</button></div>
    <div class="liens"><a href="${FICHE}">Revoir la vidéo</a><a href="../simulateur-recuperation-${CLIM ? 'rotalock' : 'clim'}/">L’autre simulateur : ${CLIM ? 'la chambre froide' : 'le climatiseur'}</a><a href="../">Accueil du site</a></div>`;
  B.showModal(); B.scrollTop = 0; if (!l.length) Sons.bravo();
};
$('bilan').addEventListener('cancel', ev => ev.preventDefault());
$('bilan').onclick = ev => { const s = ev.target.dataset.suite; if (!s) return; $('bilan').close(); if (s === 'refaire') commencer(e.mode); else { enPause = true; $('depart').showModal(); } };

e = Moteur.nouvelEtat(INSTALLATION, 'guide'); outil = 'main'; $('depart').showModal(); requestAnimationFrame(image);
})();
