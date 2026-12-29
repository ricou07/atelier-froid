// Page du simulateur de mise en service : outils, gestes, consignes, bilan. Les règles sont dans moteur.js, le dessin dans scene.js.
(() => {
const $ = id => document.getElementById(id);
const trait = d => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const OUTILS = [
  { id: 'gants', nom: 'Gants', epi: true, ico: trait('<path d="M10 28V18l-4-5c-1-2 1-4 3-2l3 3V5.500c0-2 3-2 3 0V13 4c0-2 3-2 3 0v9-7.500c0-2 3-2 3 0V14v-5c0-2 3-2 3 0v11l-2 8z" class="plein-epi"/><path d="M10 24h12"/>') },
  { id: 'lunettes', nom: 'Lunettes', epi: true, ico: trait('<path d="M3 13q13-5 26 0v5q0 5-6 5-5 0-6-4h-2q-1 4-6 4-6 0-6-5z" class="plein-epi"/><path d="M8 17l3-3M20 17l3-3"/>') },
  { id: 'main', nom: 'Main', ico: trait('<path d="M10 28V18l-4-5c-1-2 1-4 3-2l3 3V5.500c0-2 3-2 3 0V13 4c0-2 3-2 3 0v9-7.500c0-2 3-2 3 0V14v-5c0-2 3-2 3 0v11l-2 8z"/>') },
  { id: 'dynamo', nom: 'Clé dynamo.', ico: trait('<circle cx="9" cy="9" r="6"/><path d="m13.500 13.500 14 14" stroke-width="5"/><path d="M9 6v3l2 1.500"/>') },
  { id: 'cle', nom: 'Clé', ico: trait('<path d="M21 4a7 7 0 0 0-8 9L4 22a3.500 3.500 0 0 0 5 6l10-9a7 7 0 0 0 9-8l-5 4-4-1-1-4z"/>') },
  { id: 'hex', nom: '6 pans', ico: trait('<path d="M9 28V9q0-4 4-4h14" stroke-width="5"/><path d="M9 28V9q0-4 4-4h14" stroke="#163048" stroke-width="1"/>') },
  { id: 'savon', nom: 'Eau savon.', ico: trait('<rect x="6" y="12" width="11" height="17" rx="3"/><path d="M8 12V9h7v3M11.500 9V5h4"/><circle cx="21" cy="5" r="1.800"/><circle cx="26" cy="9" r="2.500"/><circle cx="21" cy="12" r="1.500"/>') },
  { id: 'chiffon', nom: 'Chiffon', ico: trait('<path d="M4 9q6-5 12-1t12-1q-3 9 0 18-6 4-12 0t-12 1q3-9 0-17z"/><path d="M11 12q2 5 0 9M20 12q-2 5 0 9"/>') },
  { id: 'detecteur', nom: 'Détecteur', ico: trait('<rect x="4" y="13" width="11" height="16" rx="3"/><path d="M7 17h5M9.500 13V9q0-4 5-4h4q4 0 6 5l2 5"/><circle cx="26.500" cy="17" r="2" fill="currentColor"/><path d="M8 23h.1M11 23h.1"/>') },
  { id: 'mesures', nom: 'Mesures', ico: trait('<path d="M12 18V7a3 3 0 0 1 6 0v11a6 6 0 1 1-6 0z"/><path d="M15 11v11M22 8h4M22 13h3"/>') },
];
const NOMS = { volBP: 'Volant BP', volHP: 'Volant HP', vHP: 'Vanne du flexible HP', vJ: 'Vanne du flexible jaune', vP: 'Vanne de la pompe', bouteille: 'Bouteille d’azote', robinet: 'Robinet du connecteur', connecteur: 'Connecteur rapide', liq: 'Vanne liquide', gaz: 'Vanne gaz', prise: 'Prise de pression', jaune: 'Bout du flexible jaune', pompe: 'Interrupteur de la pompe à vide', vacuo: 'Vacuomètre', detente: 'Manodétendeur', sortieN2: 'Sortie d’azote',
  iL: 'Petit écrou, unité intérieure', iG: 'Gros écrou, unité intérieure', eL: 'Petit écrou, unité extérieure', eG: 'Gros écrou, unité extérieure', clim: 'Télécommande', disj: 'Disjoncteur', cable: 'Câble électrique', ue: 'Unité extérieure', ui: 'Unité intérieure', mano: 'Manomètre BP', reglette: 'Réglette pression-température R32', docs: 'Documents' };
const FICHES = [['../mise-en-service-clim/', 'Revoir la vidéo de la mise en service'], ['../simulateur-manometres/', 'S’entraîner aux manomètres']];
// valeurs relevées climatiseur en marche (R32, mode froid)
const MESURES = {
  mano: ['bp', 'BP : 8,5 bar, soit 5 °C d’évaporation. Correct.'], eG: ['surchauffe', 'Tube gaz 11 °C, évaporation 5 °C : surchauffe 6 K. Correct.'],
  ue: ['sousRef', 'Condensation 45 °C, sortie condenseur 40 °C : sous-refroidissement 5 K. Correct.'], ui: ['soufflage', 'Reprise 25 °C, soufflage 12 °C : écart 13 K. Correct.'], cable: ['intensite', 'Intensité 3,9 A, en dessous de la plaque signalétique. Correct.'],
};

let e, outil, pile, vues, loupe = null, enPause = true, lecture = { BP: 0, HP: 0 };
const guide = () => e.mode === 'guide';
const scene = SceneMES.creerScene($('dessin')), cadrans = SceneMES.creerCadrans($('cadrans').firstElementChild);

// ---------- outils
$('outils').innerHTML = OUTILS.map(o => `<button type="button" data-outil="${o.id}" class="${o.epi ? 'epi' : ''}" aria-pressed="false">${o.ico}${o.nom}</button>`).join('');
$('outils').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const o = OUTILS.find(x => x.id === b.dataset.outil);
  if (o.epi) { geste({ type: 'epi', quoi: o.id }); return; }
  outil = o.id; Sons.clic(); majOutils();
};
function majOutils() {
  document.querySelectorAll('[data-outil]').forEach(b => {
    const id = b.dataset.outil; b.setAttribute('aria-pressed', id === 'gants' || id === 'lunettes' ? e[id] : id === outil);
  });
}

// ---------- pièces du dessin
document.querySelectorAll('#dessin .piece').forEach(g => {
  const n = g.dataset.piece; g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', NOMS[n]);
  g.addEventListener('click', () => toucher(n));
  g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toucher(n); } });
});
// petit écran : un appui juste à côté d'une pièce compte pour la plus proche
$('dessin').addEventListener('click', ev => {
  if (ev.target.closest('.piece')) return;
  let mieux = null, dist = 16;
  document.querySelectorAll('#dessin .piece').forEach(g => {
    if (getComputedStyle(g).pointerEvents === 'none') return;
    const r = g.querySelector('.zone').getBoundingClientRect();
    const d = Math.hypot(Math.max(r.left - ev.clientX, 0, ev.clientX - r.right), Math.max(r.top - ev.clientY, 0, ev.clientY - r.bottom));
    if (d < dist) { dist = d; mieux = g.dataset.piece; }
  });
  if (mieux) toucher(mieux);
});
const TOURNE = { main: ['volBP', 'volHP', 'robinet', 'connecteur', 'detente'], hex: ['liq', 'gaz'], dynamo: Moteur.RACCORDS };
const QUART = ['vHP', 'vJ', 'vP', 'bouteille'], BOUCHONS = ['prise', 'liq', 'gaz'];

/** Ce que fait l'outil choisi sur la pièce touchée. */
function toucher(n) {
  if (enPause || e.fini) return;
  if (n === 'reglette') return ouvrirReglette();
  if (n === 'docs') return ouvrirDocs();
  switch (outil) {
    case 'main':
      if (QUART.includes(n)) return geste({ type: 'quart', piece: n });
      if (n === 'pompe' || n === 'clim' || n === 'disj' || n === 'cable') return geste({ type: n });
      if (n === 'vacuo' && !e.vacuo) return geste({ type: 'vacuo' });
      if (n === 'jaune') return e.jaune ? geste({ type: 'jaune' }) : dire('Touche l’appareil où brancher le flexible jaune.');
      if (n === 'sortieN2' || n === 'vacuo') { const vers = n === 'vacuo' ? 'pompe' : 'azote'; return geste(e.jaune === vers ? { type: 'jaune' } : { type: 'jaune', vers }); }
      if (n === 'prise') return e.bouchons.prise ? dire('Le bouchon est serré : prends la clé.') : ouvrirLoupe('connecteur');
      if (n === 'liq' || n === 'gaz') return dire(e.bouchons[n] ? 'Le bouchon est serré : prends la clé.' : 'Cette vanne se tourne avec la clé 6 pans.');
      if (n in e.serre) return dire('Un écrou flare se serre à la clé dynamométrique.');
      if (n === 'ui' || n === 'ue' || n === 'mano') return annoncer(NOMS[n]);
      break;
    case 'cle': return BOUCHONS.includes(n) ? geste({ type: 'bouchon', ou: n }) : dire(n in e.serre ? 'Pas avec cette clé : prends la clé dynamométrique.' : 'La clé sert aux bouchons du climatiseur.');
    case 'dynamo': if (!(n in e.serre)) return dire('La clé dynamométrique sert aux 4 écrous flare.'); break;
    case 'hex': if (!TOURNE.hex.includes(n)) return dire('La clé 6 pans sert aux vannes du climatiseur.'); break;
    case 'savon':
      if (!(n in e.serre)) return dire('Pulvérise l’eau savonneuse sur les 4 écrous flare.');
      if (geste({ type: 'savon', ou: n })) annoncer(e.bulles[n] ? 'Des bulles se forment !' : Moteur.bar(e, 'circ') > 1 ? 'Pas de bulles.' : 'Rien : il n’y a pas de pression.', e.bulles[n]);
      return;
    case 'chiffon':
      if (n in e.serre) return geste({ type: 'essuyer', ou: n });
      return n === 'jaune' || n === 'vJ' ? geste({ type: 'chiffon' }) : dire('Le chiffon sert à essuyer les écrous et à dégazer l’azote au bout du flexible jaune.');
    case 'detecteur':
      if (!(n in e.serre) && !BOUCHONS.includes(n)) return dire('Passe le détecteur sur les écrous flare, la prise de pression et les vannes.');
      if (geste({ type: 'detecter', ou: n })) { Sons.detecteur(); annoncer(`${NOMS[n]} : bip lent, pas de fuite.`); }
      return;
    case 'mesures':
      if (!MESURES[n]) return dire('Mesure sur le manomètre BP, le gros tube, les deux unités ou le câble électrique.');
      if (geste({ type: 'mesurer', quoi: MESURES[n][0] })) annoncer(MESURES[n][1], false, 5000);
      return;
  }
  if (TOURNE[outil] && TOURNE[outil].includes(n)) {
    // refusé d'avance (bouchon en place) : on l'explique au lieu d'ouvrir la vue
    const r = Moteur.agir(structuredClone(e), { type: 'tourner', piece: n, delta: 0 });
    return r.ok ? ouvrirLoupe(n) : dire(r.raison);
  }
}

// ---------- réglette R32 et documents
$('table').innerHTML = Object.entries(Moteur.REGLETTE).map(([t, p]) => `<li><b>${t} °C</b>${p.toFixed(1).replace('.', ',')} bar</li>`).join('');
function ouvrirReglette() {
  $('formule').innerHTML = `Température de référence : <b>${Moteur.T_REF} °C</b>. ` + (guide()
    ? `ΔT total ${Moteur.DT_TOTAL} K et marge ${Moteur.MARGE} K : ${Moteur.T_REF} + ${Moteur.DT_TOTAL} + ${Moteur.MARGE} = <b>${Moteur.T_REF + Moteur.DT_TOTAL + Moteur.MARGE} °C</b>. Lis la pression en face : c’est la pression d’essai.` : 'À toi de calculer la pression d’essai.');
  enPause = true; $('reglette').showModal();
}
$('reglette').onclose = () => { enPause = false; };
$('choix-docs').innerHTML = Object.entries(Moteur.DOCUMENTS).map(([k, d]) => `<label><input type="checkbox" value="${k}"><span>${d[0]}</span></label>`).join('');
const cases = [...document.querySelectorAll('#choix-docs input')];
function ouvrirDocs() { cases.forEach(c => { c.checked = !!e.docs && e.docs.includes(c.value); }); enPause = true; $('papiers').returnValue = ''; $('papiers').showModal(); }
$('papiers').onclose = () => {
  enPause = false;
  const choix = cases.filter(c => c.checked).map(c => c.value);
  if ($('papiers').returnValue === 'ok' && choix.length) geste({ type: 'docs', choix });
};

// ---------- un geste : on mémorise l'état d'avant, on agit, on commente
function geste(a, memoire = true) {
  if (enPause || e.fini) return false;
  const avant = memoire ? structuredClone(e) : null, nb = e.erreurs.length;
  const r = Moteur.agir(e, a);
  if (!r.ok) { dire(r.raison); return false; }
  if (memoire) { memoriser(avant); Sons.clic(); noter(phrase(a)); }
  suite(nb); majOutils();
  return true;
}
function memoriser(etat) { pile.push(etat); if (pile.length > 80) pile.shift(); $('annuler').disabled = false; }
function phrase(a) {
  const etat = (v, n) => (v === 0 ? 'fermé' : v === 1 ? 'ouvert' : 'à moitié ouvert') + (/^(Vanne|Bouteille)/.test(NOMS[n]) ? 'e' : '');
  switch (a.type) {
    case 'epi': return a.quoi === 'gants' ? `Gants ${e.gants ? 'mis' : 'retirés'}` : `Lunettes ${e.lunettes ? 'mises' : 'retirées'}`;
    case 'quart': return `${NOMS[a.piece]} : ${etat(e.ouv[a.piece], a.piece)}`;
    case 'tourner': if (a.piece === 'detente') return `Manodétendeur réglé à ${Math.round(e.detente * Moteur.BAR_PAR_TOUR)} bar`;
      if (a.piece in e.serre) return `${NOMS[a.piece]} : ${e.serre[a.piece] > Moteur.DECLIC + .15 ? 'trop serré' : e.serre[a.piece] >= Moteur.DECLIC ? 'serré au couple' : 'pas assez serré'}`;
      return a.piece === 'connecteur' ? `Connecteur : ${e.connecteur === 3 ? 'vissé' : e.connecteur === 0 ? 'débranché' : 'à moitié vissé'}` : `${NOMS[a.piece]} : ${etat(e.ouv[a.piece], a.piece)}`;
    case 'bouchon': return `Bouchon (${NOMS[a.ou].toLowerCase()}) : ${e.bouchons[a.ou] ? 'remis' : 'retiré'}`;
    case 'jaune': return `Flexible jaune : ${e.jaune === 'azote' ? 'branché sur l’azote' : e.jaune ? 'branché sur le vacuomètre' : 'débranché'}`;
    case 'vacuo': return 'Vacuomètre monté sur la pompe';
    case 'chiffon': return `Chiffon ${e.chiffon ? 'mis sur le flexible jaune' : 'retiré'}`;
    case 'pompe': return `Pompe à vide : ${e.pompe ? 'en marche' : 'arrêtée'}`;
    case 'cable': return `Câble électrique : ${e.cable ? 'raccordé' : 'débranché'}`;
    case 'disj': return `Disjoncteur ${e.disj ? 'enclenché' : 'coupé'}`;
    case 'clim': return e.clim === 'froid' ? 'Climatiseur en marche, mode froid' : 'Le climatiseur se met en défaut';
    case 'savon': return `Eau savonneuse : ${NOMS[a.ou].toLowerCase()}, ${e.bulles[a.ou] ? 'des bulles' : 'pas de bulles'}`;
    case 'essuyer': return `${NOMS[a.ou]} : essuyé`;
    case 'detecter': return `Détecteur : ${NOMS[a.ou].toLowerCase()}`;
    case 'mesurer': return `Mesure : ${{ bp: 'pression BP', surchauffe: 'surchauffe', sousRef: 'sous-refroidissement', soufflage: 'soufflage', intensite: 'intensité' }[a.quoi]}`;
    case 'docs': return `Documents remplis : ${a.choix.length}`;
  }
}
function noter(texte, faute) {
  const li = document.createElement('li'), t = document.createElement('time');
  t.textContent = duree(e.t); li.append(t, texte); if (faute) li.className = 'faute';
  $('journal').append(li); $('journal').scrollTop = 1e6;
}
const duree = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Nouvelles erreurs depuis le geste ou l'instant d'avant. */
function suite(nb) {
  if (e.erreurs.length <= nb) return;
  const x = Moteur.ERREURS[e.erreurs[e.erreurs.length - 1].code];
  if (!guide()) return;                       // en évaluation, l'élève ne voit que les conséquences
  noter(x.titre, true); Sons.faute(); lacher();
  $('erreur-titre').textContent = x.titre; $('erreur-texte').textContent = x.texte;
  setTimeout(() => { if (!e.fini && !$('erreur').open) { enPause = true; $('erreur').showModal(); } }, e.jet > 0 ? 1100 : 250);
}
function annuler() {
  if (!pile.length) return;
  e = pile.pop(); $('annuler').disabled = !pile.length; fermerLoupe(); majOutils(); noter('Dernier geste annulé');
}
$('annuler').onclick = () => { if (!enPause) annuler(); };
$('erreur-continuer').onclick = () => $('erreur').close();
$('erreur-annuler').onclick = () => { annuler(); $('erreur').close(); };
$('erreur').onclose = () => { enPause = false; };

let minuteur;
function annoncer(texte, alerte, temps = 2600) {
  const m = $('message'); m.textContent = texte; m.className = 'on' + (alerte ? ' alerte' : '');
  clearTimeout(minuteur); minuteur = setTimeout(() => { m.className = alerte ? 'alerte' : ''; }, temps);
}
const dire = raison => { Sons.butee(); annoncer(guide() ? raison : 'Impossible pour l’instant, ou pas avec cet outil.'); return false; };

// ---------- vue rapprochée
function ouvrirLoupe(n) {
  const L = SceneMES.LOUPES[n];
  loupe = { n, tourner: SceneMES.dessinLoupe($('tourne'), n), cran: 0, bute: false };
  $('loupe-nom').textContent = L.nom;
  $('gauche').innerHTML = `<span>↺</span>${L.gauche}`; $('droite').innerHTML = `<span>↻</span>${L.droite}`;
  $('loupe').hidden = false; majLoupe();
}
function fermerLoupe() { lacher(); loupe = null; $('loupe').hidden = true; }
$('fermer').onclick = fermerLoupe;
const tours = n => Moteur.tours(e, n);
function majLoupe() {
  if (!loupe) return;
  const n = loupe.n, t = tours(n), max = Moteur.TOURS[n], v = n in e.ouv ? e.ouv[n] : null, flare = n in e.serre;
  loupe.tourner(t * 360);
  if (flare) {              // couple lu sur la clé : il monte surtout à la fin
    const k = Math.max(0, t - 2);
    $('loupe-tours').textContent = `${Math.round(Moteur.COUPLE[n] * (k * k))} / ${Moteur.COUPLE[n]} N·m`;
    $('loupe-fin').textContent = t > Moteur.DECLIC + .15 ? 'TROP SERRÉ' : t >= Moteur.DECLIC ? 'CLIC ! AU COUPLE' : '';
    $('loupe-jauge').style.width = Math.min(1, t / Moteur.DECLIC) * 100 + '%';
    return;
  }
  if (n === 'detente') { $('loupe-tours').textContent = `${Math.round(t * Moteur.BAR_PAR_TOUR)} bar`; $('loupe-fin').textContent = 'réglage'; $('loupe-jauge').style.width = t / max * 100 + '%'; return; }
  $('loupe-tours').textContent = `${t.toFixed(1).replace('.', ',')} / ${max} tour${max > 1 ? 's' : ''}`;
  $('loupe-fin').textContent = n === 'connecteur' ? (t === max ? 'VISSÉ' : t === 0 ? 'DÉBRANCHÉ' : '') : !guide() ? (t === 0 || t === max ? 'EN BUTÉE' : '') : v === 0 ? 'FERMÉ' : v === 1 ? 'OUVERT' : '';
  $('loupe-jauge').style.width = t / max * 100 + '%';
}
// un tour commencé = un seul geste pour Annuler et le journal
let prise = null;
function saisir() { if (loupe && !prise && !enPause) prise = { avant: structuredClone(e), n: loupe.n, t: tours(loupe.n) }; }
function lacher() {
  sens = 0; angle = null;
  if (!prise) return;
  const p = prise; prise = null;
  if (Math.abs(tours(p.n) - p.t) < .01) return;
  memoriser(p.avant); noter(phrase({ type: 'tourner', piece: p.n }));
  const t = tours(p.n);
  if ((p.n in e.serre ? t === Moteur.DECLIC : p.n !== 'detente' && (t === 0 || t === Moteur.TOURS[p.n])) && getComputedStyle($('fermer')).display !== 'none')   // téléphone : la vue se range seule en butée
    setTimeout(() => { if (loupe && loupe.n === p.n && !prise) fermerLoupe(); }, 650);
}
function tourner(delta) {
  if (!loupe || !prise || enPause) return;
  const max = Moteur.TOURS[loupe.n], avant = tours(loupe.n);
  if (!geste({ type: 'tourner', piece: loupe.n, delta }, false)) { lacher(); return; }
  if (!loupe) return;
  const t = tours(loupe.n), cran = Math.floor(t * 12);
  if ((t === 0 || t === max) && t !== avant) Sons.butee(); else if (cran !== loupe.cran) Sons.cran();
  loupe.cran = cran; majLoupe();
  if (loupe.n in e.serre && t === Moteur.DECLIC && avant < t) { Sons.butee(); setTimeout(Sons.butee, 90); lacher(); }   // le déclic arrête le geste
}
// tourner au doigt ou à la souris
let angle = null, sens = 0;
const T = $('tourne'), angleDe = ev => { const r = T.getBoundingClientRect(); return Math.atan2(ev.clientY - r.top - r.height / 2, ev.clientX - r.left - r.width / 2); };
T.addEventListener('pointerdown', ev => { ev.preventDefault(); T.setPointerCapture(ev.pointerId); saisir(); angle = angleDe(ev); });
T.addEventListener('pointermove', ev => {
  if (angle === null) return;
  const a = angleDe(ev); let d = a - angle; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
  angle = a; tourner(d / (2 * Math.PI));
});
for (const f of ['pointerup', 'pointercancel']) T.addEventListener(f, lacher);
// boutons maintenus et clavier
for (const [id, s] of [['gauche', -1], ['droite', 1]]) {
  const b = $(id);
  b.addEventListener('pointerdown', ev => { ev.preventDefault(); b.focus({ preventScroll: true }); b.setPointerCapture(ev.pointerId); saisir(); sens = s; });
  for (const f of ['pointerup', 'pointercancel']) b.addEventListener(f, lacher);
  b.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && !ev.repeat) { ev.preventDefault(); saisir(); sens = s; } });
  b.addEventListener('blur', lacher);
  b.addEventListener('contextmenu', ev => ev.preventDefault());
}
addEventListener('keydown', ev => {
  if (!loupe || enPause) return;
  if (ev.key === 'Escape') fermerLoupe();
  if ((ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') && !ev.repeat) { ev.preventDefault(); saisir(); sens = ev.key === 'ArrowRight' ? 1 : -1; }
});
addEventListener('keyup', ev => { if (sens && ['ArrowRight', 'ArrowLeft', 'Enter', ' '].includes(ev.key)) lacher(); });
addEventListener('blur', lacher);

// ---------- horloge
let dernier = 0, vuTexte = '';
function image(ts) {
  requestAnimationFrame(image);
  const dt = Math.min(.1, (ts - dernier) / 1000); dernier = ts;
  if (!e) return;
  if (!enPause && !e.fini) {
    if (sens) tourner(sens * dt * (loupe && loupe.n === 'detente' ? .5 : 1));
    const nb = e.erreurs.length; Moteur.avancer(e, dt); suite(nb);
  }
  const k = 1 - Math.exp(-dt * 9);            // l'aiguille a un peu d'inertie
  lecture.BP += (Moteur.bar(e, 'bp') - lecture.BP) * k; lecture.HP += (Moteur.bar(e, 'hp') - lecture.HP) * k;
  const c = guide() ? Moteur.consigne(e) : null;
  scene.maj(e, lecture, guide(), c && !loupe ? cibleDe(c.action) : null); cadrans(lecture, guide()); majLoupe(); afficherConsigne(c); Sons.ambiance(enPause ? { ...e, jet: 0 } : e);
}
const cibleDe = a => !a || a.type === 'epi' ? null : a.type === 'jaune' ? (a.vers === 'azote' ? 'sortieN2' : a.vers ? 'vacuo' : 'jaune') : a.type === 'chiffon' ? 'jaune' : a.type === 'mesurer' ? Object.keys(MESURES).find(k => MESURES[k][0] === a.quoi) : a.piece || a.ou || a.type;
const outilDe = a => !a ? null : a.type === 'epi' ? a.quoi : a.type === 'bouchon' ? 'cle' : a.type === 'detecter' ? 'detecteur' : a.type === 'essuyer' ? 'chiffon' : a.type === 'savon' || a.type === 'chiffon' ? a.type : a.type === 'mesurer' ? 'mesures' : a.type === 'docs' ? outil : a.piece in e.serre ? 'dynamo' : a.piece === 'liq' || a.piece === 'gaz' ? 'hex' : 'main';
function afficherConsigne(c) {
  const texte = c ? c.texte : { vide: 'Raccorde les liaisons, contrôle l’étanchéité, tire au vide et vérifie la remontée. T réf : 31 °C.', service: 'Les liaisons sont sous vide. Libère le fluide, mets en marche, contrôle, débranche les manos et remplis les documents.', tout: 'Fais toute la mise en service, du raccordement aux documents. T réf : 31 °C.' }[e.exercice].replace('31', Moteur.T_REF);
  const compteur = c ? `Étape ${c.etape} / ${c.total}` : `Mise en service · ${duree(e.t)}`;
  if (compteur !== $('compteur').textContent) $('compteur').textContent = compteur;
  const appel = c && outilDe(c.action), cle = texte + appel + outil + (c && c.fini);
  if (cle === vuTexte) return;
  vuTexte = cle; $('consigne').textContent = texte; $('consigne').className = c ? '' : 'eval';
  document.querySelectorAll('[data-outil]').forEach(b => b.classList.toggle('appel', b.dataset.outil === appel && appel !== outil));
  $('termine').classList.toggle('appel', !!(c && c.fini));
}
document.addEventListener('visibilitychange', () => { lacher(); Sons.pause(document.hidden); });

// ---------- départ et bilan
function commencer(exercice, mode) {
  e = Moteur.nouvelEtat(exercice, mode); outil = 'main'; pile = []; vuTexte = '';
  lecture = { BP: Moteur.bar(e, 'bp'), HP: Moteur.bar(e, 'hp') };
  $('journal').textContent = ''; $('annuler').disabled = true; $('annuler').hidden = !guide();
  fermerLoupe(); majOutils(); enPause = false;
}
const choisi = n => document.querySelector(`input[name=${n}]:checked`).value;
$('depart').addEventListener('cancel', ev => ev.preventDefault());
$('depart').querySelector('form').onsubmit = () => { Sons.demarrer(); commencer(choisi('exercice'), choisi('mode')); };
$('son').onclick = () => { const m = $('son').getAttribute('aria-pressed') !== 'true'; $('son').setAttribute('aria-pressed', m); $('son').setAttribute('aria-label', m ? 'Remettre le son' : 'Couper le son'); Sons.muet(m); };

// en évaluation, un appui par erreur ne doit pas rendre la copie : on confirme
let sur;
function pasSur() { clearTimeout(sur); sur = null; $('termine').textContent = 'J’ai terminé'; }
$('termine').onclick = () => {
  if (enPause || e.fini) return;
  if (!guide() && !sur) { $('termine').textContent = 'Sûr ? Touche encore pour finir'; sur = setTimeout(pasSur, 3500); return; }
  pasSur();
  lacher(); fermerLoupe(); Moteur.terminer(e);
  const n = Moteur.note(e), l = Moteur.retenues(e), ev = !guide(), B = $('bilan');
  const nom = { vide: 'Du raccordement au vide', service: 'Du fluide aux documents', tout: 'Mise en service complète' }[e.exercice];
  const quand = new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
  B.innerHTML = `<h2 id="bilan-titre">${nom}</h2>
    ${ev ? `<p class="note ${n >= 16 ? 'haut' : n >= 10 ? 'moyen' : 'bas'}">${n}<small> / 20</small></p>` : ''}
    <p class="quand">Mode ${ev ? 'évaluation' : 'guidé'} · ${duree(e.t)} min · ${quand}</p>
    ${l.length ? `<ul>${l.map(x => { const E = Moteur.ERREURS[x.code]; return `<li><b>${E.titre}${ev ? `<em>−${E.points}</em>` : ''}</b>${E.texte}</li>`; }).join('')}</ul>`
      : `<p class="bravo">${ev ? 'Méthode respectée du début à la fin.' : 'Aucune erreur. Essaie maintenant en mode évaluation.'}</p>`}
    <div class="deux"><button type="button" data-suite="choix">Changer d’exercice</button><button type="button" data-suite="refaire">Recommencer</button></div>
    <div class="liens">${FICHES.map(f => `<a href="${f[0]}">${f[1]}</a>`).join('')}<a href="../">Accueil du site</a></div>`;
  B.showModal(); B.scrollTop = 0; if (!l.length) Sons.bravo();
};
$('bilan').addEventListener('cancel', ev => ev.preventDefault());
$('bilan').onclick = ev => {
  const s = ev.target.dataset.suite; if (!s) return;
  $('bilan').close(); if (s === 'refaire') commencer(e.exercice, e.mode); else { enPause = true; $('depart').showModal(); }
};

const voulu = new URLSearchParams(location.search).get('exercice');     // lien direct : ?exercice=service
const radio = [...document.querySelectorAll('input[name=exercice]')].find(r => r.value === voulu); if (radio) radio.checked = true;
e = Moteur.nouvelEtat(choisi('exercice'), 'guide'); outil = 'main'; pile = [];
$('depart').showModal();
requestAnimationFrame(image);
})();
