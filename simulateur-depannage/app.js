// Page du simulateur de dépannage : outils, mesures, fiches, carnet, bilan. Les règles sont dans moteur.js, le dessin dans scene.js.
(() => {
const $ = id => document.getElementById(id);
const trait = d => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const lettre = s => `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="2" width="22" height="28" rx="5" fill="none" stroke="currentColor" stroke-width="2.4"/><text x="16" y="21" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor">${s}</text></svg>`;
const OUTILS = [
  { id: 'elec', nom: 'EPI élec', epi: true, titre: 'Gants isolants et écran facial', ico: trait('<path class="plein-epi" d="M18 3 7 18h8l-2 11 12-16h-8z"/>') },
  { id: 'froid', nom: 'EPI froid', epi: true, titre: 'Gants et lunettes pour le fluide', ico: trait('<path d="M3 13q13-5 26 0v5q0 5-6 5-5 0-6-4h-2q-1 4-6 4-6 0-6-5z" class="plein-epi"/>') },
  { id: 'P', nom: 'Manos', titre: 'Manifold électronique', ico: trait('<circle cx="16" cy="16" r="12"/><path d="M16 16l6-5M8 20h1M24 20h-1M16 7v1"/>') },
  { id: 'T', nom: 'Thermo', titre: 'Thermomètre de contact et d’ambiance', ico: trait('<path d="M13 18V6a3 3 0 0 1 6 0v12a6 6 0 1 1-6 0z"/><path d="M16 12v10"/>') },
  { id: 'V', nom: 'Volt', titre: 'Voltmètre alternatif', ico: lettre('V') },
  { id: 'ohm', nom: 'Ohm', titre: 'Ohmmètre', ico: lettre('Ω') },
  { id: 'A', nom: 'Pince', titre: 'Pince ampèremétrique', ico: trait('<path d="M12 14a7 7 0 1 1 8 0"/><rect x="10" y="14" width="12" height="15" rx="3"/><path d="M14 19h4"/>') },
  { id: 'W', nom: 'Watt', titre: 'Pince wattmétrique', ico: lettre('W') },
];
const VITESSES = [1, 5, 20];
const fr = (x, d = 1) => (Math.abs(x) < .5 * 10 ** -d ? 0 : x).toFixed(d).replace('.', ',').replace('-', '−');
const typo = s => s.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const duree = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const nomBorne = b => { const [c, r] = b.split(':'); return c[0] === 'X' || c === 'PE' ? `${c} ${r === 'h' ? 'haut' : 'bas'}` : `${c} : ${r.replace('′', ' aval')}`; };
const nomFil = f => `fil ${f.n}, de ${nomBorne(f.a)} à ${nomBorne(f.b)}`;

let e, outil, vue = 'installation', pile = [], enPause = true, vitesse = 1, calcul = null, releves = [], numero = '';
let sonde = { rouge: null, noire: null, pince: null, point: null, suivante: 'rouge' }, points = {}, suivi = null, fiche = null, lecture = { BP: '0,0', HP: '0,0' }, degres = { BP: '- -', HP: '- -' }, colle = false, affiche = null;
const dit = s => Moteur.texte(e, s), manoActif = () => e.manos.BP || !!e.proc;
const guide = () => e.mode === 'guide', electrique = () => ['V', 'ohm', 'W'].includes(outil);
const majI = SceneDepannage.creerInstallation($('v-installation')), majA = SceneDepannage.creerArmoire($('v-armoire'));
Schemas.puissance($('v-puissance')); Schemas.commande($('v-commande'));

// ---------- vues et zoom
// large : sur téléphone, le dessin prend toute la largeur et on le glisse pour voir le bas
const neufCadre = v => ({ z: 1, x: 500, y: 0, large: v !== 'installation' });
const cadres = Object.fromEntries(['installation', 'armoire', 'puissance', 'commande'].map(v => [v, neufCadre(v)]));
function cadrer() {
  const c = cadres[vue], s = $('v-' + vue), r = s.getBoundingClientRect(); if (!r.width) return;
  if (c.large) c.z = r.width < 600 ? Math.max(1, 1.4 * r.width / r.height) : 1;
  const k = Math.max(1000 / r.width, 1400 / r.height) / c.z, w = r.width * k, h = r.height * k;
  const lim = (v, demi, max, plus = 0) => demi * 2 >= max ? max / 2 : Math.max(demi, Math.min(max - demi + plus, v));   // plus : place sous le dessin pour les boutons + et −
  c.x = lim(c.x, w / 2, 1000); c.y = lim(c.y, h / 2, 1400, 100 * k); s.setAttribute('viewBox', `${c.x - w / 2} ${c.y - h / 2} ${w} ${h}`); c.k = k;
}
function voir(v) {
  vue = v; for (const n in cadres) $('v-' + n).toggleAttribute('hidden', n !== v);
  document.querySelectorAll('[data-vue]').forEach(b => b.setAttribute('aria-selected', b.dataset.vue === v));
  cadrer();
}
$('vues').onclick = ev => { const b = ev.target.closest('button'); if (b) { voir(b.dataset.vue); fermerFiche(); } };
function zoomer(f, px, py) {
  const c = cadres[vue], r = $('v-' + vue).getBoundingClientRect(), dx = (px ?? r.width / 2) - r.width / 2, dy = (py ?? r.height / 2) - r.height / 2, k0 = c.k; c.large = false;
  c.z = Math.max(1, Math.min(5, c.z * f)); cadrer(); c.x += dx * (k0 - c.k); c.y += dy * (k0 - c.k); cadrer();
}
$('zoom').onclick = ev => { const b = ev.target.closest('button'); if (b) zoomer(b.dataset.zoom === '1' ? 1.6 : 1 / 1.6); };
$('toile').addEventListener('wheel', ev => { ev.preventDefault(); const r = $('toile').getBoundingClientRect(); zoomer(ev.deltaY < 0 ? 1.2 : 1 / 1.2, ev.clientX - r.left, ev.clientY - r.top); }, { passive: false });
const doigts = new Map(); let glisse = 0, ecart = 0;
$('toile').addEventListener('pointerdown', ev => { if (ev.target.closest('#zoom')) return; if (!doigts.size) glisse = 0; doigts.set(ev.pointerId, [ev.clientX, ev.clientY]); ecart = 0; });
addEventListener('pointermove', ev => {
  const d = doigts.get(ev.pointerId); if (!d) return;
  const c = cadres[vue], dx = ev.clientX - d[0], dy = ev.clientY - d[1]; doigts.set(ev.pointerId, [ev.clientX, ev.clientY]); glisse += Math.hypot(dx, dy);
  if (doigts.size === 1) { if (c.z > 1 && glisse > 6) { c.x -= dx * c.k; c.y -= dy * c.k; cadrer(); } }
  else { const [a, b] = [...doigts.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]), r = $('toile').getBoundingClientRect(); if (ecart) zoomer(n / ecart, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); ecart = n; glisse = 99; }
});
for (const f of ['pointerup', 'pointercancel']) addEventListener(f, ev => { doigts.delete(ev.pointerId); ecart = 0; });
addEventListener('resize', cadrer); new ResizeObserver(cadrer).observe($('toile'));

// ---------- toucher le dessin
const nomPiece = n => n === 'vanneBP' ? 'Vanne de service BP' : n === 'vanneHP' ? 'Vanne de service HP' : Moteur.COMPOSANTS[n].nom;
function brancher(svg) {
  const cible = el => el.closest('.point,.borne,.fil,.piece');
  const agir = g => { const d = g.dataset; if (enPause || e.fini) return; if (d.point) pointer(d.point); else if (d.borne) poserPointe(d.borne); else if (d.fil) pincer(d.fil); else toucher(d.piece); };
  svg.querySelectorAll('.point,.borne,.fil,.piece').forEach(g => {
    const d = g.dataset; g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0');
    g.setAttribute('aria-label', d.point ? `${d.point}, ${Froid.POINTS[d.point]}` : d.borne ? `Borne ${nomBorne(d.borne)}` : d.fil ? nomFil(Elec.FIL[d.fil]) : nomPiece(d.piece));
    g.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && !ev.repeat) { ev.preventDefault(); ev.stopPropagation(); agir(g); } });
  });
  svg.addEventListener('click', ev => {
    if (glisse > 10) return;
    let g = cible(ev.target);
    // petit écran : un appui juste à côté d'une borne ou d'un point compte pour le plus proche
    const petits = svg.id === 'v-armoire' && electrique() ? '.borne' : outil === 'T' && svg.id === 'v-installation' ? '.point' : null;
    if (petits && !(g && g.matches(petits))) { let mieux = 20; svg.querySelectorAll(petits).forEach(p => { const r = p.getBoundingClientRect(), n = Math.hypot(r.left + r.width / 2 - ev.clientX, r.top + r.height / 2 - ev.clientY) - r.width / 4; if (n < mieux) { mieux = n; g = p; } }); }
    if (g) agir(g);
  });
}
brancher($('v-installation')); brancher($('v-armoire'));

function toucher(n) {
  if (n.startsWith('vanne')) {
    if (outil !== 'P') return dire('Prends le manifold (« Manos ») pour cette vanne de service.', true);
    if (e.proc) return ouvrirFiche('proc');
    geste({ type: 'mano' }, e.manos.BP ? 'Début de la dépose des manos' : 'Début de la pose des manos'); return;
  }
  Sons.clic(); suivi = null; ouvrirFiche(n);
}

// ---------- outils
$('outils').innerHTML = OUTILS.map(o => `<button type="button" data-outil="${o.id}" title="${o.titre}" class="${o.epi ? 'epi' : ''}" aria-pressed="false">${o.ico}${o.nom}</button>`).join('');
$('outils').onclick = ev => {
  const b = ev.target.closest('button'); if (!b || enPause || e.fini) return; const o = OUTILS.find(x => x.id === b.dataset.outil);
  if (o.epi) return void geste({ type: 'epi', quoi: o.id }, `${o.titre} ${e.epi[o.id] ? 'retirés' : 'mis'}`);
  outil = outil === o.id ? null : o.id; Sons.clic(); suivi = null;
  if (outil === 'ohm' || outil === 'V') { sonde.rouge = sonde.noire = null; sonde.suivante = 'rouge'; }
  if (outil === 'P' || outil === 'T') voir('installation'); else if (outil && vue !== 'armoire' && !fiche) voir('armoire');
  majOutils(); majFiche();
};
function majOutils() { document.querySelectorAll('[data-outil]').forEach(b => { const id = b.dataset.outil; b.setAttribute('aria-pressed', id in e.epi ? e.epi[id] : id === outil); }); construireAppareil(); }

// ---------- mesures
function pointer(p) { sonde.point = p; Sons.clic(); mesurer('T', []); construireAppareil(); }
function poserPointe(b) {
  if (!electrique()) { outil = 'V'; sonde.rouge = sonde.noire = null; sonde.suivante = 'rouge'; majOutils(); }
  sonde[sonde.suivante] = b; sonde.suivante = sonde.suivante === 'rouge' ? 'noire' : 'rouge'; Sons.clic(); verifier(); construireAppareil(); majFiche();
}
function pincer(id) {
  if (outil === 'A' || outil === 'W') { sonde.pince = id; Sons.clic(); verifier(); construireAppareil(); }
  else { suivi = suivi === id ? null : id; annoncer(nomFil(Elec.FIL[id]).replace(/^f/, 'F')); }
  majFiche();
}
/** L'appareil est complet : on contrôle la sécurité et on compte la mesure. */
function verifier() {
  if (outil === 'A' ? !sonde.pince : outil === 'W' ? !(sonde.pince && sonde.rouge && sonde.noire) : !(sonde.rouge && sonde.noire)) return;
  const f = Elec.FIL[sonde.pince];
  mesurer(outil, outil === 'A' ? [f.a, f.b] : [sonde.rouge, sonde.noire]);
}
function mesurer(o, bornes) {
  const avant = structuredClone(e), nb = e.erreurs.length, r = Moteur.agir(e, { type: 'mesure', outil: o, bornes });
  if (e.erreurs.length > nb) memoriser(avant);
  if (!r.ok) { sonde.rouge = sonde.noire = null; sonde.suivante = 'rouge'; if (!guide()) annoncer('L’appareil affiche une erreur : sa protection a fondu.', true); }
  suite(nb);
}
const vide = '- - -';
/** Valeurs affichées : [html de l'écran, texte à noter, classe]. */
function valeurs() {
  const r = e.r, u = 1 + Math.sin(performance.now() / 700) * .0016, S = sonde;       // le réseau bouge un peu
  if (outil === 'P') { const l = c => { const v = lecture[c]; return manoActif() ? `<span><small>${c}</small>${v}<small> bar</small><b class="degres">${degres[c]}<small> °C${Froid.FLUIDES[e.fluide].melange ? c === 'BP' ? ' rosée' : ' bulle' : ''}</small></b></span>` : `<span><small>${c}</small>${vide}</span>`; };
    return [l('BP') + l('HP'), e.manos.BP && !(e.proc && e.proc.P) ? ['BP', 'HP'].map(c => `${c} ${lecture[c]} bar, ${degres[c]} °C`).join(' · ') : null, 'mano']; }
  if (outil === 'T') { if (!S.point) return [vide, null]; const v = fr(e.f.temps[S.point]); return [`${v}<small> °C</small>`, `${S.point}, ${Froid.POINTS[S.point].replace(/^./, x => x.toLowerCase())} : ${v} °C`]; }
  if (outil === 'A') { if (!S.pince) return [vide, null]; const v = fr(Elec.courant(r, S.pince) * u, 2); return [`${v}<small> A</small>`, `Intensité, ${nomFil(Elec.FIL[S.pince])} : ${v} A`]; }
  const pose = S.rouge && S.noire;
  if (outil === 'V') { if (!pose) return [vide, null]; const v = fr(Elec.tension(r, S.rouge, S.noire) * u); return [`${v}<small> V ~</small>`, `Tension ${nomBorne(S.rouge)} / ${nomBorne(S.noire)} : ${v} V`]; }
  if (outil === 'ohm') {
    if (!pose) return [vide, null]; const x = Elec.ohm(r, S.rouge, S.noire); if (x === null) return ['Tension présente !', null, 'alerte'];
    const v = x === Infinity ? 'O.L (circuit ouvert)' : x >= 1000 ? fr(x / 1000, 2) + ' kΩ' : fr(x) + ' Ω'; return [v + (x < 1 ? '<small> ♪</small>' : ''), `Résistance ${nomBorne(S.rouge)} / ${nomBorne(S.noire)} : ${v}`];
  }
  if (!pose || !S.pince) return [vide, null];
  const p = Elec.puissance(r, S.pince, S.rouge, S.noire), k = u * u, c = p.cos === null ? vide : fr(p.cos, 2);
  return [`<span><small>P</small>${fr(p.P * k, 0)} W</span><span><small>Q</small>${fr(p.Q * k, 0)} var</span><span><small>S</small>${fr(p.S * k, 0)} VA</span><span><small>U</small>${fr(p.U * u, 0)} V</span><span><small>I</small>${fr(p.I * u, 2)} A</span><span><small>cos φ</small>${c}</span>`,
    `Puissances, ${nomFil(Elec.FIL[S.pince])} : P ${fr(p.P * k, 0)} W, Q ${fr(p.Q * k, 0)} var, S ${fr(p.S * k, 0)} VA, cos φ ${c}`, 'six'];
}
const AIDE = { P: 'Touche une vanne de service (BP ou HP) pour poser ou déposer les manos.', T: 'Touche un point : T sur les tubes, A dans l’air.', V: 'Touche deux bornes.', ohm: 'Hors tension : touche deux bornes.', A: 'Touche un seul fil.', W: 'Pince sur le fil de phase, rouge sur la phase, noire sur le neutre.' };
function construireAppareil() {
  const A = $('appareil'), o = OUTILS.find(x => x.id === outil); affiche = null;
  if (!o) { A.innerHTML = ''; return; }
  const bt = (id, c, t) => `<button type="button" data-pointe="${id}" style="--c:${c}" aria-pressed="${sonde.suivante === id}">${t}</button>`;
  const P = sonde, lieu = b => b ? nomBorne(b) : 'à poser';
  A.innerHTML = `<div class="tete"><b>${o.titre}</b><button type="button" class="petit" data-noter>Noter</button></div><div class="ecran"></div>
    ${outil === 'V' || outil === 'ohm' || outil === 'W' ? `<div class="pointes">${bt('rouge', '#ef4444', lieu(P.rouge))}${bt('noire', '#000', lieu(P.noire))}</div>` : ''}
    ${outil === 'A' || outil === 'W' ? `<p>Pince : ${P.pince ? nomFil(Elec.FIL[P.pince]) : 'à poser'}</p>` : ''}
    <p>${outil === 'T' && P.point ? `${P.point} : ${Froid.POINTS[P.point]}` : outil === 'ohm' && P.rouge && P.noire && Elec.isolee(P.rouge, P.noire) ? 'Mesure faite sur l’appareil seul, fils débranchés.' : AIDE[outil]}</p>`;
  majAppareil();
}
function majAppareil() {
  if (!outil) return; const [h, , c] = valeurs(); if (h === affiche) return; affiche = h;
  document.querySelectorAll('.ecran:not(.manos)').forEach(E => { E.innerHTML = h; E.className = 'ecran ' + (c || ''); });
}
$('appareil').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.pointe) { sonde.suivante = b.dataset.pointe; construireAppareil(); return; }
  const t = valeurs()[1]; if (!t) return dire('Rien à noter : pose d’abord l’appareil.', true);
  if (outil === 'P') Object.assign(points, { BP: `${lecture.BP} bar, ${degres.BP} °C`, HP: `${lecture.HP} bar, ${degres.HP} °C` }); else if (outil === 'T') points[sonde.point] = `${fr(e.f.temps[sonde.point])} °C`;
  releves.push(`${duree(e.t)} · ${t}`); noter(t); Sons.cran(); annoncer('Noté dans ton carnet.');
};

// ---------- fiche d'une pièce
function ouvrirFiche(n) { fiche = n; $('fiche').hidden = false; $('fiche').scrollTop = 0; majFiche(); }
function fermerFiche() { fiche = null; $('fiche').hidden = true; }
function majFiche() {
  if (!fiche) return; if (fiche === 'proc') return e.proc ? fichePas() : fermerFiche();
  const C = Moteur.COMPOSANTS[fiche], bornes = Elec.bornesDe(fiche).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })), fils = bornes.length ? Elec.filsDe(fiche) : [];
  const cl = b => b === sonde.rouge ? 'b-rouge' : b === sonde.noire ? 'b-noire' : '', court = b => fiche[0] === 'X' || fiche === 'PE' ? (b.endsWith('h') ? 'Haut' : 'Bas') : b.split(':')[1].replace('′', ' aval');
  const mesure = ['V', 'ohm', 'A', 'W'].includes(outil);
  $('fiche').innerHTML = `<div class="tete"><div><h2>${C.nom}</h2>${C.plaque ? `<p class="plaque">${dit(C.plaque)}</p>` : ''}</div><button type="button" class="fermer" aria-label="Fermer">✕</button></div><p class="vu"></p>${mesure ? '<div class="double"><div class="ecran"></div></div>' : ''}
    ${bornes.length ? `<div><h3>Bornes${mesure ? '' : ' (touche pour mesurer)'}</h3><div class="rangee">${bornes.map(b => `<button type="button" data-b="${b}" class="${cl(b)}">${court(b)}</button>`).join('')}</div></div>` : ''}
    ${Object.keys(C.gestes).length ? `<div><h3>Gestes</h3><div class="rangee">${Object.entries(C.gestes).map(([k, g]) => `<button type="button" class="geste" data-g="${k}">${g[0]}</button>`).join('')}</div></div>` : ''}
    ${fils.length ? `<div><h3>Fils${outil === 'A' || outil === 'W' ? ' (touche pour poser la pince)' : ''}</h3><div class="rangee">${fils.map(f => { const loin = f.a.startsWith(fiche + ':') ? f.b : f.a; return `<button type="button" data-f="${f.id}" class="${sonde.pince === f.id && (outil === 'A' || outil === 'W') ? 'b-pince' : ''}"><i style="background:${SceneDepannage.COUL[f.nature]}"></i>${f.n} vers ${nomBorne(loin)}</button>`; }).join('')}</div></div>` : ''}`;
  affiche = null; majAppareil(); majVu();
}
/** Panneau des étapes : pose, dépose, récupération et charge. */
let clePas = '';
function fichePas() {
  const p = e.proc, { n, total } = Moteur.avancement(e), s = Procedures.suivante(e), c = p.cours && Procedures.trouver(e, p.cours.id); clePas = p.nom + p.faits.length + (c ? c.id : '') + p.message;
  $('fiche').innerHTML = `<div class="tete"><div><h2>${Procedures.TITRES[p.nom]}</h2><p class="plaque">${s.phase ? s.phase + ' · ' : ''}étape ${n} sur ${total} · temps accéléré</p></div><button type="button" class="fermer" aria-label="Fermer">✕</button></div>
    <div class="ecran manos"></div>${p.message && p.message !== 'C’est fait.' ? `<p class="vu">${typo(p.message)}</p>` : ''}
    ${c ? `<div class="encours"><b>${Procedures.val(c.bouton, e)}</b><i style="animation-duration:${p.cours.dur / vitesse}s"></i></div>`
      : `<div><h3>${guide() ? 'Étapes à faire' : 'Que fais-tu maintenant ?'}</h3><div class="etapes">${Moteur.choix(e).map(x => `<button type="button" data-e="${x.id}" class="${guide() && x.id === s.id ? 'suite' : ''}">${typo(Procedures.val(x.bouton, e))}</button>`).join('')}</div></div>`}
    ${p.faits.length || c ? '' : '<button type="button" class="simple" data-abandon>Annuler, je ne voulais pas faire ça</button>'}`;
  affiche = null; majAppareil(); majPas();
}
function majPas() {
  const b = $('reprendre'), p = e.proc; b.hidden = !p || fiche === 'proc';
  if (!p) { if (fiche === 'proc') { fermerFiche(); if (e.dernier) annoncer(e.dernier); } return; }
  const { n, total } = Moteur.avancement(e), t = `Reprendre : ${Procedures.TITRES[p.nom].toLowerCase()} ${n}/${total}`; if (b.textContent !== t) b.textContent = t;
  if (fiche !== 'proc') return; if (p.nom + p.faits.length + (p.cours ? p.cours.id : '') + p.message !== clePas) return fichePas();
  const h = `${['BP', 'HP'].map(c => `<span><small>${c}</small>${lecture[c]}<small> bar</small><b class="degres">${degres[c]}<small> °C</small></b></span>`).join('')}${p.bal === null ? '' : `<span><small>Balance</small>${fr(p.bal, 2)}<small> kg</small></span>`}`, E = $('fiche').querySelector('.manos'); if (E && E.innerHTML !== h) E.innerHTML = h;
}
$('reprendre').onclick = () => { if (enPause || e.fini) return; if (vue !== 'installation') voir('installation'); ouvrirFiche('proc'); };
function majVu() { const p = fiche && fiche !== 'proc' && $('fiche').querySelector('.vu'); if (p) { const s = Moteur.observer(e, fiche); if (p.textContent !== s) p.textContent = s; } }
$('fiche').onclick = ev => {
  const b = ev.target.closest('button'); if (!b || enPause) return; const d = b.dataset;
  if (b.classList.contains('fermer')) return fermerFiche();
  if ('abandon' in d) { Moteur.agir(e, { type: 'abandon' }); noter('Geste abandonné avant de commencer'); return fermerFiche(); }
  if (d.e) { const s = Procedures.trouver(e, d.e); geste({ type: 'etape', id: d.e }, Procedures.val(s.bouton, e)); return majFiche(); }
  if (d.b) return poserPointe(d.b); if (d.f) return pincer(d.f);
  const C = Moteur.COMPOSANTS[fiche], r = geste({ type: 'geste', ou: fiche, quoi: d.g }, `${C.nom} : ${C.gestes[d.g][0].replace(/^./, x => x.toLowerCase())}`);
  if (r && r.texte) annoncer(r.texte); majFiche();
};
addEventListener('keydown', ev => { if (ev.key === 'Escape' && !document.querySelector('dialog[open]')) fermerFiche(); });

// ---------- un geste : on mémorise l'état d'avant, on agit, on commente
function geste(a, phrase) {
  if (enPause || e.fini) return false;
  const avant = structuredClone(e), nb = e.erreurs.length, r = Moteur.agir(e, a);
  if (r.ok || e.erreurs.length > nb) memoriser(avant);
  if (r.proc) { if (vue !== 'installation') voir('installation'); ouvrirFiche('proc'); }
  if (r.ok) { Sons.clic(); noter(phrase); } else if (e.erreurs.length === nb || !guide()) dire(r.raison, !guide() ? false : true);
  suite(nb); majOutils(); return r.ok ? r : false;
}
function memoriser(x) { pile.push(x); if (pile.length > 40) pile.shift(); $('annuler').disabled = false; }
function noter(texte, faute) { const li = document.createElement('li'), t = document.createElement('time'); t.textContent = duree(e.t); li.append(t, texte); if (faute) li.className = 'faute'; $('journal').append(li); $('journal').scrollTop = 1e6; }
function suite(nb) {
  if (e.erreurs.length <= nb || !guide()) return;       // en évaluation, l'élève découvre ses fautes au bilan
  const f = e.erreurs[e.erreurs.length - 1], x = Moteur.ERREURS[f.code]; noter(x.titre, true); Sons.faute();
  $('erreur-titre').textContent = x.titre; $('erreur-texte').textContent = typo(f.detail || x.texte); enPause = true; if (!$('erreur').open) $('erreur').showModal();
}
function annuler() { if (!pile.length) return; e = pile.pop(); $('annuler').disabled = !pile.length; sonde.rouge = sonde.noire = sonde.pince = null; sonde.suivante = 'rouge'; majOutils(); majFiche(); noter('Dernier geste annulé'); }
$('annuler').onclick = () => { if (!enPause) annuler(); };
$('erreur-continuer').onclick = () => $('erreur').close();
$('erreur-annuler').onclick = () => { annuler(); $('erreur').close(); };
$('erreur').onclose = () => { enPause = false; };
let minuteur;
function annoncer(texte, alerte) { const m = $('message'); m.textContent = typo(texte); m.className = 'on' + (alerte ? ' alerte' : ''); clearTimeout(minuteur); minuteur = setTimeout(() => { m.className = alerte ? 'alerte' : ''; }, Math.max(2600, texte.length * 50)); }
const dire = (raison, net = true) => { Sons.butee(); annoncer(net ? raison : 'Impossible pour l’instant.'); return false; };
$('indice').onclick = () => { if (enPause || e.fini) return; const l = Pannes.trouver(e.panne).indices, i = Math.min(e.indices, l.length - 1); Moteur.agir(e, { type: 'indice' }); noter('Indice : ' + dit(l[i])); annoncer(`Indice ${i + 1} / ${l.length} : ${dit(l[i])}`); };
$('vitesse').onclick = () => { vitesse = VITESSES[(VITESSES.indexOf(vitesse) + 1) % VITESSES.length]; majVitesse(); };
function majVitesse() { $('vitesse').textContent = `Temps ×${vitesse}`; $('vitesse').classList.toggle('vite', vitesse > 1); }

// ---------- carnet
function majReglette() {
  const F = Froid.FLUIDES[e.fluide], p = (c, t) => fr(Froid.rel(Froid.pression(e.fluide, c, t)));
  $('reglette-titre').textContent = `Réglette ${F.nom} : température et pression au manomètre`; $('reglette').className = F.melange ? 'melange' : '';
  $('reglette').innerHTML = (F.melange ? '<p>Mélange à glissement. BP et surchauffe : colonne rosée. HP et sous-refroidissement : colonne bulle.</p><span class="titre"><b>°C</b><i>rosée</i><i>bulle</i></span>' : '') + Array.from({ length: 21 }, (_, i) => -40 + i * 5).map(t => `<span><b>${fr(t, 0)} °C</b>${F.melange ? `<i>${p('rosee', t)}</i><i>${p('bulle', t)} bar</i>` : `${p('bulle', t)} bar`}</span>`).join('');
}
// les 9 points du reel « Tracer le cycle frigorifique » : [point, où, mesure]
const NEUF = [['9', 'Sortie de l’évaporateur, au bulbe', 'T1'], ['1', 'Entrée du compresseur', 'T2'], ['2', 'Sortie du compresseur', 'T3'], ['3', 'Entrée du condenseur', 'T4'], ['4 et 5', 'Début et fin de condensation', 'HP'], ['6', 'Sortie du condenseur', 'T5'], ['7', 'Entrée du détendeur', 'T8'], ['8', 'Entrée de l’évaporateur, à la verticale du point 7', 'BP']];
function majPoints() {
  $('neuf-points').hidden = e.panne !== 'aucune'; $('points').innerHTML = NEUF.map(([n, l, m]) => `<tr><td>${n}</td><td>${l}<small>${m[0] === 'T' ? 'thermomètre, ' + m : 'manomètre ' + m}</small></td><td>${points[m] || '…'}</td></tr>`).join('');
  $('points-aide').textContent = 'Pression absolue = pression au manomètre + 1 bar. Les points 1, 8 et 9 sont sur la BP, les points 2 à 7 sur la HP.';
}
$('ouvrir-carnet').onclick = () => { if (enPause || e.fini) return; enPause = true; majReglette(); majPoints(); $('releves').replaceChildren(...releves.map(r => Object.assign(document.createElement('li'), { textContent: r }))); $('calcul-info').textContent = ''; $('carnet').showModal(); };
$('fermer-carnet').onclick = () => $('carnet').close(); $('carnet').onclose = () => { enPause = false; };
$('calcul').onsubmit = ev => {
  ev.preventDefault(); const lire = id => { const s = $(id).value.trim().replace(',', '.'); return s === '' ? NaN : Number(s); }, sh = lire('calc-sh'), sr = lire('calc-sr'), info = $('calcul-info');
  if (Number.isNaN(sh) && Number.isNaN(sr)) { info.textContent = 'Écris au moins une valeur, en kelvins.'; return; }
  if (!Moteur.marche(e).compresseur) { info.textContent = 'Le compresseur est arrêté : ces valeurs se calculent en marche.'; return; }
  if (e.proc) { info.textContent = 'Termine d’abord le geste en cours sur les manos.'; return; }
  Moteur.agir(e, { type: 'calcul', sh, sr }); calcul = e.calcul;
  const avis = (n, a, v) => Number.isNaN(a) ? '' : Moteur.juste(a, v) ? `${n} : juste. ` : `${n} : à revoir. `;
  info.textContent = guide() ? avis('Surchauffe', sh, calcul.vsh) + avis('Sous-refroidissement', sr, calcul.vsr) + (Math.abs(sh - calcul.vsh) > Moteur.TOLERANCE ? `Surchauffe = T1 moins température d’évaporation (BP${Froid.FLUIDES[e.fluide].melange ? ', rosée' : ''}). ` : '') + (Math.abs(sr - calcul.vsr) > Moteur.TOLERANCE ? `Sous-refroidissement = température de condensation (HP${Froid.FLUIDES[e.fluide].melange ? ', bulle' : ''}) moins T5.` : '') : 'Enregistré : la correction est dans le bilan.';
};

// ---------- horloge
let dernier = 0, vu = '', tVu = 0;
function image(ts) {
  requestAnimationFrame(image);
  const dt = Math.min(.1, (ts - dernier) / 1000); dernier = ts; if (!e) return;
  if (!enPause && !e.fini) Moteur.avancer(e, dt * vitesse);
  const m = Moteur.marche(e); if (m.KM1 !== colle) { colle = m.KM1; if (!enPause) Sons.butee(); }
  if (ts - tVu > 250) { tVu = ts; for (const c of ['BP', 'HP']) lecture[c] = fr(manoActif() ? Moteur.lecture(e, c) : 0, 2); for (const c of ['BP', 'HP']) { const t = Moteur.temperatureLue(e, c); degres[c] = t === null ? '- -' : fr(t); } majAppareil(); majVu(); majPas(); }
  const ctx = { outil, lecture, degres, point: sonde.point, rouge: electrique() ? sonde.rouge : null, noire: electrique() ? sonde.noire : null, pince: outil === 'A' || outil === 'W' ? sonde.pince : null, suivi };
  if (vue === 'installation') majI(e, m, ctx); else if (vue === 'armoire') majA(e, m, ctx);
  afficherConsigne();
  Sons.ambiance({ clim: m.compresseur || m.grogne ? 'froid' : 'arret', v: { circ: { air: 0, flu: m.grogne ? 1 : 8 } }, pompe: false, jet: 0, fini: e.fini || enPause });
}
function afficherConsigne() {
  const c = Moteur.etape(e), P = Pannes.trouver(e.panne), texte = guide() ? c.texte : e.panne === 'aucune' ? 'Fonctionnement normal. Pose les manos, note tes mesures, enregistre surchauffe et sous-refroidissement dans le carnet, puis dépose les manos.' : `Le client : « ${dit(P.appel)} » Trouve la panne, répare et contrôle.`;
  const compteur = `${numero}${duree(e.t)}`; if (compteur !== $('compteur').textContent) $('compteur').textContent = compteur;
  const cle = texte + e.mode + c.fini; if (cle === vu) return; vu = cle;
  $('consigne').textContent = typo(texte); $('consigne').className = guide() ? '' : 'eval'; $('termine').classList.toggle('appel', guide() && !!c.fini);
}
document.addEventListener('visibilitychange', () => Sons.pause(document.hidden));

// ---------- départ et bilan
const L = Pannes.CAUSES, court = s => s.length > 62 ? s.slice(0, s.lastIndexOf(' ', 60)) + '…' : s;
$('panne').innerHTML = `<optgroup label="Au hasard"><option value="hasard" selected>Une panne au hasard</option><option value="frigo">Une panne frigorifique</option><option value="elec">Une panne électrique</option></optgroup><optgroup label="Une panne précise">${L.map((p, i) => `<option value="${i + 1}">${i + 1}. ${court(p.appel)}</option>`).join('')}</optgroup>`;
$('fluide').innerHTML = Object.entries(Froid.FLUIDES).map(([k, f]) => `<option value="${k}">${f.nom}${f.melange ? ' (mélange à glissement)' : ''}</option>`).join('');
const travail = () => document.querySelector('input[name=travail]:checked').value, majTravail = () => { $('choix-panne').hidden = travail() === 'normal'; };
$('depart').addEventListener('change', majTravail);
let choix;
function commencer(quoi, mode, fluide) {
  choix = quoi; const n = Number(quoi), l = quoi === 'hasard' ? L : L.filter(p => p.famille === quoi);
  const id = quoi === 'aucune' ? 'aucune' : n ? L[n - 1].id : l[Math.floor(Math.random() * l.length)].id;
  numero = n ? `Panne ${n} · ` : ''; e = Moteur.nouvelEtat(id, mode, fluide); outil = null; pile = []; releves = []; points = {}; calcul = null; vitesse = 1; vu = ''; suivi = null; colle = Moteur.marche(e).KM1;
  sonde = { rouge: null, noire: null, pince: null, point: null, suivante: 'rouge' };
  for (const x of ['calc-sh', 'calc-sr']) $(x).value = '';
  $('journal').textContent = ''; $('annuler').disabled = true; $('annuler').hidden = $('indice').hidden = mode !== 'guide';
  for (const v in cadres) Object.assign(cadres[v], neufCadre(v));
  fermerFiche(); majVitesse(); majOutils(); voir('installation'); enPause = false;
}
const modeChoisi = () => document.querySelector('input[name=mode]:checked').value;
$('depart').addEventListener('cancel', ev => ev.preventDefault());
$('depart').querySelector('form').onsubmit = () => { Sons.demarrer(); commencer(travail() === 'normal' ? 'aucune' : $('panne').value, modeChoisi(), $('fluide').value); };
$('son').onclick = () => { const m = $('son').getAttribute('aria-pressed') !== 'true'; $('son').setAttribute('aria-pressed', m); $('son').setAttribute('aria-label', m ? 'Remettre le son' : 'Couper le son'); Sons.muet(m); };
let sur; function pasSur() { clearTimeout(sur); sur = null; $('termine').textContent = 'J’ai terminé'; }
$('termine').onclick = () => {
  if (enPause || e.fini) return;
  if (!sur) { $('termine').textContent = 'Sûr ? Touche encore'; sur = setTimeout(pasSur, 3500); return; }
  pasSur(); fermerFiche(); Moteur.terminer(e);
  const n = Moteur.note(e), l = Moteur.retenues(e), ev = !guide(), P = Pannes.trouver(e.panne), sans = P.id === 'aucune', K = sans && e.ref;
  const quand = new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }), ligne = (t, a, v) => Number.isNaN(a) ? '' : `<br>${t} : tu as écrit ${fr(a)} K, la valeur était ${fr(v)} K.`;
  $('bilan').innerHTML = `<h2 id="bilan-titre">${sans ? 'Fonctionnement normal' : 'Dépannage de la chambre froide'}</h2>
    ${ev ? `<p class="note ${n >= 16 ? 'haut' : n >= 10 ? 'moyen' : 'bas'}">${n}<small> / 20</small></p>` : ''}
    <p class="quand">${e.fluide} · mode ${ev ? 'évaluation' : 'guidé'} · ${duree(e.t)} min · ${quand}</p>
    <p class="cause"><b>${dit(P.cause)}</b>${dit(P.preuves)}${calcul ? ligne('Surchauffe', calcul.sh, calcul.vsh) + ligne('Sous-refroidissement', calcul.sr, calcul.vsr) : ''}</p>
    ${K ? `<div class="corrige"><h3>Corrigé des 9 points</h3><p>BP ${fr(K.BP)} bar au manomètre, soit ${fr(K.BP + 1)} bar absolus. HP ${fr(K.HP)} bar, soit ${fr(K.HP + 1)} bar absolus.<br>Surchauffe ${fr(K.sh)} K, sous-refroidissement ${fr(K.sr)} K.</p>
      <table>${[['9', 'T1'], ['1', 'T2'], ['2', 'T3'], ['3', 'T4'], ['4', K.rosee], ['5', K.bulle], ['6', 'T5'], ['7', 'T8'], ['8', 'T9']].map(([n, x]) => `<tr><td>Point ${n}</td><td>${/[189]/.test(n) ? 'BP' : 'HP'}</td><td>${fr(typeof x === 'number' ? x : K.T[x])} °C</td></tr>`).join('')}</table></div>` : ''}
    ${l.length ? `<ul>${l.map(x => { const E = Moteur.ERREURS[x.code]; return `<li><b>${E.titre}${ev ? `<em>−${E.points}</em>` : ''}</b>${E.texte}</li>`; }).join('')}</ul>` : `<p class="bravo">${sans ? 'Aucune faute de sécurité. Garde tes valeurs pour comparer.' : ev ? 'Panne trouvée, réparée et contrôlée sans faute.' : 'Aucune erreur. Essaie maintenant en mode évaluation.'}</p>`}
    <div class="deux"><button type="button" data-suite="choix">Changer d’exercice</button><button type="button" data-suite="refaire">Recommencer</button></div>
    <div class="liens"><a href="../">Accueil du site</a></div>`;
  $('bilan').showModal(); $('bilan').scrollTop = 0; if (!l.length) Sons.bravo();
};
$('bilan').addEventListener('cancel', ev => ev.preventDefault());
$('bilan').onclick = ev => { const s = ev.target.dataset.suite; if (!s) return; $('bilan').close(); if (s === 'refaire') commencer(choix, e.mode, e.fluide); else { enPause = true; $('depart').showModal(); } };

// lien direct : ?panne=7&mode=evaluation&fluide=R448A ; panne=aucune ouvre le fonctionnement normal
const q = new URLSearchParams(location.search), voulue = q.get('panne'); if (q.get('fluide') in Froid.FLUIDES) $('fluide').value = q.get('fluide');
if (voulue === 'aucune') document.querySelector('input[value=normal]').checked = true; else if (voulue && [...$('panne').options].some(o => o.value === voulue)) $('panne').value = voulue;
if (q.get('mode') === 'evaluation') document.querySelector('input[value=evaluation]').checked = true;
majTravail(); e = Moteur.nouvelEtat('aucune', 'guide'); majOutils(); voir('installation'); $('depart').showModal(); requestAnimationFrame(image);
})();
