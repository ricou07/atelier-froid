// Page du simulateur de CTA : réglages, anémomètre, carnet, corrigé. Les calculs sont dans moteur.js, le dessin dans scene.js.
(() => {
const $ = id => document.getElementById(id), fr = SceneCta.fr, M = Moteur;
const svg = $('dessin'), CLE = 'simulateur-cta', code = new URLSearchParams(location.search).get('ex'), lienR = code && M.decoder(code);
const neuf = (r, mode) => ({ r, mode, actif: 'as', sonde: [.5, .5], releves: {}, reponses: {}, onglet: 'mesure', fini: false, vitesse: 10, code: code || '' });
let e = neuf({ ...M.SITUATIONS.hiver.r }, 'libre'), c = M.calcul(e.r), lu = { v: 0, t: 20, hr: 50 }, temps = 0, verifie = false;
// la pièce change toute seule : elle ne compte pas dans la signature des réglages d'un relevé
const exo = () => e.mode === 'exercice', sig = () => M.coder(exo() ? e.r : { ...e.r, tint: 20, hrint: 50 }), pt = () => c.pts[e.actif];
const releve = id => e.releves[id], aJour = id => releve(id) && releve(id).sig === sig();
const garder = () => { try { sessionStorage.setItem(CLE, JSON.stringify(e)); } catch { /* navigation privée */ } };

let minuteur;
function dire(t, alerte) { const m = $('message'); m.textContent = t; m.className = 'on' + (alerte ? ' alerte' : ''); clearTimeout(minuteur); minuteur = setTimeout(() => { m.className = ''; }, 3200); }

// ---------- réglages
const VITESSES = [[0, 'bloquée'], [1, 'temps réel'], [10, '10 fois plus vite'], [60, '60 fois plus vite']];
function construireReglages() {
  const bloque = exo(), visibles = M.REGLAGES.filter(d => !(bloque && d.horsLien)), groupes = [...new Set(visibles.map(d => d.groupe))];
  $('reglages').innerHTML = (bloque ? '<p class="verrou">Les réglages sont bloqués pendant l’exercice. Les conditions dehors et dans la pièce se mesurent à l’anémomètre.</p>' : '') + '<div class="groupes">' + groupes.map(g => `<div class="groupe"><h3>${g}</h3>` + visibles.filter(d => d.groupe === g).map(d => {
    if (bloque && d.secret) return `<div class="regle"><span>${d.nom}</span><output>à mesurer</output></div>`;
    const off = bloque ? 'disabled' : '';
    return d.liste
      ? `<div class="regle liste-cotes"><label for="r-${d.id}">${d.nom}</label><select id="r-${d.id}" data-id="${d.id}" ${off}>${d.liste.map(v => `<option value="${v}">${v} mm</option>`).join('')}</select></div>`
      : `<div class="regle"><label for="r-${d.id}">${d.nom}</label><output id="o-${d.id}" for="r-${d.id}"></output><input type="range" id="r-${d.id}" data-id="${d.id}" min="${d.min}" max="${d.max}" step="${d.pas}" ${off}></div>`;
  }).join('') + (g === 'Pièce' && !bloque ? `<div class="regle"><label for="vitesse-piece">Évolution</label><select id="vitesse-piece">${VITESSES.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div><p id="equilibre"></p><button type="button" class="petit" data-geste="equilibre">Aller à l’équilibre</button>` : '') + '</div>').join('') + '</div>' + (bloque ? '' : '<div class="bas"><button type="button" data-geste="filtres">Remplacer les deux filtres</button><button type="button" data-geste="hasard">Tirer des réglages au hasard</button><button type="button" data-geste="lien">Lien pour mes élèves</button></div>');
  if (!bloque) $('vitesse-piece').value = e.vitesse;
  valeursReglages(); prevoir();
}
function valeursReglages(liste = M.REGLAGES) {
  for (const d of liste) { const i = $('r-' + d.id); if (!i) continue; i.value = e.r[d.id]; const o = $('o-' + d.id); if (o) o.textContent = `${fr(e.r[d.id], d.pas < 1 ? 1 : 0)} ${d.u}`; }
}
// où va la pièce si on ne touche plus à rien
let attente;
function prevoir() {
  const vers = svg.querySelector('[data-vers]'); clearTimeout(attente); if (exo()) { vers.textContent = ''; return; }
  attente = setTimeout(() => { if (exo()) return; const q = M.equilibre(e.r), d = q.tint - e.r.tint; const but = `${fr(q.tint, 1)} °C et ${fr(q.hrint)} %.`, stable = Math.abs(d) < .3;
    $('equilibre').textContent = !e.vitesse ? `Pièce bloquée. Libre, elle irait vers ${but}` : stable ? 'La pièce est à l’équilibre.' : `La pièce se ${d > 0 ? 'réchauffe' : 'refroidit'} vers ${but}`;
    vers.textContent = !e.vitesse ? 'bloquée' : stable ? 'à l’équilibre' : `${d > 0 ? '↗' : '↘'} vers ${fr(q.tint, 1)} °C`; }, 250);
}
const PIECE = M.REGLAGES.filter(d => ['tint', 'hrint'].includes(d.id));
function vivre(dt) {
  if (exo() || !e.vitesse || $('depart').open) return;
  M.evoluer(e.r, dt * e.vitesse); c = M.calcul(e.r); valeursReglages(PIECE); decor();
  if ((tics = (tics + 1) % 8) === 0) { garder(); prevoir(); }
}
let tics = 0;
$('reglages').addEventListener('change', ev => { if (ev.target.id === 'vitesse-piece') { e.vitesse = +ev.target.value; garder(); prevoir(); } });
$('reglages').addEventListener('input', ev => { const id = ev.target.dataset.id; if (!id || exo()) return; e.r[id] = +ev.target.value; recalculer(); });
$('reglages').addEventListener('click', ev => {
  const g = ev.target.dataset.geste; if (!g) return; Sons.demarrer(); Sons.clic();
  if (g === 'filtres') { e.r.g4 = e.r.f7 = 0; recalculer(); dire('Filtres neufs : le débit remonte.'); }
  if (g === 'equilibre') { Object.assign(e.r, M.equilibre(e.r)); recalculer(); }
  if (g === 'hasard') { e.r = M.hasard(); recalculer(); }
  if (g === 'lien') { $('lien-url').value = `${location.origin}${location.pathname}?ex=${encodeURIComponent(M.coder(e.r))}`; $('lien-etat').textContent = ''; $('lien').showModal(); }
});
$('lien-copier').onclick = async () => { const i = $('lien-url'); i.select(); try { await navigator.clipboard.writeText(i.value); $('lien-etat').textContent = 'Lien copié.'; } catch { $('lien-etat').textContent = 'Copie impossible ici : le lien est sélectionné, copie-le à la main.'; } };
$('lien-fermer').onclick = () => $('lien').close();
function viser(id) {
  e.onglet = 'reglages'; $('app').dataset.onglet = e.onglet; onglets();
  const b = $('r-' + id)?.closest('.regle'); if (!b) return;
  document.querySelectorAll('.vise').forEach(n => n.classList.remove('vise')); b.classList.add('vise'); b.scrollIntoView({ block: 'center' }); setTimeout(() => b.classList.remove('vise'), 2200);
}

// ---------- affichage
function recalculer() { c = M.calcul(e.r); valeursReglages(); verifie = false; afficher(); garder(); prevoir(); }
function onglets() { document.querySelectorAll('[data-onglet][role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.onglet === e.onglet)); $('app').dataset.onglet = e.onglet; }
const finis = () => M.POINTS.filter(p => aJour(p.id) && M.complet(releve(p.id), c.pts[p.id].dims)).map(p => p.id);
function afficher() { decor(); $('endroit').value = e.actif; $('corrige-btn').hidden = exo() && !e.fini; $('termine').hidden = !exo() || e.fini; dessinerSection(); }
const ecrire = (n, t) => { if (n.textContent !== t) n.textContent = t; };      // pas de réécriture inutile : les lecteurs d'écran relisent tout
function decor() {
  const faits = finis(), p = M.point(e.actif), n = M.grille(pt().dims).length, k = aJour(e.actif) ? Object.keys(releve(e.actif).v).length : 0;
  SceneCta.maj(svg, e.r, c, { secret: exo() && !e.fini, actif: e.actif, faits });
  ecrire($('compteur'), exo() ? `Exercice · ${M.DEMANDES.filter(id => faits.includes(id)).length} / 4 conduits` : `${faits.length} / ${M.POINTS.length} points mesurés`);
  const q = $('consigne'), al = c.alarmes[0]; q.classList.toggle('alarme', !!al);
  ecrire(q, al ? al + (c.alarmes.length > 1 ? ` (+ ${c.alarmes.length - 1})` : '') : e.fini ? 'Exercice terminé. Le corrigé est ouvert.'
    : faits.includes(e.actif) ? (exo() ? 'Conduit relevé. Passe au suivant, puis calcule S et qv dans le carnet.' : 'Relevé complet. Choisis une autre trappe, ou ouvre le carnet pour calculer S et qv.')
    : !pt().dims ? 'Tiens la sonde au milieu de la pièce, attends, puis note la mesure.' : `${p.nom} : place la sonde sur chaque point, attends que la mesure soit stable, puis note-la (${k} / ${n}).`);
  q.title = c.alarmes.join('\n');
}
let cadre;
function dessinerSection() {
  const rel = aJour(e.actif) ? releve(e.actif) : null, n = M.grille(pt().dims).length;
  const s = $('section'), focus = document.activeElement?.dataset?.case;
  cadre = SceneCta.section(pt(), { x: e.sonde[0], y: e.sonde[1] }, rel ? rel.v : {}); s.innerHTML = cadre.svg; if (focus != null) s.querySelector(`[data-case="${focus}"]`)?.focus();
  const vs = rel ? Object.values(rel.v) : [];
  $('l-moy').textContent = vs.length ? `V moyenne : ${fr(M.moyenne(vs), 2)} m/s (${vs.length} point${vs.length > 1 ? 's' : ''} sur ${n})` : 'Aucun point noté ici';
}
function choisir(id, defiler) {
  e.actif = id; const g = M.grille(c.pts[id].dims), rel = aJour(id) ? releve(id).v : {}; e.sonde = [...(g.find((_, i) => rel[i] == null) || g[0])];
  e.onglet = 'mesure'; onglets(); afficher(); garder();
  if (defiler) { const s = $('scene'); s.scrollTo({ left: SceneCta.PLACES[id][0] / 2020 * svg.getBoundingClientRect().width - s.clientWidth / 2, behavior: 'smooth' }); }
}
$('onglets').onclick = ev => { const o = ev.target.dataset.onglet; if (o) { e.onglet = o; onglets(); } };
$('endroit').innerHTML = M.POINTS.map(p => `<option value="${p.id}">${p.n}. ${p.nom}</option>`).join('');
$('endroit').onchange = ev => choisir(ev.target.value, true);
const toucher = ev => { Sons.demarrer(); const p = ev.target.closest('[data-point]'), r = ev.target.closest('[data-regle]'); if (p) { Sons.clic(); choisir(p.dataset.point); } else if (r) { Sons.clic(); viser(r.dataset.regle); } };
const auClavier = f => ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); f(ev); } };
svg.addEventListener('click', toucher); svg.addEventListener('keydown', auClavier(toucher));

// ---------- sonde : on la glisse dans la section, elle s'aimante sur les points de la grille
const proche = (x, y, max) => M.grille(pt().dims).map(([a, b], i) => [Math.hypot((a - x) * cadre.W, (b - y) * cadre.H), i]).filter(d => d[0] < max).sort((a, b) => a[0] - b[0])[0]?.[1];
function bouger(ev) {
  const s = $('section'), o = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(s.getScreenCTM().inverse());
  let x = Math.min(1, Math.max(0, (o.x - cadre.x0) / cadre.W)), y = Math.min(1, Math.max(0, (o.y - cadre.y0) / cadre.H)); const d = pt().dims;
  if (d?.D) { const l = Math.hypot(x - .5, y - .5); if (l > .5) { x = .5 + (x - .5) * .5 / l; y = .5 + (y - .5) * .5 / l; } }
  const i = proche(x, y, 16); e.sonde = i == null ? [x, y] : [...M.grille(d)[i]]; dessinerSection();
}
let glisse = false;
$('section').addEventListener('pointerdown', ev => { glisse = true; Sons.demarrer(); $('section').setPointerCapture(ev.pointerId); bouger(ev); });
$('section').addEventListener('pointermove', ev => { if (glisse) bouger(ev); });
for (const t of ['pointerup', 'pointercancel']) $('section').addEventListener(t, () => { glisse = false; garder(); });
$('section').addEventListener('keydown', auClavier(ev => { const k = ev.target.closest('[data-case]')?.dataset.case; if (k != null) { e.sonde = [...M.grille(pt().dims)[k]]; dessinerSection(); } }));

// ---------- anémomètre : la mesure met un peu de temps à se stabiliser
const cible = () => ({ v: M.vitesse(pt(), ...e.sonde), t: pt().Ts, hr: pt().HR });
const stable = () => { const b = cible(); return Math.abs(lu.v - b.v) < .01 + .01 * b.v && Math.abs(lu.t - b.t) < .1 && Math.abs(lu.hr - b.hr) < .5; };
let avant = performance.now();
setInterval(() => {
  const t = performance.now(), dt = Math.min(1, (t - avant) / 1000), b = cible(); avant = t; temps += dt; vivre(dt);
  for (const [k, tau] of [['v', .35], ['t', .7], ['hr', .8]]) lu[k] += (b[k] - lu[k]) * (1 - Math.exp(-dt / tau));
  const souffle = 1 + .012 * Math.sin(temps * 2.1) + .008 * Math.sin(temps * 5.3);          // l'air n'est jamais parfaitement régulier
  $('l-v').textContent = fr(Math.max(0, lu.v * souffle), 2); $('l-t').textContent = fr(lu.t, 1); $('l-hr').textContent = fr(lu.hr, 1);
  $('l-etat').textContent = stable() ? 'Mesure stable' : 'Patiente…';
}, 250);
$('noter').onclick = () => {
  Sons.demarrer(); const g = M.grille(pt().dims), i = proche(...e.sonde, 3);
  if (e.fini) return dire('L’exercice est terminé.');
  if (i == null) { Sons.butee(); return dire('Place la sonde sur un point numéroté.', true); }
  if (!stable()) { Sons.butee(); return dire('Attends que la mesure soit stable.', true); }
  if (!aJour(e.actif)) e.releves[e.actif] = { sig: sig(), v: {} };
  const rel = releve(e.actif); rel.v[i] = Math.round(lu.v * 100) / 100; rel.t = Math.round(lu.t * 10) / 10; rel.hr = Math.round(lu.hr * 10) / 10; rel.piece = e.r.tint;
  const suite = g.find((_, k) => rel.v[k] == null); verifie = false;
  if (suite) { e.sonde = [...suite]; Sons.clic(); } else { Sons.bravo(); dire(pt().dims ? 'Relevé complet pour ce conduit.' : 'Ambiance relevée.'); }
  afficher(); garder();
};
$('effacer').onclick = () => { if (e.fini || !releve(e.actif)) return; delete e.releves[e.actif]; choisir(e.actif); dire('Relevé effacé pour cette trappe.'); };

// ---------- carnet
const moy = id => aJour(id) && M.complet(releve(id), c.pts[id].dims) ? M.moyenne(Object.values(releve(id).v)) : null;
function carnet() {
  $('formules').hidden = exo(); $('verifier').hidden = exo() && !e.fini;
  const liste = exo() ? M.POINTS.filter(p => M.DEMANDES.includes(p.id) || releve(p.id)) : M.POINTS;
  $('lignes').innerHTML = liste.map(p => {
    const d = c.pts[p.id].dims, rel = releve(p.id), rep = e.reponses[p.id] || {}, vs = rel ? Object.values(rel.v) : [], n = M.grille(d).length;
    const juge = (k, f) => verifie && (rep[k] || exo()) ? f : null, jS = d && juge('S', M.verifierS(rep.S, d)), jQ = d && juge('qv', M.verifierQ(rep.qv, d, moy(p.id)));
    const champ = (k, nom, u, j) => `<label>${nom}<input data-rep="${p.id}:${k}" inputmode="decimal" autocomplete="off" class="${j ? (j.ok ? 'juste' : 'faux') : ''}" aria-label="${nom}, ${p.nom}" ${e.fini ? 'readonly' : ''}>${u}</label>${j && !j.ok ? `<p class="aide">${j.aide}</p>` : ''}`;
    return `<div class="ligne"><h3>${p.n}. ${p.nom}<span>${M.coteTexte(d)}</span></h3>${rel
      ? `<p class="vals">${d ? `V = ${fr(M.moyenne(vs), 2)} m/s · ` : ''}Ts = ${fr(rel.t, 1)} °C · HR = ${fr(rel.hr, 1)} %</p>${!aJour(p.id) ? '<p class="perime">Mesuré avec d’autres réglages : à refaire.</p>' : vs.length < n ? `<p class="perime">${vs.length} point${vs.length > 1 ? 's' : ''} sur ${n} : relevé à finir.</p>` : !exo() && p.id !== 'an' && Math.abs(rel.piece - e.r.tint) > 1 ? `<p class="perime">La pièce était à ${fr(rel.piece, 1)} °C, elle est à ${fr(e.r.tint, 1)} °C : Ts et HR ont changé.</p>` : ''}`
      : '<p class="vide">Pas encore mesuré</p>'}${d ? champ('S', 'S', 'm²', jS) + champ('qv', 'qv', 'm³/h', jQ) : ''}</div>`;
  }).join('');
  $('lignes').querySelectorAll('[data-rep]').forEach(i => { const [id, k] = i.dataset.rep.split(':'); i.value = e.reponses[id]?.[k] || ''; });   // texte de l'élève : jamais mis dans le HTML
}
$('lignes').addEventListener('input', ev => { const [id, k] = (ev.target.dataset.rep || '').split(':'); if (!k) return; (e.reponses[id] ||= {})[k] = ev.target.value; ev.target.className = ''; garder(); });
$('ouvrir-carnet').onclick = () => { carnet(); $('carnet').showModal(); };
$('verifier').onclick = () => { verifie = true; carnet(); const f = $('lignes').querySelectorAll('.faux').length, j = $('lignes').querySelectorAll('.juste').length; if (!f && !j) return; f ? Sons.butee() : Sons.bravo(); };
$('fermer-carnet').onclick = () => $('carnet').close();

// ---------- corrigé
function corrige() {
  const b = c.bilan, q = c.piece, L = M.PLAQUE, P = L.piece, signe = x => (x >= .05 ? '+ ' : x <= -.05 ? '− ' : '') + fr(Math.abs(x), 1), t = (x, n) => fr(x, n);
  const col = [['Ts', '°C', p => t(p.Ts, 1)], ['HR', '%', p => t(p.HR, 0)], ['rs', 'g/kg as', p => t(p.rs, 1)], ['Hs', 'kJ/kg as', p => t(p.Hs, 1)], ['Vs', 'm³/kg as', p => t(p.Vs, 3)], ['Th', '°C', p => t(p.Th, 1)], ['Tr', '°C', p => t(p.Tr, 1)],
    ['V', 'm/s', p => t(p.V, 2)], ['S', 'm²', p => p.dims ? t(p.S, 3) : ''], ['qv', 'm³/h', p => p.dims ? t(p.qv, 0) : ''], ['qm', 'kg as/s', p => p.dims ? t(p.qm, 3) : '']];
  const ligne = (n, v, u) => `<tr><td>${n}</td><td>${v} ${u}</td></tr>`;
  $('corrige').innerHTML = `<h2 id="corrige-titre">Corrigé</h2><div class="defile"><table><thead><tr><th>Point</th>${col.map(([n, u]) => `<th>${n}<small>${u}</small></th>`).join('')}</tr></thead><tbody>${M.POINTS.map(p => `<tr><td>${p.n}. ${p.nom}</td>${col.map(k => `<td>${k[2](c.pts[p.id])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <h3>Puissances et eau</h3><div class="defile"><table><tbody>${ligne('Batterie froide', t(b.froid, 1), 'kW')}${ligne('Eau condensée par la batterie froide', t(b.condensats, 1), 'kg/h')}${ligne('Vapeur absorbée par l’air', t(b.vapeur, 1), 'kg/h')}${ligne('Batterie chaude', t(b.chaud, 1), 'kW')}${ligne(b.local >= 0 ? 'Chaleur apportée à la pièce, vapeur comprise' : 'Chaleur enlevée à la pièce, vapeur comprise', t(Math.abs(b.local), 1), 'kW')}</tbody></table></div>
    <p class="notes">Puissance = qm × écart de Hs entre l’entrée et la sortie. Plaques signalétiques : batterie froide ${L.froid} kW, humidificateur ${L.vapeur} kg/h, eau chaude à ${L.eau} °C. Calculs à 100 000 Pa, comme le diagramme du cours. L’échauffement de l’air par les ventilateurs est négligé.</p>
    ${exo() ? '' : `<h3>Pourquoi la température de la pièce change</h3><div class="defile"><table><tbody>${ligne('Air soufflé : qm × 1,006 × (Ts soufflé − Ts pièce)', signe(q.air), 'kW')}${ligne('Murs, toit et vitres', signe(q.murs), 'kW')}${ligne('Air extérieur par les fuites', signe(q.fuites), 'kW')}${ligne(`${e.r.eleves} élèves`, signe(q.eleves), 'kW')}${ligne('Soleil et machines', signe(q.apports), 'kW')}${ligne('<b>Total</b>', `<b>${signe(q.total)}`, 'kW</b>')}</tbody></table></div><p class="notes">Total positif : la pièce se réchauffe. Total négatif : elle se refroidit. Total nul : elle est à l’équilibre. Pièce de ${P.volume} m³, ${P.murs * 1000} W par degré d’écart avec dehors, 70 W et 50 g de vapeur par heure pour chaque élève.</p>`}
    <button class="plein" id="fermer-corrige" type="button">Fermer</button>`;
  $('fermer-corrige').onclick = () => $('corrige').close(); $('corrige').showModal();
}
$('corrige-btn').onclick = corrige;

// ---------- fin de l'exercice
function bilan() {
  const { lignes, note } = M.noter(e.r, Object.fromEntries(Object.entries(e.releves).filter(([id]) => aJour(id))), e.reponses);
  const manque = { vitesse: 'vitesse non relevée sur tous les points', air: 'température et humidité non relevées', S: 'section fausse ou absente', qv: 'débit faux ou absent' };
  $('bilan').innerHTML = `<h2 id="bilan-titre">Ton résultat</h2><p class="note ${note >= 14 ? 'haut' : note >= 10 ? 'moyen' : 'bas'}">${fr(note, note % 1 ? 1 : 0)}<small> / 20</small></p><ul>${lignes.map(l => {
    const m = Object.keys(manque).filter(k => !l.d[k]).map(k => manque[k]); return `<li class="${m.length ? '' : 'bien'}"><b>${M.point(l.id).nom}<em>${fr(l.total, l.total % 1 ? 1 : 0)} / 5</em></b>${m.length ? m.join(', ') + '.' : 'Mesures et calculs justes.'}</li>`;
  }).join('')}</ul><div class="deux"><button type="button" id="b-carnet">Revoir mes calculs</button><button type="button" id="b-corrige">Voir le corrigé</button></div>`;
  $('b-carnet').onclick = () => { $('bilan').close(); verifie = true; carnet(); $('carnet').showModal(); }; $('b-corrige').onclick = () => { $('bilan').close(); corrige(); };
  $('bilan').showModal(); note >= 10 ? Sons.bravo() : Sons.faute();
}
$('termine').onclick = () => {
  const manque = M.DEMANDES.filter(id => moy(id) === null || !e.reponses[id]?.S || !e.reponses[id]?.qv);
  if (manque.length && !confirm(`Il manque des mesures ou des calculs : ${manque.map(id => M.point(id).nom).join(', ')}.\nTerminer quand même ?`)) return;
  e.fini = true; afficher(); garder(); bilan();
};

// ---------- départ
$('situations').innerHTML = [...Object.entries(M.SITUATIONS).map(([k, s]) => [k, s.nom, s.texte]), ['hasard', 'Au hasard', 'Réglages tirés au sort']].map(([k, n, t], i) => `<label><input type="radio" name="situation" value="${k}" ${i ? '' : 'checked'}><span><b>${n}</b>${t}</span></label>`).join('');
if (lienR) { $('choix-situation').hidden = $('choix-mode').hidden = true; $('lien-info').hidden = false; }
else if (code) { $('lien-info').textContent = 'Ce lien est abîmé : demande-le à nouveau à ton professeur. Tu peux quand même t’entraîner.'; $('lien-info').hidden = false; }
function lancer() { construireReglages(); onglets(); c = M.calcul(e.r); choisir(e.actif, true); }
$('depart').querySelector('form').onsubmit = () => {
  const f = new FormData($('depart').querySelector('form')), s = f.get('situation');
  e = lienR ? neuf(lienR, 'exercice') : neuf(s === 'hasard' ? M.hasard() : { ...M.SITUATIONS[s].r }, f.get('mode')); verifie = false; Sons.demarrer(); lancer();
};
$('depart').addEventListener('cancel', ev => ev.preventDefault());
$('recommencer').onclick = () => { if (Object.keys(e.releves).length && !confirm('Effacer toutes tes mesures et recommencer ?')) return; $('depart').showModal(); };
$('son').onclick = () => { const m = $('son').getAttribute('aria-pressed') !== 'true'; $('son').setAttribute('aria-pressed', m); Sons.demarrer(); Sons.muet(m); };

SceneCta.installer(svg);
// le téléphone recharge parfois la page pendant que l'élève prend sa calculatrice : on reprend où il en était
let repris = null; try { repris = JSON.parse(sessionStorage.getItem(CLE)); } catch { /* rien à reprendre */ }
if (repris && repris.code === (code || '') && M.decoder(M.coder(repris.r || {}))) { e = { ...repris, vitesse: repris.vitesse ?? 10, r: { ...M.BASE, ...repris.r } }; lancer(); } else { lancer(); $('depart').showModal(); }
})();
