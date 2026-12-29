// Page du simulateur Rotalock : outils, gestes, consignes, bilan. Les règles sont dans moteur.js, le dessin dans scene.js.
(() => {
const $ = id => document.getElementById(id);
const trait = d => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const OUTILS = [
  { id: 'gants', nom: 'Gants', epi: true, ico: trait('<path d="M10 28V18l-4-5c-1-2 1-4 3-2l3 3V5.500c0-2 3-2 3 0V13 4c0-2 3-2 3 0v9-7.500c0-2 3-2 3 0V14v-5c0-2 3-2 3 0v11l-2 8z" class="plein-epi"/><path d="M10 24h12"/>') },
  { id: 'lunettes', nom: 'Lunettes', epi: true, ico: trait('<path d="M3 13q13-5 26 0v5q0 5-6 5-5 0-6-4h-2q-1 4-6 4-6 0-6-5z" class="plein-epi"/><path d="M8 17l3-3M20 17l3-3"/>') },
  { id: 'main', nom: 'Main', ico: trait('<path d="M10 28V18l-4-5c-1-2 1-4 3-2l3 3V5.500c0-2 3-2 3 0V13 4c0-2 3-2 3 0v9-7.500c0-2 3-2 3 0V14v-5c0-2 3-2 3 0v11l-2 8z"/>') },
  { id: 'cle', nom: 'Clé', ico: trait('<path d="M21 4a7 7 0 0 0-8 9L4 22a3.500 3.500 0 0 0 5 6l10-9a7 7 0 0 0 9-8l-5 4-4-1-1-4z"/>') },
  { id: 'cliquet', nom: 'Cliquet', ico: trait('<path d="M12 20 25 7" stroke-width="6"/><circle cx="10" cy="22" r="6.500"/><path d="M8 20h4v4H8z" fill="currentColor"/>') },
  { id: 'tournevis', nom: 'Tournevis', ico: trait('<path d="M18 14 27 5" stroke-width="7"/><path d="M17 15 6 26l-2 2"/>') },
  { id: 'detecteur', nom: 'Détecteur', ico: trait('<rect x="4" y="13" width="11" height="16" rx="3"/><path d="M7 17h5M9.500 13V9q0-4 5-4h4q4 0 6 5l2 5"/><circle cx="26.500" cy="17" r="2" fill="currentColor"/><path d="M8 23h.1M11 23h.1"/>') },
];
const NOMS = { volBP: 'Volant BP', volHP: 'Volant HP', vBP: 'Vanne du flexible BP', vHP: 'Vanne du flexible HP', vJ: 'Vanne du flexible jaune', tigeBP: 'Tige BP', tigeHP: 'Tige HP', priseBP: 'Prise BP', priseHP: 'Prise HP',
  boutBP: 'Bout du flexible bleu', boutHP: 'Bout du flexible rouge', raccBP: 'Flexible bleu', raccHP: 'Flexible rouge', jaune: 'Bout du flexible jaune', pompe: 'Interrupteur de la pompe à vide', contacteur: 'Contacteur du compresseur' };
const LIEU = { BP: 'l’aspiration du compresseur', HP: 'la bouteille de stockage' };
const FICHES = { pose: ['../manifold-rotalock/', 'Revoir la vidéo de la pose'], depose: ['../debranchement-rotalock/', 'Revoir la vidéo de la dépose'] };

let e, outil, pile, tenu = null, loupe = null, enPause = true, lecture = { BP: 0, HP: 0 };
const guide = () => e.mode === 'guide';
const scene = SceneRotalock.creerScene($('dessin')), cadrans = SceneRotalock.creerCadrans($('cadrans').firstElementChild);

// ---------- outils
$('outils').innerHTML = OUTILS.map(o => `<button type="button" data-outil="${o.id}" class="${o.epi ? 'epi' : ''}" aria-pressed="false">${o.ico}${o.nom}</button>`).join('');
$('outils').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const o = OUTILS.find(x => x.id === b.dataset.outil);
  if (o.epi) { geste({ type: 'epi', quoi: o.id }); return; }
  outil = o.id; tenu = null; Sons.clic(); majOutils();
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
  g.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    ev.preventDefault(); if (ev.repeat) return;
    if (n === 'contacteur' && outil === 'tournevis') forcer(); else toucher(n);
  });
  if (n === 'contacteur') g.addEventListener('pointerdown', ev => { if (outil === 'tournevis') { ev.preventDefault(); forcer(); } });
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
// contacteur : il reste enfoncé tant que l'élève appuie avec le tournevis
const forcer = () => geste({ type: 'forcer', on: true });
for (const f of ['pointerup', 'pointercancel']) addEventListener(f, () => { if (e && e.force) lacher(); });
$('dessin').addEventListener('contextmenu', ev => ev.preventDefault());

/** Ce que fait l'outil choisi sur la pièce touchée. */
function toucher(n) {
  if (enPause || e.fini) return;
  const c = n.slice(-2), tige = n.startsWith('tige'), prise = n.startsWith('prise');
  if (outil === 'main') {
    if (n === 'vBP' || n === 'vHP' || n === 'vJ') return geste({ type: 'quart', piece: n });
    if (n === 'jaune' || n === 'pompe') return geste({ type: n });
    if (n === 'volBP' || n === 'volHP') return ouvrirLoupe(n);
    if (tige) return geste({ type: 'bouchon', ou: n });
    if (n === 'contacteur') return dire('Jamais à la main : prends le tournevis isolé.');
    if (n.startsWith('bout')) { tenu = tenu === c ? null : c; Sons.clic(); if (tenu) annoncer(`${NOMS['racc' + c]} en main : touche la prise où le poser.`); return; }
    const flex = Moteur.flexibleSur(e, c);
    if (flex) return ouvrirLoupe('racc' + flex);
    if (e.bouchons[n]) return dire('Le bouchon est serré : prends la clé.');
    if (!tenu) return dire('Prends d’abord un flexible : touche son bout.');
    const f = tenu;
    if (geste({ type: 'poser', flex: f, ou: c })) { tenu = null; $('message').className = ''; ouvrirLoupe('racc' + f); }
    return;
  }
  if (outil === 'cle') return prise ? geste({ type: 'bouchon', ou: n }) : dire('La clé sert aux bouchons des prises de service.');
  if (outil === 'cliquet') return !tige ? dire('La clé à cliquet sert aux tiges des Rotalock.') : e.bouchons[n] ? dire('Retire d’abord le bouchon plastique de la tige, à la main.') : ouvrirLoupe(n);
  if (outil === 'tournevis') return n === 'contacteur' ? null : dire('Le tournevis isolé sert à forcer le contacteur.');
  if (!tige && !prise) return dire('Passe le détecteur sur les bouchons des prises et des tiges.');
  if (geste({ type: 'detecter', ou: n })) { Sons.detecteur(); annoncer(`${NOMS[n]} : bip lent, pas de fuite.`); }
}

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
  const etat = (v, n) => (v === 0 ? 'fermé' : v === 1 ? 'ouvert' : 'à moitié ouvert') + (/^Vanne/.test(NOMS[n]) ? 'e' : '');
  switch (a.type) {
    case 'epi': return a.quoi === 'gants' ? `Gants ${e.gants ? 'mis' : 'retirés'}` : `Lunettes ${e.lunettes ? 'mises' : 'retirées'}`;
    case 'quart': return `${NOMS[a.piece]} : ${etat(e.ouv[a.piece], a.piece)}`;
    case 'tourner':
      if (a.piece.startsWith('racc')) return `${NOMS[a.piece]} : ${e.monte[a.piece.slice(-2)] ? 'vissé' : e.sur[a.piece.slice(-2)] ? 'à moitié vissé' : 'débranché'}`;
      if (a.piece.startsWith('tige')) { const t = e.tige[a.piece.slice(-2)]; return `${NOMS[a.piece]} : ${t === 0 ? 'en arrière toute' : t === Moteur.AVANT ? 'vissée à fond, siège avant' : `décollée de ${t.toFixed(1).replace('.', ',')} tour${t >= 2 ? 's' : ''}`}`; }
      return `${NOMS[a.piece]} : ${etat(e.ouv[a.piece], a.piece)}`;
    case 'poser': return `${NOMS['racc' + a.flex]} posé sur ${LIEU[a.ou]}`;
    case 'bouchon': return `Bouchon (${NOMS[a.ou].replace(/^./, x => x.toLowerCase())}) : ${e.bouchons[a.ou] ? 'remis' : 'retiré'}`;
    case 'forcer': return 'Contacteur forcé au tournevis';
    case 'suite': return 'Pose terminée, on passe à la dépose';
    case 'jaune': return `Flexible jaune : ${e.jauneBranche ? 'branché sur la pompe' : 'débranché'}`;
    case 'pompe': return `Pompe à vide : ${e.pompe ? 'en marche' : 'arrêtée'}`;
    case 'detecter': return `Détecteur : ${NOMS[a.ou].replace(/^./, x => x.toLowerCase())}`;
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
  e = pile.pop(); tenu = null; $('annuler').disabled = !pile.length; fermerLoupe(); majOutils(); noter('Dernier geste annulé');
}
$('annuler').onclick = () => { if (!enPause) annuler(); };
$('erreur-continuer').onclick = () => $('erreur').close();
$('erreur-annuler').onclick = () => { annuler(); $('erreur').close(); };
$('erreur').onclose = () => { enPause = false; };

let minuteur;
function annoncer(texte, alerte) {
  const m = $('message'); m.textContent = texte; m.className = 'on' + (alerte ? ' alerte' : '');
  clearTimeout(minuteur); minuteur = setTimeout(() => { m.className = alerte ? 'alerte' : ''; }, 2600);
}
const dire = raison => { Sons.butee(); annoncer(guide() ? raison : 'Impossible pour l’instant, ou pas avec cet outil.'); return false; };

// ---------- vue rapprochée
function ouvrirLoupe(n) {
  const L = SceneRotalock.LOUPES[n], tige = n.startsWith('tige');
  loupe = { n, tourner: SceneRotalock.dessinLoupe($('tourne'), n), coupe: tige && guide() ? SceneRotalock.dessinCoupe($('coupe'), n.slice(-2)) : null, cran: 0, bute: false };
  $('loupe-nom').textContent = L.nom;
  $('gauche').innerHTML = `<span>↺</span>${L.gauche}`; $('droite').innerHTML = `<span>↻</span>${L.droite}`;
  $('coupe').toggleAttribute('hidden', !loupe.coupe); $('loupe').hidden = false; majLoupe();
}
function fermerLoupe() { lacher(); loupe = null; $('loupe').hidden = true; }
$('fermer').onclick = fermerLoupe;
// tours faits vers la droite depuis la butée de gauche
const tours = n => n.startsWith('vol') ? (1 - e.ouv[n]) * Moteur.TOURS[n] : (n.startsWith('tige') ? e.tige : e.vis)[n.slice(-2)];
function majLoupe() {
  if (!loupe) return;
  const n = loupe.n, t = tours(n), max = Moteur.TOURS[n], bout = t === 0 || t === max;
  loupe.tourner(t * 360); if (loupe.coupe) loupe.coupe(t, max);
  $('loupe-tours').textContent = `${t.toFixed(1).replace('.', ',')} / ${max} tour${max > 1 ? 's' : ''}`;
  $('loupe-fin').textContent = n.startsWith('racc') ? (t === max ? 'VISSÉ' : t === 0 ? 'POSÉ' : '') : !guide() ? (bout ? 'EN BUTÉE' : '')
    : n.startsWith('vol') ? (t === max ? 'FERMÉ' : t === 0 ? 'OUVERT' : '') : t === 0 ? 'ARRIÈRE TOUTE' : t === max ? 'SIÈGE AVANT' : t < .5 ? 'PRESQUE' : t <= 1.2 ? 'DÉCOLLÉE' : t < 2 ? '' : t <= 3 ? 'MI-COURSE' : t <= 4 ? '' : 'TROP VISSÉE';
  $('loupe-jauge').style.width = t / max * 100 + '%';
}
// un tour commencé = un seul geste pour Annuler et le journal
let prise = null;
function saisir() { if (loupe && !prise && !enPause) prise = { avant: structuredClone(e), n: loupe.n, t: tours(loupe.n) }; }
function lacher() {
  sens = 0; angle = null;
  if (e && e.force) { Moteur.agir(e, { type: 'forcer', on: false }); noter(`Contacteur relâché à ${Moteur.bar(e, 'bp').toFixed(2).replace('.', ',').replace('-', '−')} bar`); }
  if (!prise) return;
  const p = prise; prise = null;
  // tige déjà en butée arrière : la vérification compte comme un geste
  const verif = p.n.startsWith('tige') && e.verifie[p.n.slice(-2)] && !p.avant.verifie[p.n.slice(-2)];
  if (Math.abs(tours(p.n) - p.t) < .01 && !verif) { if (loupe && p.n.startsWith('racc') && !e.sur[p.n.slice(-2)]) fermerLoupe(); return; }
  memoriser(p.avant); noter(phrase({ type: 'tourner', piece: p.n }));
  const t = tours(p.n);
  if ((t === 0 || t === Moteur.TOURS[p.n]) && getComputedStyle($('fermer')).display !== 'none')   // téléphone : la vue se range seule en butée
    setTimeout(() => { if (loupe && loupe.n === p.n && !prise) fermerLoupe(); }, 650);
}
function tourner(delta) {
  if (!loupe || !prise || enPause) return;
  const max = Moteur.TOURS[loupe.n], avant = tours(loupe.n);
  if (!geste({ type: 'tourner', piece: loupe.n, delta }, false)) { lacher(); return; }
  if (!loupe) return;
  if (loupe.n.startsWith('racc') && !e.sur[loupe.n.slice(-2)]) { Sons.butee(); lacher(); fermerLoupe(); return; }   // dévissé : le flexible pend dans l'air
  const t = tours(loupe.n), cran = Math.floor(t * 12);
  if ((t === 0 || t === max) && t !== avant) Sons.butee(); else if (cran !== loupe.cran) Sons.cran();
  loupe.cran = cran; majLoupe();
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
addEventListener('keyup', ev => { if (sens && ['ArrowRight', 'ArrowLeft', 'Enter', ' '].includes(ev.key)) lacher(); else if (e && e.force && ['Enter', ' '].includes(ev.key)) lacher(); });
addEventListener('blur', lacher);

// ---------- horloge
let dernier = 0, vuTexte = '', petitVu = false;
function image(ts) {
  requestAnimationFrame(image);
  const dt = Math.min(.1, (ts - dernier) / 1000); dernier = ts;
  if (!e) return;
  if (!enPause && !e.fini) {
    if (sens) tourner(sens * dt);
    const nb = e.erreurs.length; Moteur.avancer(e, dt); suite(nb);
    const petit = e.petit && e.jet > 0; if (petit && !petitVu && guide()) annoncer('Petite fuite inévitable : le fluide piégé entre les deux vannes.'); petitVu = petit;
  }
  const k = 1 - Math.exp(-dt * 9);            // l'aiguille a un peu d'inertie
  lecture.BP += (Moteur.bar(e, 'bp') - lecture.BP) * k; lecture.HP += (Moteur.bar(e, 'hp') - lecture.HP) * k;
  const c = guide() ? Moteur.consigne(e) : null;
  scene.maj(e, lecture, guide(), c && !loupe ? cibleDe(c.action) : null, tenu); cadrans(lecture); majLoupe(); afficherConsigne(c);
  // sons.js parle de « clim » et de « circ » : ici, le compresseur et la BP
  Sons.ambiance({ clim: Moteur.marche(e) ? 'froid' : 'arret', v: { circ: { air: 0, flu: 6 + Moteur.abs(e.v.circBP) } }, pompe: e.pompe, jet: enPause ? 0 : e.jet * (e.petit ? .4 : 1), fini: e.fini });
}
const cibleDe = a => {
  if (!a || a.type === 'epi' || a.type === 'suite') return null;
  if (a.type === 'forcer') return a.on ? 'contacteur' : null;
  if (a.type === 'poser') return tenu === a.flex ? 'prise' + a.ou : 'bout' + a.flex;
  if (a.piece && a.piece.startsWith('racc')) return 'prise' + e.sur[a.piece.slice(-2)];
  return a.piece || a.ou || a.type;
};
const outilDe = a => !a ? null : a.type === 'epi' ? a.quoi : a.type === 'detecter' ? 'detecteur' : a.type === 'forcer' ? 'tournevis'
  : a.type === 'bouchon' ? (a.ou.startsWith('prise') ? 'cle' : 'main') : a.type === 'tourner' && a.piece.startsWith('tige') ? 'cliquet' : a.type === 'suite' ? null : 'main';
function afficherConsigne(c) {
  const quoi = e.phase === 'pose' ? 'Pose' : 'Dépose';
  const texte = c ? c.texte : e.phase === 'depose' ? 'L’installation tourne, les manos sont branchés. Dépose le manifold sans perdre de fluide.'
    : `L’installation est en marche. Pose le manifold sur les deux Rotalock et lis la BP et la HP${e.exercice === 'tout' ? ', puis touche « Déposer »' : ''}.`;
  $('suite').hidden = !(e.exercice === 'tout' && e.phase === 'pose');
  const compteur = c ? c.etape ? `${quoi} · étape ${c.etape} / ${c.total}` : `${quoi} · sécurité` : `${quoi} · ${duree(e.t)}`;
  if (compteur !== $('compteur').textContent) $('compteur').textContent = compteur;
  const appel = c && outilDe(c.action), cle = texte + appel + outil + (c && c.fini);
  if (cle === vuTexte) return;
  vuTexte = cle; $('consigne').textContent = texte; $('consigne').className = c ? '' : 'eval';
  document.querySelectorAll('[data-outil]').forEach(b => b.classList.toggle('appel', b.dataset.outil === appel && appel !== outil));
  $('termine').classList.toggle('appel', !!(c && c.fini)); $('suite').classList.toggle('appel', !!(appel === null && c && c.action && c.action.type === 'suite'));
}
document.addEventListener('visibilitychange', () => { lacher(); Sons.pause(document.hidden); });

// ---------- départ et bilan
function commencer(exercice, mode) {
  e = Moteur.nouvelEtat(exercice, mode); outil = 'main'; tenu = null; pile = []; vuTexte = '';
  lecture = { BP: Moteur.bar(e, 'bp'), HP: Moteur.bar(e, 'hp') };
  $('journal').textContent = ''; $('annuler').disabled = true; $('annuler').hidden = !guide();
  fermerLoupe(); majOutils(); enPause = false;
}
$('suite').onclick = () => { if (geste({ type: 'suite' })) { fermerLoupe(); annoncer('Pose terminée : on débranche maintenant.'); } };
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
  const nom = { pose: 'Pose sur vannes Rotalock', depose: 'Dépose sur vannes Rotalock', tout: 'Pose et dépose sur Rotalock' }[e.exercice];
  const quand = new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
  const fiches = e.exercice === 'tout' ? [FICHES.pose, FICHES.depose] : [FICHES[e.exercice]];
  B.innerHTML = `<h2 id="bilan-titre">${nom}</h2>
    ${ev ? `<p class="note ${n >= 16 ? 'haut' : n >= 10 ? 'moyen' : 'bas'}">${n}<small> / 20</small></p>` : ''}
    <p class="quand">Mode ${ev ? 'évaluation' : 'guidé'} · ${duree(e.t)} min · ${quand}</p>
    ${l.length ? `<ul>${l.map(x => { const E = Moteur.ERREURS[x.code]; return `<li><b>${E.titre}${ev ? `<em>−${E.points}</em>` : ''}</b>${E.texte}</li>`; }).join('')}</ul>`
      : `<p class="bravo">${ev ? 'Méthode respectée du début à la fin.' : 'Aucune erreur. Essaie maintenant en mode évaluation.'}</p>`}
    <div class="deux"><button type="button" data-suite="choix">Changer d’exercice</button><button type="button" data-suite="refaire">Recommencer</button></div>
    <div class="liens">${fiches.map(f => `<a href="${f[0]}">${f[1]}</a>`).join('')}<a href="../">Accueil du site</a></div>`;
  B.showModal(); B.scrollTop = 0; if (!l.length) Sons.bravo();
};
$('bilan').addEventListener('cancel', ev => ev.preventDefault());
$('bilan').onclick = ev => {
  const s = ev.target.dataset.suite; if (!s) return;
  $('bilan').close(); if (s === 'refaire') commencer(e.exercice, e.mode); else { enPause = true; $('depart').showModal(); }
};

const voulu = new URLSearchParams(location.search).get('exercice');     // lien direct : ?exercice=depose
const radio = [...document.querySelectorAll('input[name=exercice]')].find(r => r.value === voulu); if (radio) radio.checked = true;
e = Moteur.nouvelEtat(choisi('exercice'), 'guide'); outil = 'main'; pile = [];
$('depart').showModal();
requestAnimationFrame(image);
})();
