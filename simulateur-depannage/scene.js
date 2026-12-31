// Dessin du simulateur de dépannage (SVG) : installation et armoire. Aucune règle ici, on affiche l'état calculé par moteur.js.
// Les dégradés viennent de ../simulateur-manometres/scene.js.
const SceneDepannage = (() => {
const { degrades } = Scene.outils;
const GAZ_BP = '#60a5fa', GAZ_HP = '#f87171', LIQ = '#fbbf24';
const T = (x, y, s, t = 22, c = '#e5edf5', plus = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${t}" font-weight="700" fill="${c}" ${plus}>${s}</text>`;
const tube = (d, c) => `<path d="${d}" fill="none" stroke="#5f2f0e" stroke-width="22" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#d67a3a" stroke-width="17" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round"/>`;
const fin = d => `<path d="${d}" fill="none" stroke="#0b1220" stroke-width="7"/><path d="${d}" fill="none" stroke="#c98a5a" stroke-width="4"/>`;
const piece = (n, zone, contenu) => `<g class="piece" data-piece="${n}">${contenu}<rect class="zone" x="${zone[0]}" y="${zone[1]}" width="${zone[2]}" height="${zone[3]}" rx="10"/></g>`;
const helice = (id, x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#0b1626" stroke="#94a3b8" stroke-width="5"/><g transform="translate(${x} ${y})"><g class="helice" data-helice="${id}">${[0, 120, 240].map(a => `<path transform="rotate(${a})" d="M0 0C${r * .15} ${-r * .5} ${r * .55} ${-r * .8} ${r * .62} ${-r * .55}C${r * .6} ${-r * .3} ${r * .3} ${-r * .1} 0 0" fill="#cbd5e1" stroke="#475569" stroke-width="2"/>`).join('')}</g><circle r="${r * .17}" fill="#475569" stroke="#e2e8f0" stroke-width="2"/></g>${[.45, .72].map(k => `<circle cx="${x}" cy="${y}" r="${r * k}" fill="none" stroke="#94a3b8" stroke-opacity=".45" stroke-width="2"/>`).join('')}`;
const boitier = (n, x, y, l, h, titre, sous, coul) => piece(n, [x - 6, y - 6, l + 12, h + 12], `<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="9" fill="url(#i-tole)" stroke="#475569" stroke-width="3"/><rect x="${x}" y="${y}" width="${l}" height="11" rx="5" fill="${coul}"/>${T(x + l / 2, y + h * .56, titre, 27, '#0f172a')}${T(x + l / 2, y + h * .86, sous, 16, '#334155')}`);
const vanne = (c, x, y, m) => piece('vanne' + c, [x - 58, y - 44, 116, 88], `<rect x="${x - 30}" y="${y - 34}" width="60" height="68" rx="9" fill="url(#i-laiton)" stroke="#6b430b" stroke-width="3"/><rect x="${m > 0 ? x + 30 : x - 56}" y="${y - 11}" width="26" height="22" fill="url(#i-acier)" stroke="#475569" stroke-width="2"/>${T(x, y + 9, c, 23, '#5b3a08')}`);

const POINTS = { T1: [240, 497], T2: [240, 800], T3: [372, 1050], T4: [432, 1000], T5: [738, 1205], T6: [870, 972], T7: [870, 812], T8: [700, 300], T9: [486, 300], A1: [520, 445], A2: [66, 285], A3: [570, 1290], A4: [570, 912] };

function creerInstallation(svg) {
  svg.setAttribute('viewBox', '0 0 1000 1400');
  svg.innerHTML = degrades('i') + `
  <!-- chambre froide -->
  <rect x="24" y="56" width="576" height="510" rx="14" fill="url(#i-tole)" stroke="#94a3b8" stroke-width="3"/><rect x="48" y="80" width="528" height="462" rx="6" fill="#12314b"/>
  ${T(180, 122, 'CHAMBRE FROIDE', 24, '#bfe3ff')}
  <!-- tuyauteries -->
  ${tube('M870 1030V300H440', LIQ)}${tube('M240 390V1000', GAZ_BP)}${tube('M335 1050H400V1000H470', GAZ_HP)}${tube('M690 1205H770V1120H820', LIQ)}
  <!-- évaporateur -->
  ${piece('evaporateur', [205, 160, 240, 240], `<rect x="210" y="165" width="232" height="230" rx="6" fill="#33506b" stroke="#94a3b8" stroke-width="3"/>${Array.from({ length: 19 }, (_, i) => `<path d="M${220 + i * 12} 172V388" stroke="#b9c9d8" stroke-width="3"/>`).join('')}<path d="M442 300H225V262H428V224H225V190H428" fill="none" stroke="#d67a3a" stroke-width="11" stroke-linejoin="round"/><path d="M442 340H240V390" fill="none" stroke="#d67a3a" stroke-width="11"/><path d="M225 300V340" stroke="#d67a3a" stroke-width="11"/>
    <g data-givre opacity="0"><rect x="206" y="161" width="240" height="238" rx="16" fill="#f1f8ff" opacity=".93"/>${Array.from({ length: 26 }, (_, i) => `<circle cx="${212 + (i * 37) % 230}" cy="${168 + (i * 61) % 228}" r="${9 + i % 4 * 5}" fill="#fff"/>`).join('')}${T(326, 290, '❄', 70, '#7dbbe8')}</g>`)}
  ${T(326, 152, 'Évaporateur', 20, '#bfe3ff')}
  ${piece('M1', [62, 212, 140, 170], helice('M1', 132, 285, 62) + T(132, 375, 'M1', 24))}
  <!-- détendeur et bulbe -->
  ${piece('detendeur', [508, 222, 66, 130], `<path data-capillaire d="M541 238C541 150 470 440 262 455" fill="none" stroke="#c98a5a" stroke-width="4"/><path d="M516 278L566 322V278L516 322Z" fill="url(#i-laiton)" stroke="#6b430b" stroke-width="3"/><path d="M541 300V262" stroke="#6b430b" stroke-width="8"/><ellipse cx="541" cy="250" rx="28" ry="14" fill="url(#i-acier)" stroke="#475569" stroke-width="2"/><g data-bulbe><rect x="252" y="428" width="19" height="54" rx="8" fill="url(#i-cuivre)" stroke="#5f2f0e" stroke-width="2"/></g>`)}
  ${T(520, 212, 'Détendeur', 19, '#bfe3ff')}
  <g data-givre-bp opacity="0"><path d="M240 410V860" stroke="#f1f8ff" stroke-width="30" stroke-linecap="round" stroke-dasharray="3 26"/><path d="M240 410V860" stroke="#e6f3ff" stroke-width="24"/></g>
  <!-- thermostat -->
  ${fin('M520 100V60H660')}<rect x="510" y="96" width="20" height="50" rx="8" fill="url(#i-acier)"/>
  ${piece('B3', [644, 34, 190, 130], `<rect x="650" y="40" width="178" height="118" rx="12" fill="#1b2a3b" stroke="#94a3b8" stroke-width="3"/><rect x="664" y="54" width="150" height="56" rx="6" fill="#04140b"/><text data-affiche x="732" y="96" text-anchor="middle" font-size="42" font-weight="800" fill="#86efac"></text><circle data-froid cx="680" cy="134" r="8" fill="#334155"/>${T(752, 142, 'B3 θ', 23)}`)}
  <!-- ligne liquide -->
  ${piece('EV1', [812, 580, 172, 118], `<path d="M838 610L902 670V610L838 670Z" transform="rotate(90 870 640)" fill="url(#i-laiton)" stroke="#6b430b" stroke-width="3"/><path d="M880 640H910" stroke="#94a3b8" stroke-width="12"/><rect x="906" y="604" width="70" height="72" rx="8" fill="url(#i-noir)" stroke="#94a3b8" stroke-width="2"/>${T(941, 649, 'EV1', 23)}`)}
  ${piece('voyant', [822, 706, 96, 82], `<circle cx="870" cy="747" r="37" fill="url(#i-laitonH)" stroke="#6b430b" stroke-width="3"/><circle cx="870" cy="747" r="26" fill="#0c3b52"/><g data-bulles>${[[860, 740, 6], [876, 752, 5], [868, 760, 4], [880, 737, 4], [858, 755, 5], [871, 746, 4]].map(([x, y, r], i) => `<circle class="bulle" style="animation-delay:${-i * .13}s" cx="${x}" cy="${y}" r="${r}" fill="#e0f7ff"/>`).join('')}</g><circle cx="870" cy="747" r="6" fill="#22c55e"/>`)}
  ${piece('filtre', [822, 838, 96, 108], `<rect x="834" y="846" width="72" height="92" rx="20" fill="#1e7a46" stroke="#0b3d22" stroke-width="3"/><path d="M870 922V868M856 884L870 866L884 884" fill="none" stroke="#fff" stroke-width="6"/><g data-buee opacity="0"><rect x="834" y="842" width="72" height="36" rx="16" fill="#e6f3ff"/></g>`)}
  ${T(954, 899, 'Filtre', 20)}${T(957, 754, 'Voyant', 20)}
  <!-- pressostats -->
  ${fin('M150 905H205')}${boitier('B5', 40, 862, 112, 84, 'B5', 'BP régul.', '#2563eb')}
  ${fin('M838 1030H790V940H545V905M668 940V905')}${boitier('B1', 490, 822, 112, 84, 'B1', 'HP sécu.', '#dc2626')}${boitier('B2', 616, 822, 112, 84, 'B2', 'HP régul.', '#dc2626')}
  <!-- compresseur -->
  ${piece('M2', [118, 962, 232, 270], `<path d="M130 1080Q130 975 240 975T350 1080V1160Q350 1212 240 1212T130 1160Z" fill="url(#i-noirH)" stroke="#94a3b8" stroke-width="3"/><path d="M130 1096Q240 1130 350 1096" fill="none" stroke="#94a3b8" stroke-width="4"/><path d="M150 1208l-18 22h44M330 1208l18 22h-44" fill="none" stroke="#94a3b8" stroke-width="7"/><g data-givre-m2 opacity="0"><path d="M130 1080Q130 975 240 975T350 1080Q240 1100 130 1080" fill="#f1f8ff" opacity=".85"/></g>${T(240, 1070, 'M2', 34)}${T(240, 1165, 'Compresseur', 22)}`)}
  <!-- condenseur -->
  ${piece('condenseur', [456, 950, 240, 290], `<rect x="462" y="956" width="228" height="278" rx="8" fill="#3b4a5b" stroke="#94a3b8" stroke-width="3"/>${Array.from({ length: 18 }, (_, i) => `<path d="M${473 + i * 12.2} 964V1226" stroke="#c9d5e0" stroke-width="3"/>`).join('')}<path d="M462 1000H676V1040H476V1165H676V1205H690" fill="none" stroke="#d67a3a" stroke-width="10" stroke-linejoin="round"/><g data-sale opacity="0"><rect x="464" y="958" width="224" height="274" rx="8" fill="#5b4a35" opacity=".78"/>${Array.from({ length: 22 }, (_, i) => `<ellipse cx="${476 + (i * 47) % 200}" cy="${970 + (i * 83) % 250}" rx="${14 + i % 3 * 7}" ry="9" fill="#8a7657"/>`).join('')}</g>`)}
  ${piece('M3', [496, 1020, 160, 160], helice('M3', 576, 1100, 70))}${T(576, 1262, 'Condenseur · M3', 21)}
  <!-- bouteille -->
  ${piece('fluide', [806, 1076, 134, 246], `<rect x="812" y="1082" width="122" height="234" rx="42" fill="url(#i-acierH)" stroke="#475569" stroke-width="3"/><path d="M870 1090V1290" stroke="#475569" stroke-width="5" stroke-dasharray="8 7"/>${T(873, 1190, '', 27, '#0f172a', 'data-fluide')}${T(873, 1222, '2,5 kg', 20, '#334155')}`)}${T(873, 1350, 'Bouteille liquide', 21)}
  ${vanne('BP', 240, 905, 1)}${vanne('HP', 870, 1040, -1)}
  <!-- manifold -->
  <g data-manifold><path data-flex="BP" d="M425 760C425 860 330 905 296 905" fill="none" stroke="#2563eb" stroke-width="20" stroke-linecap="round"/><path data-flex="HP" d="M640 690C800 690 760 1000 814 1038" fill="none" stroke="#dc2626" stroke-width="20" stroke-linecap="round"/>
    <rect x="330" y="596" width="350" height="180" rx="22" fill="#111c2b" stroke="#94a3b8" stroke-width="4"/>${[['BP', 418, GAZ_BP], ['HP', 592, GAZ_HP]].map(([c, x, k]) => `<circle cx="${x}" cy="686" r="76" fill="#060d1c" stroke="${k}" stroke-width="7"/>${T(x, 640, c, 21, k)}<text data-valeur="${c}" x="${x}" y="682" text-anchor="middle" font-size="42" font-weight="800" fill="#fff"></text>${T(x, 704, 'bar', 18, '#cbd5e1')}<path d="M${x - 48} 711H${x + 48}" stroke="${k}" stroke-opacity=".5" stroke-width="2"/>${T(x, 740, '', 25, '#fde68a', `data-temp="${c}"`)}`).join('')}</g>
  <!-- points de température -->
  <g data-points>${Object.entries(POINTS).map(([n, [x, y]]) => `<g class="point" data-point="${n}" transform="translate(${x} ${y})"><circle class="cible" r="40" fill="#fff" fill-opacity="0"/><circle class="rond" r="25" fill="${n[0] === 'A' ? '#0369a1' : '#7c2d92'}" stroke="#fff" stroke-width="4"/><text y="1" text-anchor="middle" dominant-baseline="central" font-size="22" font-weight="800" fill="#fff">${n}</text></g>`).join('')}</g>`;
  const q = s => svg.querySelector(s), op = (s, v) => q(s).setAttribute('opacity', Math.max(0, Math.min(1, v)).toFixed(2)), mot = (n, s) => { if (n.textContent !== s) n.textContent = s; };
  return (e, m, ctx) => {
    q('[data-helice=M1]').classList.toggle('tourne', m.ve); q('[data-helice=M3]').classList.toggle('tourne', m.vc);
    q('[data-piece=M2]').classList.toggle('vibre', m.compresseur || m.grogne);
    op('[data-givre]', (e.f.givre - .1) / .6); op('[data-sale]', e.d.fluide.encrasse ? 1 : 0);
    const flot = e.d.fluide.detendeur === 'bulbe' ? 1 : 0; op('[data-givre-bp]', flot * .9); op('[data-givre-m2]', flot);
    q('[data-bulbe]').setAttribute('transform', flot ? 'translate(60 34) rotate(24 261 455)' : ''); q('[data-capillaire]').setAttribute('d', flot ? 'M541 238C541 150 480 420 322 480' : 'M541 238C541 150 470 440 262 455');
    op('[data-buee]', e.f.temps.T7 < 13 && e.f.temps.T6 - e.f.temps.T7 > 5 ? .8 : 0);
    q('[data-bulles]').style.display = m.compresseur && m.ev && e.f.q.bulles ? '' : 'none';
    const allume = Elec.tension(e.r, 'X9:b', 'X11:b') > 100;
    mot(q('[data-affiche]'), allume ? e.f.tch.toFixed(1).replace('.', ',').replace('-', '−') : ''); q('[data-froid]').setAttribute('fill', allume && e.B3 ? '#22d3ee' : '#334155');
    mot(q('[data-fluide]'), e.fluide); const visses = Moteur.visses(e);
    q('[data-manifold]').style.display = visses || e.proc || ctx.outil === 'P' ? '' : 'none';
    for (const c of ['BP', 'HP']) { q(`[data-flex=${c}]`).style.display = visses ? '' : 'none'; mot(q(`[data-valeur=${c}]`), ctx.lecture[c]); mot(q(`[data-temp=${c}]`), ctx.degres[c] + ' °C'); }
    q('[data-points]').style.display = ctx.outil === 'T' ? '' : 'none';
    svg.querySelectorAll('.point').forEach(p => p.classList.toggle('choisi', p.dataset.point === ctx.point));
  };
}

// ============ ARMOIRE ============
const COUL = { ph: '#14171c', n: '#38bdf8', cde: '#ef4444', pe: '#84cc16' };
const G = { G0: 283, G1: 605, G2: 965, G3: 1300 };      // goulottes horizontales
const VM = 581, LARGE = 82, GAUCHE = -36;               // goulotte centrale : le seul passage vertical ; Q1, Q2 et F2 sont décalés à gauche pour lui faire de la place
const LAMPES = { H4: [105, '#f8fafc', 'Sous tension'], H1: [245, '#22c55e', 'Ventil. forcée'], H2: [385, '#ef4444', 'Défaut HP'], H3: [525, '#f59e0b', 'Défaut therm.'] };
const ORDRE = ['X1', 'X2', 'PE', 'X3', 'X4', 'X13', 'X14', 'X5', 'X6', 'X7', 'X8', 'X9', 'X10', 'X11', 'X12'];
const XB = i => 82 + i * 59.6;
const BORNES = {};        // borne : [x, y, goulotte où part le fil]
for (const h in LAMPES) { BORNES[h + ':X1'] = [LAMPES[h][0] - 26, 226, 'G0']; BORNES[h + ':X2'] = [LAMPES[h][0] + 26, 226, 'G0']; }
Object.assign(BORNES, { 'S1:3': [650, 226, 'G0'], 'S1:4': [706, 226, 'G0'], 'S2:3': [790, 226, 'G0'], 'S2:4': [838, 226, 'G0'], 'S2:13': [886, 226, 'G0'], 'S2:14': [934, 226, 'G0'] });
const rang = (c, y, g, l) => l.forEach(([x, b]) => { BORNES[c + ':' + b] = [x + (/^(Q|F2)/.test(c) ? GAUCHE : 0), y, g]; });
rang('Q1', 346, 'G0', [[115, '1'], [175, '3'], [235, '5']]); rang('Q1', 540, 'G1', [[115, '2'], [175, '4'], [235, '6']]);
rang('Q2', 676, 'G1', [[118, '1'], [180, '3'], [242, '5']]); rang('Q2', 894, 'G2', [[118, '2'], [180, '4'], [242, '6']]);
rang('F2', 676, 'G1', [[416, 'N'], [464, '1']]); rang('F2', 894, 'G2', [[416, 'N′'], [464, '2']]);
// KM1 et F1 forment un seul bloc : les bornes 2, 4, 6 du contacteur reçoivent les broches du relais
rang('KM1', 362, 'G0', [[700, '1'], [780, '3'], [860, '5']]); rang('KM1', 428, 'G0', [[740, '13'], [820, '21'], [900, 'A1']]);
rang('KM1', 582, 'G2', [[740, '14'], [820, '22'], [900, 'A2']]); rang('KM1', 636, 'G2', [[700, '2'], [780, '4'], [860, '6']]);
rang('F1', 843, 'G2', [[660, '97'], [740, '98'], [820, '95'], [900, '96']]); rang('F1', 897, 'G2', [[700, '2'], [780, '4'], [860, '6']]);
ORDRE.forEach((x, i) => { BORNES[x + ':h'] = [XB(i), 1066, 'G2']; BORNES[x + ':b'] = [XB(i), 1194, 'G3']; });

// chaque fil garde sa place sur la borne et dans la goulotte
const attache = {}; for (const f of Elec.FILS) for (const b of [f.a, f.b]) (attache[b] ||= []).push(f.id);
const SOUS = ['KM1:14', 'KM1:A2'], CACHE = [674, 918];   // ces fils descendent derrière F1, sous son cache amovible
const decale = (b, id) => { const l = attache[b]; return (l.indexOf(id) - (l.length - 1) / 2) * (SOUS.includes(b) ? 26 : 21); };
// dans une goulotte, deux fils qui se longent n'ont jamais la même voie
const voie = {};
{
  const passe = {}, met = (g, id, a, b) => (passe[g] ||= []).push([Math.min(a, b), Math.max(a, b), id]);
  for (const f of Elec.FILS) {
    const [a, b] = [f.a, f.b].map(k => BORNES[k] && [BORNES[k][2], BORNES[k][0] + decale(k, f.id)]);
    if (!a || !b) continue;
    if (a[0] === b[0]) met(a[0], f.id, a[1], b[1]); else { met(a[0], f.id, a[1], VM); met(b[0], f.id, b[1], VM); met('VM', f.id, G[a[0]], G[b[0]]); }
  }
  for (const g in passe) {
    const fins = [], l = passe[g].sort((a, b) => a[0] - b[0]).map(([d, f, id]) => { let v = fins.findIndex(x => x < d - 10); if (v < 0) v = fins.length; fins[v] = f; return [id, v]; });
    const pas = Math.min(8, ((g === 'VM' ? LARGE : 46) - 8) / fins.length);
    for (const [id, v] of l) voie[g + id] = (v - (fins.length - 1) / 2) * pas;
  }
}
/** Bout de fil : de la borne jusqu'à sa voie dans la goulotte. rep(d) donne un point à la distance d de la borne (repère du fil, pince). */
function bout(b, id) {
  const [x0, y0, g] = BORNES[b], y = G[g] + (voie[g + id] || 0), s = y < y0 ? -1 : 1, x = x0 + decale(b, id), [h, k] = CACHE, sous = SOUS.includes(b);
  return { x, y, g, d: `M${x0} ${y0}L${x} ${y0 + s * 15}${sous ? `V${h}M${x} ${k}` : ''}V${y}`, inverse: `${sous ? `V${k}M${x} ${h}` : ''}V${y0 + s * 15}L${x0} ${y0}`, rep: d => [x, y0 + s * d] };
}
function trace(f) {
  const a = BORNES[f.a] && bout(f.a, f.id), b = BORNES[f.b] && bout(f.b, f.id);
  if (a && b) return { tout: a.d + (a.g === b.g ? '' : `H${VM + voie['VM' + f.id]}V${b.y}`) + `H${b.x}` + b.inverse, bouts: [[f.a, a], [f.b, b]] };
  const p = a || b, borne = a ? f.a : f.b, champ = (a ? f.b : f.a).split(':')[0], [x0, y0] = BORNES[borne], d = `M${x0} ${y0}L${p.x} ${y0 + 15}V`;
  return { tout: d + 1330, bouts: [[borne, { ...p, d: d + G.G3 }]], champ, x: p.x };
}

// ---- façades des appareils, d'après les photos du professeur (Vario, LS1D32, STI, LC1D, LRD)
const VERT = '#00873e', ECRIT = '#3f4349', GRAVE = '#ced8e4';
const tx = (x, y, s, t, c = ECRIT, a = 'middle', g = 700) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${t}" font-weight="${g}" fill="${c}">${s}</text>`;
const bloc = (x, y, l, h, f, r = 6, plus = '') => `<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="${r}" fill="${f}" ${plus}/>`;
const trou = (x, y, r = 18, c = '#15171c') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const marque = (x, y, l, t) => tx(x, y, 'Schneider', t, VERT, 'start', 800) + tx(x + 1, y + t * .72, 'Electric', t * .64, VERT, 'start', 600) + (l ? bloc(x + t * 5.1, y - t * .5, l - t * 5.1, t * .32, '#3da64a', 0) : '');
const repere = (x, y, s) => `${bloc(x - 25, y - 16, 50, 32, '#fffbe6', 4, 'stroke="#64748b" stroke-width="2"')}${tx(x, y + 8, s, 23, '#0f172a', 'middle', 800)}`;
const FACADES = `<linearGradient id="a-noirD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#565c67"/><stop offset=".5" stop-color="#3b4049"/><stop offset="1" stop-color="#2a2e35"/></linearGradient>
  <linearGradient id="a-creme" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfaf5"/><stop offset=".6" stop-color="#f0ede4"/><stop offset="1" stop-color="#d8d5cb"/></linearGradient>
  <linearGradient id="a-blanc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dfe3e7"/><stop offset=".15" stop-color="#fff"/><stop offset=".85" stop-color="#f6f7f8"/><stop offset="1" stop-color="#cdd2d8"/></linearGradient>
  <linearGradient id="a-poignee" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4c50"/><stop offset=".4" stop-color="#232427"/><stop offset="1" stop-color="#101113"/></linearGradient>
  <radialGradient id="a-rouge" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#f4525a"/><stop offset=".55" stop-color="#d81f2a"/><stop offset="1" stop-color="#97101a"/></radialGradient>
  <linearGradient id="a-broche" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a4a22"/><stop offset=".4" stop-color="#f0be96"/><stop offset="1" stop-color="#8a4a22"/></linearGradient>`;

const vario = () => piece('Q1', [84, 324, 256, 238], `
  ${bloc(84, 324, 182, 238, 'url(#a-blanc)', 8, 'stroke="#8d99a6" stroke-width="2"')}${[145, 205].map(x => bloc(x - 7, 326, 14, 36, '#2b3038', 2) + bloc(x - 7, 524, 14, 36, '#2b3038', 2)).join('')}
  ${[115, 175, 235].map(x => trou(x, 346, 17, '#aeb8c2') + trou(x, 540, 17, '#aeb8c2')).join('')}
  ${bloc(92, 366, 166, 154, '#14161a', 12)}${bloc(99, 373, 152, 140, '#fde21a', 5)}
  <path d="M170 377V390" stroke="#14161a" stroke-width="3"/>${tx(188, 389, 'On', 13, '#14161a')}${tx(110, 436, 'Off', 12, '#14161a')}<circle cx="110" cy="446" r="4.500" fill="none" stroke="#14161a" stroke-width="2"/>${tx(104, 498, 'Schneider', 9, '#14161a', 'start', 800)}${tx(104, 507, 'Electric', 8, '#14161a', 'start')}
  <g data-poignee-q1 style="transform-origin:175px 446px"><circle cx="175" cy="449" r="50" fill="#000" opacity=".22"/><circle cx="175" cy="446" r="49" fill="url(#a-rouge)"/><path d="M175 397C205 399 222 420 243 430V462H175Z" fill="url(#a-rouge)"/><rect x="138" y="429" width="107" height="34" rx="6" fill="#c41822" stroke="#8c0f18" stroke-width="2"/><rect x="160" y="441" width="78" height="10" rx="5" fill="#f3f4f6"/><path d="M134 446L146 432H166V460H146Z" fill="#fff" stroke="#b6bcc4" stroke-width="2"/><path d="M144 446L156 439V453Z" fill="none" stroke="#6b7280" stroke-width="2"/></g>
  <g data-cadenas><path d="M214 482v-12a12 12 0 0 1 24 0v12" fill="none" stroke="#64748b" stroke-width="6"/>${bloc(207, 480, 38, 31, '#e0a91b', 5, 'stroke="#7a5200" stroke-width="2"')}<circle cx="226" cy="493" r="4" fill="#3b2a00"/><path d="M226 493v9" stroke="#3b2a00" stroke-width="3"/></g>
  ${repere(306, 446, 'Q1')}`);

const ls1d = () => piece('Q2', [78, 652, 266, 266], `
  ${bloc(78, 652, 204, 266, 'url(#a-noirD)', 8, 'stroke="#1b1e24" stroke-width="2"')}${[149, 211].map(x => `<path d="M${x} 655V704M${x} 868V915" stroke="#1c1f25" stroke-width="4"/>`).join('')}
  ${[118, 180, 242].map((x, i) => trou(x, 676) + trou(x, 894) + tx(x, 709, ['1/L1', '3/L2', '5/L3'][i], 13, GRAVE) + tx(x, 872, ['2/T1', '4/T2', '6/T3'][i], 13, GRAVE)).join('')}
  ${bloc(86, 716, 188, 142, '#101216', 5)}${[118, 180, 242].map((x, i) => bloc(x - 15, 719, 30, 18, i ? '#f3f0e6' : '#c3c9d0', 3, 'stroke="#8b8f96"')).join('')}
  <g data-tiroir="Q2">${bloc(82, 716, 196, 130, 'url(#a-creme)', 6, 'stroke="#b9b5a8"')}
  ${bloc(92, 722, 176, 34, '#262a3e', 3)}<path d="M108 726L96 750H120Z" fill="#facc15"/>${tx(108, 747, '!', 16, '#111')}${tx(195, 737, 'ATTENTION', 15, '#facc15', 'middle', 800)}${tx(195, 750, 'Ne pas manœuvrer en charge', 9.5, '#fff')}
  ${bloc(80, 763, 200, 34, 'url(#a-poignee)', 6)}${[0, 1, 2, 3, 4].map(i => `<circle cx="${104 + i * 38}" cy="780" r="4.500" fill="#050506"/><circle cx="${103 + i * 38}" cy="778.500" r="2" fill="#63666c"/>`).join('')}
  ${marque(92, 815, 178, 15)}${tx(92, 841, 'LS1D32', 12, '#77756d', 'start')}${tx(268, 841, '10 × 38', 12, '#77756d', 'end')}<path d="M152 837H206" stroke="#77756d" stroke-width="1.500"/>${bloc(163, 832, 32, 10, 'none', 1, 'stroke="#77756d" stroke-width="1.500"')}</g>
  ${repere(315, 785, 'Q2')}`);

const sti = () => piece('F2', [384, 652, 176, 266], `
  ${bloc(390, 652, 100, 266, 'url(#a-blanc)', 6, 'stroke="#9aa3ad" stroke-width="2"')}${[676, 894].map(y => trou(416, y, 18, '#50565e') + trou(464, y, 18, '#50565e')).join('')}
  ${tx(416, 709, 'N', 15)}<path d="M426 704H474" stroke="${ECRIT}" stroke-width="1.500"/>${tx(416, 872, 'N', 15)}<path d="M426 867H474" stroke="${ECRIT}" stroke-width="1.500"/>
  ${bloc(400, 826, 80, 30, '#15171b', 3)}${bloc(449, 829, 26, 24, '#f3f0e6', 3, 'stroke="#8b8f96" data-cartouche')}
  <g data-tiroir="F2">${bloc(394, 718, 92, 118, 'url(#a-blanc)', 6, 'stroke="#aab2bb" stroke-width="2"')}${marque(400, 737, 0, 14)}${tx(400, 764, 'STI', 13, ECRIT, 'start')}
  <rect x="404" y="770" width="80" height="36" rx="5" fill="#000" opacity=".16"/>${bloc(402, 767, 84, 35, '#fff', 5, 'stroke="#b7bec6" stroke-width="2"')}<path d="M408 797H480" stroke="#dde1e6" stroke-width="3"/><circle cx="462" cy="815" r="4" fill="#23262b"/>${bloc(414, 822, 54, 10, '#4b5159', 2)}<path d="M416 827H466" stroke="#cfd4da" stroke-width="2"/></g>
  ${repere(527, 785, 'F2')}`);

const lc1d = () => piece('KM1', [636, 328, 288, 332], `
  ${bloc(662, 320, 236, 20, '#4a505b', 6)}${bloc(636, 330, 288, 328, 'url(#a-noirD)', 9, 'stroke="#1b1e24" stroke-width="2"')}${[740, 820].map(x => `<path d="M${x} 334V392" stroke="#1c1f25" stroke-width="5"/>`).join('')}
  ${[700, 780, 860].map((x, i) => trou(x, 362) + trou(x, 636) + tx(x, 392, ['1/L1', '3/L2', '5/L3'][i], 13.5, GRAVE) + tx([678, 801, 839][i], [641, 634, 651][i], ['2/T1', '4/T2', '6/T3'][i], 12.5, GRAVE, ['end', 'start', 'end'][i])).join('')}
  ${bloc(644, 398, 272, 218, 'url(#a-creme)', 8, 'stroke="#b9b5a8"')}${[740, 820, 900].map(x => trou(x, 428, 17, '#b9b5a8') + trou(x, 582, 17, '#b9b5a8')).join('')}
  ${['13 NO', '21 NC', 'A1'].map((s, i) => tx([740, 820, 900][i], 459, s, 13)).join('')}${['14 NO', '22 NC', 'A2'].map((s, i) => tx([701, 820, 868][i], [587, 612, 587][i], s, 13)).join('')}${tx(652, 433, 'LC1D09', 14, '#77756d', 'start')}
  ${bloc(650, 464, 272, 96, 'url(#a-creme)', 7, 'stroke="#c6c2b5" stroke-width="2"')}${marque(662, 485, 248, 19)}
  ${bloc(724, 505, 112, 24, '#23273c', 3)}<g data-noyau>${bloc(738, 508, 34, 18, '#5d679f', 2)}${bloc(788, 508, 34, 18, '#5d679f', 2)}</g>${bloc(724, 533, 112, 24, '#fff', 3, 'stroke="#bdb9ac" stroke-width="2"')}${tx(780, 552, 'KM1', 19, '#0f172a', 'middle', 800)}`);

// graduation de la molette du LRD10 : 4 A à gauche, 6 A à droite
const angle = a => 180 + 215 * (a - 4) / 2;
const polaire = (x, y, r, a) => [x + r * Math.cos(a * Math.PI / 180), y + r * Math.sin(a * Math.PI / 180)];
const lrd = () => piece('F1', [636, 662, 288, 256], `
  ${[700, 780, 860].map(x => bloc(x - 6, 648, 12, 34, 'url(#a-broche)', 2)).join('')}${[740, 820].map(x => bloc(x - 6, 663, 12, 18, '#343942', 3)).join('')}
  ${bloc(636, 674, 288, 244, 'url(#a-noirD)', 9, 'stroke="#1b1e24" stroke-width="2"')}${bloc(642, 682, 278, 124, 'url(#a-creme)', 7, 'stroke="#b9b5a8"')}
  ${marque(652, 700, 200, 17)}${repere(890, 700, 'F1')}${bloc(650, 716, 166, 84, '#dcdedb', 5, 'stroke="#aeb0ad" stroke-width="1.500"')}${tx(657, 731, 'LRD10', 13, '#5b5e63', 'start')}
  ${[4, 4.5, 5, 5.5, 6].map(a => { const [x1, y1] = polaire(706, 768, 20, angle(a)), [x2, y2] = polaire(706, 768, 25, angle(a)), [x3, y3] = polaire(706, 768, 33, angle(a)); return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#33363b" stroke-width="2"/>${a % 1 ? '' : tx(x3.toFixed(1), (y3 + 5).toFixed(1), a, 14, '#111')}`; }).join('')}
  <circle cx="706" cy="768" r="19" fill="#8f938f"/><g data-molette style="transform-origin:706px 768px"><circle cx="706" cy="768" r="17" fill="#f3f3ee"/><path d="M696 768H716M706 758V778" stroke="#7b7e7b" stroke-width="5"/><path d="M724 768L714 763V773Z" fill="#c81e1e"/></g>
  ${bloc(764, 726, 42, 22, '#18224a', 3)}<rect data-declenche x="767" y="729" width="16" height="16" rx="2" fill="#eceef0"/>${tx(776, 762, '0', 12)}${tx(796, 762, '1', 12)}${bloc(764, 768, 42, 24, '#f7f7f2', 3, 'stroke="#85888c" stroke-width="1.500"')}${bloc(767, 782, 36, 8, '#18224a', 1)}
  ${tx(876, 743, 'RESET', 12.5, VERT, 'end')}${bloc(882, 724, 32, 30, '#a9a69c', 4)}<rect data-rearm x="884" y="725" width="28" height="26" rx="4" fill="#2450b4"/>${tx(876, 784, 'STOP', 12.5, VERT, 'end')}${bloc(882, 765, 32, 30, '#a9a69c', 4)}${bloc(884, 766, 28, 26, '#d02029', 4)}
  ${bloc(642, 808, 278, 60, 'url(#a-creme)', 5, 'stroke="#b9b5a8"')}${[660, 740, 820, 900].map((x, i) => trou(x, 843, 16, '#b9b5a8') + tx([664, 740, 820, 898][i], 821, ['97 NO', '98 NO', '95 NC', '96 NC'][i], 12.5)).join('')}
  ${[700, 780, 860].map((x, i) => trou(x, 897) + tx(x, 879, ['2/T1', '4/T2', '6/T3'][i], 12, GRAVE)).join('')}`);

function creerArmoire(svg) {
  svg.setAttribute('viewBox', '0 0 1000 1400');
  const T0 = Elec.FILS.map(f => [f, trace(f)]);
  const goulotte = (x, y, l, h) => `<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="4" fill="#9fb0c1" fill-opacity=".66" stroke="#64748b" stroke-width="2" pointer-events="none"/>`;
  svg.innerHTML = degrades('a') + `<defs>${FACADES}</defs>
  <rect x="6" y="6" width="988" height="1388" rx="16" fill="url(#a-acier)" stroke="#475569" stroke-width="4"/><rect x="22" y="258" width="956" height="1100" rx="6" fill="#dfe6ed"/>
  <rect x="22" y="22" width="956" height="232" rx="10" fill="#33475c"/>${T(70, 48, 'Porte', 18, '#a9bccd')}
  ${[[26, 432, 508], [26, 772, 508], [628, 496, 330], [30, 1118, 940]].map(([x, y, l]) => `<rect x="${x}" y="${y}" width="${l}" height="26" fill="#aab6c2" stroke="#7b8896"/>`).join('')}
  <g pointer-events="none" transform="translate(${GAUCHE} 0)"><path d="M452 376L520 492H384Z" fill="#fde21a" stroke="#14161a" stroke-width="7" stroke-linejoin="round"/><path d="M462 408L438 446H454L444 478L470 438H454Z" fill="#14161a"/>${tx(452, 526, 'Danger électrique', 17, '#0f172a')}</g>
  ${Object.entries(LAMPES).map(([h, [x, c, t]]) => piece(h, [x - 62, 58, 124, 142], `<circle cx="${x}" cy="102" r="36" fill="#0f172a" stroke="#cbd5e1" stroke-width="4"/><circle data-lampe="${h}" data-c="${c}" cx="${x}" cy="102" r="28" fill="#475569"/>${T(x, 166, h, 24)}${T(x, 190, t, 17, '#cbd5e1')}`)).join('')}
  ${[['S1', 678, 'Arrêt · Marche'], ['S2', 862, 'Auto · Forcé']].map(([s, x, t]) => piece(s, [x - 72, 58, 144, 142], `<circle cx="${x}" cy="102" r="37" fill="#0f172a" stroke="#cbd5e1" stroke-width="4"/><g data-bouton="${s}" style="transform-origin:${x}px 102px"><rect x="${x - 9}" y="68" width="18" height="68" rx="7" fill="#e2e8f0"/><path d="M${x} 72v18" stroke="#dc2626" stroke-width="5"/></g>${T(x, 166, s, 24)}${T(x, 190, t, 17, '#cbd5e1')}`)).join('')}
  <g transform="translate(${GAUCHE} 0)">${vario()}${ls1d()}${sti()}</g>${lc1d()}${lrd()}
  ${ORDRE.map((x, i) => { const cx = XB(i), pe = x === 'PE'; return piece(x, [cx - 27, 1092, 54, 76], `<rect x="${cx - 27}" y="1034" width="54" height="192" rx="4" fill="${pe ? '#a3d94a' : i < 2 || (i > 2 && i < 7) ? '#d6c9a8' : '#c9d3dd'}" stroke="#475569" stroke-width="2"/>${pe ? '<path d="M' + (cx - 6) + ' 1036v188" stroke="#facc15" stroke-width="12"/>' : ''}<rect x="${cx - 25}" y="1112" width="50" height="36" rx="4" fill="#fff"/>${T(cx, 1138, x, 22, '#0f172a')}`); }).join('')}
  <g fill="none" stroke-linejoin="round" data-dessous pointer-events="none">${T0.map(([f, t]) => `<path data-trace="${f.id}" d="${t.tout}" stroke="${COUL[f.nature]}" stroke-width="5.500"/>`).join('')}</g>
  ${[G.G0, G.G2, G.G3].map(y => goulotte(24, y - 23, 952, 46)).join('')}${goulotte(VM - LARGE / 2, 306, LARGE, 636)}${goulotte(24, G.G1 - 23, VM - LARGE / 2 - 24, 46)}
  <g data-surligne fill="none" pointer-events="none"></g>
  <g fill="none">${T0.flatMap(([f, t]) => t.bouts.map(([, p]) => `<g class="fil" data-fil="${f.id}"><path d="${p.d}" stroke="#fff" stroke-opacity="0" stroke-width="17"/>${f.nature === 'ph' ? `<path d="${p.d}" stroke="#e2e8f0" stroke-opacity=".6" stroke-width="10"/>` : ''}<path class="ame" d="${p.d}" stroke="${COUL[f.nature]}" stroke-width="7"/></g>`)).join('')}</g>
  ${T0.flatMap(([f, t]) => t.bouts.map(([, p]) => `<g pointer-events="none" transform="translate(${p.rep(31).join(' ')})"><rect x="-10" y="-9" width="20" height="18" rx="3" fill="#fffbe6" stroke="#a8a29e"/><text y="1" text-anchor="middle" dominant-baseline="central" font-size="13.500" font-weight="800" fill="#1c1917">${f.n}</text></g>`)).join('')}
  ${T0.filter(([, t]) => t.champ).map(([f, t]) => `<text x="${t.x}" y="${1338 + attache[t.bouts[0][0]].indexOf(f.id) % 2 * 14}" text-anchor="middle" font-size="14" font-weight="800" fill="#0f172a" pointer-events="none">${t.champ}</text>`).join('')}
  ${['X1', 'X2'].map((x, i) => `<path d="M${XB(i)} 1194V1330" stroke="${i ? COUL.n : COUL.ph}" stroke-width="7"/>`).join('')}${T(112, 1348, 'Réseau', 15, '#0f172a')}
  ${Object.entries(BORNES).map(([b, [x, y]]) => `<g class="borne" data-borne="${b}" transform="translate(${x} ${y})"><circle class="cible" r="21" fill="#fff" fill-opacity="0"/><circle r="13" fill="url(#a-hexA)" stroke="#334155" stroke-width="2"/><path d="M-7 -4L7 4M4 -7L-4 7" stroke="#475569" stroke-width="3"/>${b[0] === 'H' || b[0] === 'S' ? `<text y="-17" text-anchor="middle" font-size="16" font-weight="800" fill="#e2e8f0">${b.split(':')[1]}</text>` : ''}</g>`).join('')}
  <g data-pinces pointer-events="none"></g>`;
  const q = s => svg.querySelector(s); let vu = '';
  return (e, m, ctx) => {
    for (const h in LAMPES) { const l = q(`[data-lampe=${h}]`); l.setAttribute('fill', m[h] ? l.dataset.c : '#475569'); l.classList.toggle('allume', m[h]); }
    q('[data-bouton=S1]').style.transform = `rotate(${e.S1 ? 40 : -40}deg)`; q('[data-bouton=S2]').style.transform = `rotate(${e.S2 ? 40 : -40}deg)`;
    q('[data-poignee-q1]').style.transform = `rotate(${e.Q1 ? 90 : 0}deg)`; q('[data-cadenas]').style.display = e.cadenas ? '' : 'none';
    for (const n of ['Q2', 'F2']) q(`[data-tiroir=${n}]`).setAttribute('transform', e[n] ? '' : `translate(0 ${n === 'Q2' ? 12 : -8})`);
    q('[data-cartouche]').style.display = e.F2 ? 'none' : '';
    q('[data-noyau]').setAttribute('transform', m.KM1 ? 'translate(0 11)' : ''); q('[data-noyau]').setAttribute('opacity', m.KM1 ? .45 : 1);
    q('[data-molette]').style.transform = `rotate(${angle(e.reglage)}deg)`; q('[data-declenche]').setAttribute('fill', e.F1 ? '#facc15' : '#eceef0'); q('[data-declenche]').setAttribute('x', e.F1 ? 787 : 767);
    const cle = [ctx.rouge, ctx.noire, ctx.pince, ctx.suivi].join('|'); if (cle === vu) return; vu = cle;
    const pointe = (b, c, d) => BORNES[b] ? `<g transform="translate(${BORNES[b][0]} ${BORNES[b][1]})"><path d="M0 0L${d * 34} -46" stroke="${c}" stroke-width="15" stroke-linecap="round"/><path d="M0 0L${d * 9} -12" stroke="#e5e7eb" stroke-width="7" stroke-linecap="round"/><circle r="20" fill="none" stroke="${c}" stroke-width="5"/></g>` : '';
    const f = Elec.FIL[ctx.pince]; let pince = '';
    if (f) { const [x, y] = T0.find(x => x[0] === f)[1].bouts[0][1].rep(52); pince = `<circle cx="${x}" cy="${y}" r="24" fill="none" stroke="#f97316" stroke-width="10"/><circle cx="${x}" cy="${y}" r="24" fill="none" stroke="#fff" stroke-width="2"/>`; }
    q('[data-pinces]').innerHTML = pince + pointe(ctx.rouge, '#dc2626', 1) + pointe(ctx.noire, '#111827', -1);
    const s = Elec.FIL[ctx.suivi || ctx.pince]; q('[data-surligne]').innerHTML = s ? `<path d="${T0.find(x => x[0] === s)[1].tout}" stroke="#fde047" stroke-width="15" stroke-opacity=".85"/><path d="${T0.find(x => x[0] === s)[1].tout}" stroke="${COUL[s.nature]}" stroke-width="7"/>` : '';
  };
}
return { creerInstallation, creerArmoire, BORNES, COUL };
})();
