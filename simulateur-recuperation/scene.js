// Dessin des simulateurs de récupération (SVG). Aucune règle ici : on affiche l'état calculé par moteur.js.
// Les dégradés viennent de ../simulateur-manometres/scene.js.
const SceneRecup = (() => {
const { degrades, GAZ, BLEU, ROUGE, JAUNE } = Scene.outils, NOIR = '#475569';
const virgule = (x, n = 1) => (Math.abs(x) < .5 * 10 ** -n ? 0 : x).toFixed(n).replace('.', ',').replace('-', '−');

const enPlus = id => `<defs>
  <radialGradient id="${id}-ecranB" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#15315f"/><stop offset="1" stop-color="#060d1c"/></radialGradient>
  <radialGradient id="${id}-ecranR" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#4a1420"/><stop offset="1" stop-color="#16060b"/></radialGradient>
  <linearGradient id="${id}-fonte" x2="0" y2="1"><stop offset="0" stop-color="#8b9b94"/><stop offset=".3" stop-color="#5f716a"/><stop offset="1" stop-color="#2a3733"/></linearGradient>
  <linearGradient id="${id}-coque" x2="0" y2="1"><stop offset="0" stop-color="#3b82f6"/><stop offset=".5" stop-color="#1d4ed8"/><stop offset="1" stop-color="#172f73"/></linearGradient>
  <linearGradient id="${id}-facade" x2="0" y2="1"><stop offset="0" stop-color="#fcc33f"/><stop offset=".5" stop-color="#f0a81c"/><stop offset="1" stop-color="#cf860c"/></linearGradient>
  <linearGradient id="${id}-dome" x2="1" y2="0"><stop offset="0" stop-color="#a86a06"/><stop offset=".3" stop-color="#ffd75e"/><stop offset=".6" stop-color="#eab308"/><stop offset="1" stop-color="#8a5a05"/></linearGradient>
  <linearGradient id="${id}-gris" x2="1" y2="0"><stop offset="0" stop-color="#59636f"/><stop offset=".3" stop-color="#c3ccd6"/><stop offset=".6" stop-color="#8b96a3"/><stop offset="1" stop-color="#4b5561"/></linearGradient></defs>`;

const zone = (x, y, l, h) => `<rect class="zone" x="${x}" y="${y}" width="${l}" height="${h}"/>`;
const piece = (nom, z, d, plus = '') => `<g class="piece" data-piece="${nom}" ${plus}>${zone(...z)}${d}</g>`;
const mot = (x, y, s, coul = '#cbd5e1', t = 21, ancre = 'middle') => `<text x="${x}" y="${y}" text-anchor="${ancre}" font-size="${t}" font-weight="700" fill="${coul}">${s}</text>`;
const pastille = (attr, x, y, l = 112) => `<g ${attr} class="etat" transform="translate(${x} ${y})"><rect x="${-l / 2}" y="-18" width="${l}" height="36" rx="18"/><text y="1" text-anchor="middle" dominant-baseline="central" font-size="21" font-weight="800" fill="#fff"></text></g>`;
const flexible = nom => `<path data-f="${nom}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="27" transform="translate(3 5)"/><path data-f="${nom}" data-gaine="${nom}" fill="none" stroke-width="23"/><path data-f="${nom}" data-gaz="${nom}" fill="none" stroke-width="10"/>`;
const volant = (nom, x, y, r, grad) => piece(nom, [x - 52, y - 52, 104, 104], `<g data-volant="${nom}" data-x="${x}" data-y="${y}"><circle cx="${x}" cy="${y}" r="${r}" fill="url(#s-${grad})" stroke="#0b1220" stroke-width="3"/>
  ${Array.from({ length: 10 }, (_, k) => `<path d="M${x} ${y - r}v8" stroke="#fff" stroke-opacity=".45" stroke-width="4" transform="rotate(${k * 36} ${x} ${y})"/>`).join('')}<path d="M${x - r / 2} ${y}h${r}M${x} ${y - r / 2}v${r}" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>`);
// vanne quart de tour, dessinée à l'origine ; poignée ouverte dans l'axe, en travers = fermée
const quart = (nom, cote) => `<g data-quart="${nom}">${piece(nom, [cote > 0 ? -50 : -78, -58, 128, 116], `<rect x="-21" y="-40" width="42" height="80" rx="8" fill="url(#s-acierH)" stroke="#475569" stroke-width="2"/><path d="M-21 -25h42M-21 25h42" stroke="#475569" stroke-opacity=".5" stroke-width="3"/>
  <g data-poignee="${nom}" data-cote="${cote}"><rect x="-10" y="-84" width="20" height="96" rx="10" fill="url(#s-orange)" stroke="#8a3506" stroke-width="2"/><circle r="14" fill="#334155"/><circle r="6" fill="#94a3b8"/></g>`)}</g>`;
const ecrou = (x, y, l, h) => `<rect x="${x - l / 2}" y="${y}" width="${l}" height="${h}" rx="7" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/><path d="M${x - l / 4} ${y + 4}v${h - 8}M${x} ${y + 4}v${h - 8}M${x + l / 4} ${y + 4}v${h - 8}" stroke="#6b430b" stroke-opacity=".6" stroke-width="3"/>`;

// ============ ÉCRAN ROND DU MANIFOLD ÉLECTRONIQUE ============
function ecran(id, cx, cy, r, nom, max) {
  const bp = nom === 'BP', c = bp ? '#60a5fa' : '#f87171', R = r * .82, a0 = .75 * Math.PI, a1 = 2.25 * Math.PI;
  const p = a => `${(cx + R * Math.cos(a)).toFixed(1)} ${(cy + R * Math.sin(a)).toFixed(1)}`, arc = `M${p(a0)}A${R} ${R} 0 1 1 ${p(a1)}`;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id}-ecran${bp ? 'B' : 'R'})" stroke="#64748b" stroke-width="3"/><path d="${arc}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="${r * .1}"/>
    <path data-arc="${nom}" data-max="${max}" d="${arc}" pathLength="100" fill="none" stroke="${c}" stroke-width="${r * .1}"/>
    <text x="${cx}" y="${cy - r * .28}" font-size="${r * .27}" font-weight="800" fill="${c}" text-anchor="middle">${nom}</text>
    <text data-valeur="${nom}" x="${cx}" y="${cy + r * .2}" font-size="${r * .5}" font-weight="800" fill="#fff" text-anchor="middle" style="font-variant-numeric:tabular-nums"></text>
    <text x="${cx}" y="${cy + r * .48}" font-size="${r * .2}" fill="#cbd5e1" text-anchor="middle">bar</text>`;
}
function manifold(M, max) {
  const { bp, c, hp, y, ecrans: [e1, e2, ye, r], volants: [v1, v2, yv] } = M, b0 = bp - 95, b1 = hp + 95;
  return `<rect x="${v1}" y="${yv - 11}" width="${v2 - v1}" height="22" fill="url(#s-acier)"/><rect x="${b0 + 5}" y="${yv - 24}" width="${b1 - b0}" height="70" rx="16" fill="#000" opacity=".35"/>
  <rect x="${e1 - r - 22}" y="${ye - r - 16}" width="${e2 - e1 + 2 * r + 44}" height="${2 * r + 48}" rx="30" fill="url(#s-coque)" stroke="#0f1b2e" stroke-width="2"/><rect x="${e1 - r - 8}" y="${ye - r - 6}" width="${e2 - e1 + 2 * r + 16}" height="${2 * r + 28}" rx="22" fill="url(#s-noir)"/>
  <rect x="${b0}" y="${yv - 34}" width="${b1 - b0}" height="68" rx="15" fill="url(#s-corps)" stroke="#0f1b2e" stroke-width="2"/>
  ${ecran('s', e1, ye, r, 'BP', max[0])}${ecran('s', e2, ye, r, 'HP', max[1])}<circle cx="${c}" cy="${yv}" r="20" fill="#0b1220" stroke="#cbd5e1" stroke-width="4"/><circle cx="${c}" cy="${yv}" r="14" data-gaz-rond/>
  ${[[bp, BLEU], [c, JAUNE], [hp, ROUGE]].map(([x, k]) => `<rect x="${x - 16}" y="${yv + 32}" width="32" height="26" rx="4" fill="url(#s-laitonH)"/><rect x="${x - 14}" y="${yv + 50}" width="28" height="10" fill="${k}"/>`).join('')}
  ${volant('volBP', v1, yv, 38, 'volB')}${volant('volHP', v2, yv, 38, 'volR')}${pastille('data-etat="volBP"', v1, yv + 62)}${pastille('data-etat="volHP"', v2, yv + 62)}`;
}

// ============ LES DEUX INSTALLATIONS ============
const disjoncteur = (x, y) => piece('disj', [x - 8, y - 8, 116, 136], `<rect x="${x}" y="${y}" width="100" height="112" rx="10" fill="url(#s-tole)" stroke="#64748b" stroke-width="3"/><rect x="${x + 24}" y="${y + 12}" width="52" height="66" rx="5" fill="#1e293b"/><g data-manette></g>
  ${mot(x + 50, y + 100, 'Disjoncteur', '#334155', 16)}<g data-cadenas><path d="M${x + 66} ${y + 48}v-12a13 13 0 0 1 26 0v12" fill="none" stroke="#cbd5e1" stroke-width="6"/><rect x="${x + 60}" y="${y + 46}" width="38" height="32" rx="5" fill="#dc2626" stroke="#7c1212" stroke-width="2"/><circle cx="${x + 79}" cy="${y + 61}" r="5" fill="#fff"/></g>`);
const vanneClim = (nom, y, r) => piece(nom, [288, y - 58, 126, 116], `<rect x="272" y="${y - r * .55}" width="60" height="${r * 1.1}" fill="url(#s-laiton)"/><rect x="380" y="${y - 9}" width="52" height="18" fill="url(#s-cuivre)"/>
  <circle cx="350" cy="${y}" r="${r}" fill="url(#s-hexL)" stroke="#6b430b" stroke-width="2"/><circle cx="350" cy="${y}" r="${r * .66}" fill="#3b2a0b"/><g data-tige6="${nom}" data-y="${y}"><circle cx="350" cy="${y}" r="${r * .56}" fill="url(#s-hexA)"/><polygon points="${[0, 60, 120, 180, 240, 300].map(a => `${(350 + r * .34 * Math.cos(a * Math.PI / 180)).toFixed(1)},${(y + r * .34 * Math.sin(a * Math.PI / 180)).toFixed(1)}`).join(' ')}" fill="#0f172a"/></g>`);

const CLIM = {
  manifold: { bp: 640, c: 735, hp: 830, y: 350, ecrans: [650, 820, 118, 78], volants: [492, 948, 290] }, max: [15, 50], xLibre: 650,
  centre: 'M735 350C735 460 650 460 650 560', filtre: [230, 640], fiche: [30, 575], vannes: {},
  dessin: () => `
  ${piece('arret', [20, 24, 258, 344], `<rect x="32" y="40" width="248" height="330" rx="16" fill="#000" opacity=".35"/><rect x="25" y="30" width="248" height="330" rx="16" fill="url(#s-tole)" stroke="#94a3b8" stroke-width="2"/><rect x="25" y="340" width="248" height="20" rx="8" fill="#64748b"/>
    ${mot(149, 66, 'R32 · 0,90 kg', '#b91c1c', 24)}<circle cx="135" cy="190" r="100" fill="#cbd5e1"/><circle cx="135" cy="190" r="94" fill="#17212f"/>
    <g class="helice" data-helice style="transform-origin:135px 190px">${[0, 120, 240].map(a => `<path d="M135 190C118 150 128 114 156 102C172 124 167 160 135 190Z" fill="#93a4b8" stroke="#475569" stroke-width="2" transform="rotate(${a} 135 190)"/>`).join('')}<circle cx="135" cy="190" r="14" fill="#cbd5e1"/></g>
    ${[80, 58, 36].map(r => `<circle cx="135" cy="190" r="${r}" fill="none" stroke="#94a3b8" stroke-width="3" opacity=".75"/>`).join('')}${[0, 45, 90, 135].map(a => `<path d="M41 190h188" stroke="#94a3b8" stroke-width="3" opacity=".75" transform="rotate(${a} 135 190)"/>`).join('')}${mot(149, 324, 'Unité extérieure', '#334155', 23)}`)}
  <path d="M424 110H432Q444 110 444 98V0M424 235H444Q468 235 468 211V0" fill="none" stroke="#0a0f16" stroke-width="27"/><path d="M424 110H432Q444 110 444 98V0M424 235H444Q468 235 468 211V0" fill="none" stroke="#2d3746" stroke-width="22"/>
  ${vanneClim('liq', 110, 36)}${vanneClim('gaz', 235, 44)}${pastille('data-etat="liq"', 350, 166)}${pastille('data-etat="gaz"', 350, 180 + 12)}
  ${piece('prise', [298, 282, 104, 92], `<rect x="337" y="274" width="26" height="62" fill="url(#s-laitonH)"/><path d="M336 300l28 4M336 309l28 4M336 318l28 4" stroke="#7a4d0d" stroke-width="3"/><g data-bouchon="prise">${ecrou(350, 306, 44, 44)}</g>`)}
  ${flexible('bp')}
  <g data-connecteur>${piece('connecteur', [302, 330, 100, 120], `${ecrou(350, 330, 62, 40)}<rect x="327" y="368" width="46" height="64" rx="7" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/>`)}
    ${piece('robinet', [196, 338, 106, 112], `<rect x="300" y="389" width="30" height="20" fill="url(#s-laiton)"/><g data-molette><rect x="252" y="362" width="42" height="72" rx="9" fill="url(#s-volB)" stroke="#172f73" stroke-width="2"/><g data-stries></g></g>`)}
    ${pastille('data-etat="robinet"', 200, 398)}</g>
  ${disjoncteur(28, 408)}`,
};
const rotalock = (c, x, m) => {   // m = 1 : tige vers la droite
  const r = (d, y, l, h, plus) => `<rect x="${m > 0 ? x + d : x - d - l}" y="${y}" width="${l}" height="${h}" ${plus}/>`;
  return `<rect x="${m > 0 ? 0 : x + 48}" y="564" width="${m > 0 ? x - 48 : 1000 - x - 48}" height="22" fill="url(#s-cuivre)"/><path data-ligne="${c}" d="M${m > 0 ? 0 : x + 48} 575H${m > 0 ? x - 48 : 1000}" stroke-width="8"/>
  ${piece('tige' + c, [m > 0 ? x + 54 : x - 170, 520, 116, 110], `${r(48, 557, 18, 36, 'fill="url(#s-noir)"')}<g data-tige="${c}">${r(50, 565, 74, 20, 'fill="url(#s-acier)" stroke="#475569" stroke-width="1.5"')}${r(106, 561, 24, 28, 'rx="3" fill="url(#s-acier)" stroke="#334155" stroke-width="2"')}</g>`)}
  ${piece('prise' + c, [x - 54, 462, 108, 78], `<rect x="${x - 13}" y="492" width="26" height="54" fill="url(#s-laitonH)"/><path d="M${x - 14} 500l28 4M${x - 14} 509l28 4M${x - 14} 518l28 4" stroke="#7a4d0d" stroke-width="3"/><g data-bouchon="prise${c}">${ecrou(x, 482, 44, 44)}</g>`)}
  <rect x="${x - 50}" y="538" width="100" height="76" rx="10" fill="url(#s-laiton)" stroke="#6b430b" stroke-width="2"/><rect x="${x - 38}" y="612" width="76" height="30" rx="6" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/>${mot(x, 584, c, '#5b3a08', 24)}
  <g data-bas="${c}">${flexible('bas' + c)}<g data-boutbas="${c}">${ecrou(0, 0, 50, 44)}</g></g>${quart('v' + c, -m)}${pastille(`data-etat="v${c}"`, x + m * 118, 400)}${pastille(`data-prise="${c}"`, x + m * 114, 488, 172)}`;
};
const ROTALOCK = {
  manifold: { bp: 420, c: 500, hp: 580, y: 314, ecrans: [422, 578, 100, 72], volants: [262, 738, 254] }, max: [10, 30], xLibre: 500,
  centre: 'M500 314V560', filtre: [610, 470], fiche: [348, 420], vannes: { vBP: [150, 400], vHP: [850, 400] },
  dessin: () => `
  <rect x="42" y="644" width="180" height="76" rx="22" fill="url(#s-fonte)" stroke="#1e2926" stroke-width="2"/>${Array.from({ length: 7 }, (_, k) => `<path d="M${62 + k * 14} 650v64" stroke="#1e2926" stroke-opacity=".5" stroke-width="4"/>`).join('')}<rect x="190" y="636" width="132" height="86" rx="12" fill="url(#s-fonte)" stroke="#1e2926" stroke-width="2"/><circle cx="290" cy="696" r="15" fill="#0b1220" stroke="#cbd5e1" stroke-width="3"/><path d="M276 696a14 14 0 0 0 28 0z" fill="#d9a036"/>
  <rect x="678" y="636" width="290" height="50" rx="25" fill="url(#s-acier)" stroke="#475569" stroke-width="2"/><rect x="724" y="645" width="200" height="32" rx="6" fill="#f8fafc" opacity=".85"/>${mot(824, 668, 'Stockage · 6,00 kg', '#1e293b', 21)}${mot(150, 700, 'Compresseur', '#fff', 21)}
  ${flexible('bp')}${flexible('hp')}${rotalock('BP', 150, 1)}${rotalock('HP', 850, -1)}
  ${disjoncteur(24, 20)}${piece('arret', [868, 12, 116, 136], `<rect x="876" y="20" width="100" height="112" rx="10" fill="url(#s-tole)" stroke="#64748b" stroke-width="3"/><rect x="888" y="32" width="76" height="44" rx="5" fill="#0b1220"/><text data-regul x="926" y="64" text-anchor="middle" font-size="27" font-weight="800" fill="#f87171"></text>${mot(926, 100, 'Régulation', '#334155', 17)}${mot(926, 121, 'marche / arrêt', '#475569', 13)}`)}`,
};

// ============ STATION, POMPE, BOUTEILLE : communes ============
const angleBouton = b => 180 + b * 90;               // 0 en bas, 1 à gauche, 2 en haut, 3 à droite (aiguille dessinée vers le haut)
const angleAig = (p, max) => p < 0 ? 180 + Math.max(-1, p) * 45 : 180 + Math.min(max, p) / max * 225;
function cadran(nom, cx, cy, r, max, gros) {
  const p = (a, k) => `${(cx + r * k * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(cy + r * k * Math.sin(a * Math.PI / 180)).toFixed(1)}`, pasG = max > 20 ? 10 : 5;
  let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#334155"/><circle cx="${cx}" cy="${cy}" r="${r * .92}" fill="#fff"/><path d="M${p(135, .8)}A${r * .8} ${r * .8} 0 0 1 ${p(180, .8)}" fill="none" stroke="#7c3aed" stroke-width="${r * .08}"/>`;
  if (max > 20) s += `<path d="M${p(angleAig(38, max), .8)}A${r * .8} ${r * .8} 0 0 1 ${p(45, .8)}" fill="none" stroke="#dc2626" stroke-width="${r * .08}"/>`;
  for (let b = 0; b <= max; b += pasG / 5) { const a = angleAig(b, max), g = b % pasG === 0; if (!g && !gros) continue; s += `<path d="M${p(a, .86)}L${p(a, g ? .72 : .79)}" stroke="#1e293b" stroke-width="${r * (g ? .035 : .015)}"/>`;
    if (g && gros) { const [x, y] = p(a, .56).split(' '); s += `<text x="${x}" y="${y}" font-size="${r * .2}" font-weight="700" fill="#1e293b" text-anchor="middle" dominant-baseline="central">${b}</text>`; } }
  return s + `<g data-aig="${nom}" data-max="${max}" data-cx="${cx}" data-cy="${cy}"><path d="M${cx - r * .16} ${cy}L${cx + r * .72} ${cy}" stroke="#dc2626" stroke-width="${r * .05}" stroke-linecap="round"/></g><circle cx="${cx}" cy="${cy}" r="${r * .1}" fill="#0f172a"/>`;
}
const stationDessin = () => `<path d="M240 806v-22q0-14 14-14h82q14 0 14 14v22" fill="none" stroke="#1d4ed8" stroke-width="16"/>
  <rect x="128" y="810" width="350" height="528" rx="26" fill="#000" opacity=".35"/><rect x="120" y="800" width="350" height="530" rx="26" fill="url(#s-coque)" stroke="#0f1b2e" stroke-width="2"/><rect x="136" y="816" width="318" height="376" rx="16" fill="url(#s-facade)"/><rect x="136" y="1192" width="318" height="124" rx="10" fill="#cbd5e1"/>
  ${Array.from({ length: 5 }, (_, i) => `<path d="M156 ${1212 + i * 21}h278" stroke="#334155" stroke-width="9" stroke-dasharray="34 9"/>`).join('')}
  <rect x="240" y="828" width="110" height="34" rx="5" fill="#f8fafc" stroke="#334155" stroke-width="2"/>${['hp', 'bp', 'plein'].map((n, i) => `<rect data-led="${n}" x="${252 + i * 33}" y="835" width="21" height="20" rx="3"/>`).join('')}
  <circle data-voyant cx="424" cy="846" r="18" stroke="#0b3b22" stroke-width="3"/><path d="M424 836v9M417 841a9 9 0 1 0 14 0" fill="none" stroke="#fff" stroke-width="3"/>
  ${cadran('station', 208, 932, 56, 15)}${cadran('sortie', 382, 932, 56, 45)}${mot(208, 1012, 'INPUT', '#3b2a0b', 20)}${mot(382, 1012, 'OUTPUT', '#3b2a0b', 20)}
  <circle cx="295" cy="1078" r="56" fill="#111827"/><path d="M257 1040A54 54 0 0 1 295 1024" fill="none" stroke="#f97316" stroke-width="7"/><circle cx="295" cy="1078" r="44" fill="#d1d5db" stroke="#6b7280" stroke-width="2"/><g data-bouton><rect x="285" y="1038" width="20" height="80" rx="4" fill="#f8fafc" stroke="#9ca3af" stroke-width="2"/><rect x="291" y="1042" width="8" height="20" fill="#dc2626"/></g>
  ${[[295, 1153, 0], [222, 1086, 1], [295, 1017, 2], [368, 1086, 3]].map(([x, y, n]) => mot(x, y, n, '#111827', 22)).join('')}
  <rect x="173" y="1160" width="34" height="44" fill="url(#s-laitonH)"/><rect x="383" y="1160" width="34" height="44" fill="url(#s-laitonH)"/><g data-ofp><circle cx="432" cy="1040" r="9" fill="#111827"/><path d="M432 1040C470 1050 462 1120 440 1136" fill="none" stroke="#111827" stroke-width="7"/></g>`;
const filtreDessin = `<rect x="-24" y="-36" width="48" height="72" rx="9" fill="url(#s-gris)" stroke="#475569" stroke-width="2"/><rect x="-11" y="-50" width="22" height="16" fill="url(#s-laitonH)"/><rect x="-11" y="34" width="22" height="16" fill="url(#s-laitonH)"/><path d="M0 24V-14M-10 -6L0 -20L10 -6" fill="none" stroke="#166534" stroke-width="7"/>`;
const pompeDessin = () => `<g data-pompe-corps><rect x="592" y="1088" width="132" height="246" rx="18" fill="#000" opacity=".35"/><rect x="582" y="1322" width="140" height="16" rx="7" fill="#1e293b"/><rect x="582" y="1078" width="138" height="116" rx="16" fill="url(#s-pompe)" stroke="#7c2d06" stroke-width="2"/><rect x="586" y="1186" width="130" height="138" rx="14" fill="url(#s-noir)" stroke="#0b1220" stroke-width="2"/>
  ${Array.from({ length: 3 }, (_, k) => `<path d="M${600 + k * 13} 1200v110" stroke="#0b1220" stroke-opacity=".6" stroke-width="5"/>`).join('')}${mot(651, 1138, 'Pompe', '#fff', 23)}${mot(651, 1164, 'à vide', '#fff', 23)}
  ${piece('pompe', [604, 1190, 118, 130], `<rect x="644" y="1210" width="50" height="78" rx="8" fill="#0b1220" stroke="#64748b" stroke-width="3"/><g data-inter></g>${mot(669, 1238, 'I', '#fff', 20)}${mot(669, 1278, 'O', '#94a3b8', 18)}`)}</g>
  ${piece('portPompe', [596, 1010, 108, 78], `<rect x="634" y="1036" width="32" height="46" fill="url(#s-laitonH)"/><path d="M633 1044l34 5M633 1054l34 5M633 1064l34 5" stroke="#7a4d0d" stroke-width="3"/>`)}`;
const bouteilleDessin = () => `<rect x="742" y="1252" width="220" height="16" rx="5" fill="#94a3b8"/><path d="M764 1268H940L954 1346H750Z" fill="#334155"/>${piece('balance', [736, 1250, 232, 100], `<rect x="786" y="1280" width="132" height="50" rx="7" fill="#04140b" stroke="#0b1220" stroke-width="3"/><text data-masse x="852" y="1316" text-anchor="middle" font-size="31" font-weight="800" fill="#86efac" style="font-variant-numeric:tabular-nums"></text>`)}
  <g data-vide>${piece('choix', [762, 900, 180, 340], `<rect x="776" y="930" width="152" height="318" rx="40" fill="#0b1626" stroke="#64748b" stroke-width="4" stroke-dasharray="12 9"/>${mot(852, 1068, 'Choisir', '#fde047', 27)}${mot(852, 1102, 'une', '#fde047', 27)}${mot(852, 1136, 'bouteille', '#fde047', 27)}`)}</g>
  <g data-bouteille>${piece('bouteille', [772, 930, 160, 316], `<rect x="832" y="884" width="40" height="56" fill="url(#s-gris)"/><path d="M776 1010Q776 934 852 934Q928 934 928 1010Z" fill="url(#s-dome)"/><rect x="776" y="1006" width="152" height="242" rx="10" fill="url(#s-gris)"/><path d="M776 1010h152" stroke="#1e293b" stroke-opacity=".5" stroke-width="3"/>
      <rect x="792" y="1042" width="96" height="118" rx="7" fill="#fff"/><text data-fluide x="840" y="1080" text-anchor="middle" font-size="27" font-weight="800" fill="#0f172a"></text>${mot(840, 1104, 'RÉCUPÉRATION', '#0f172a', 11.5)}${mot(840, 1126, '12 litres', '#b91c1c', 16)}<text data-contenance x="840" y="1149" text-anchor="middle" font-size="15" font-weight="700" fill="#334155"></text>
      <g data-niveau><rect x="898" y="1030" width="20" height="200" rx="7" fill="#0b1220"/><rect data-plein x="900" width="16" rx="5" fill="#22c55e"/><path d="M894 1068h28" stroke="#ef4444" stroke-width="4"/></g>`)}
    <rect x="762" y="846" width="180" height="38" rx="9" fill="url(#s-laiton)" stroke="#6b430b" stroke-width="2"/><rect x="792" y="816" width="16" height="32" fill="url(#s-acierH)"/><rect x="896" y="816" width="16" height="32" fill="url(#s-acierH)"/>
    ${volant('vapeur', 800, 786, 36, 'volB').replace('width="104" height="104"', 'width="103" height="96"')}${volant('liquide', 904, 786, 36, 'volR').replace('width="104" height="104"', 'width="103" height="96"')}
    ${piece('raccV', [668, 822, 96, 96], `<rect x="736" y="852" width="30" height="26" fill="url(#s-laiton)"/><g data-bouchon="vapeur"><rect x="720" y="846" width="30" height="38" rx="6" fill="#1d4ed8" stroke="#172f73" stroke-width="2"/></g>`)}
    ${piece('raccL', [940, 822, 60, 96], `<rect x="938" y="852" width="30" height="26" fill="url(#s-laiton)"/><g data-bouchon="liquide"><rect x="954" y="846" width="30" height="38" rx="6" fill="#dc2626" stroke="#7c1212" stroke-width="2"/></g>`)}
    ${mot(792, 742, 'vapeur', '#93c5fd', 21)}${mot(912, 742, 'liquide', '#fca5a5', 21)}${pastille('data-etat="vapeur"', 792, 708)}${pastille('data-etat="liquide"', 912, 708)}</g>`;

function creerScene(svg, install) {
  const D = install === 'clim' ? CLIM : ROTALOCK, M = D.manifold, [fx, fy] = D.filtre, [bx, by] = D.fiche;
  svg.setAttribute('viewBox', '0 0 1000 1374');
  svg.innerHTML = degrades('s') + enPlus('s') + `<g data-chocs>${D.dessin()}
  ${piece('fiche', [bx - 8, by - 12, 108, 128], `<rect x="${bx}" y="${by}" width="92" height="112" rx="7" fill="#92603a"/><rect x="${bx + 7}" y="${by + 12}" width="78" height="92" fill="#f8fafc"/><rect x="${bx + 28}" y="${by - 7}" width="36" height="17" rx="5" fill="url(#s-acier)"/>${mot(bx + 46, by + 34, 'FICHE', '#0f172a', 17)}<g data-lignes stroke="#94a3b8" stroke-width="3"><path d="M${bx + 16} ${by + 48}h60M${bx + 16} ${by + 62}h60M${bx + 16} ${by + 76}h44"/></g><text data-note x="${bx + 46}" y="${by + 60}" text-anchor="middle" font-size="16" font-weight="800" fill="#1d4ed8"></text><text data-note2 x="${bx + 46}" y="${by + 86}" text-anchor="middle" font-size="16" font-weight="800" fill="#1d4ed8"></text>`)}
  ${piece('station', [120, 800, 350, 340], stationDessin())}${pompeDessin()}${bouteilleDessin()}
  ${piece('input', [130, 1144, 120, 178], '')}<g data-filtre-monte transform="translate(190 1248)">${filtreDessin}</g>
  <g data-filtre-libre>${piece('filtre', [fx - 60, fy - 56, 120, 126], `<g transform="translate(${fx} ${fy - 4})">${filtreDessin}</g>${mot(fx, fy + 68, 'Filtre', '#cbd5e1', 20)}`)}</g>
  ${flexible('noir')}${flexible('sortie')}${flexible('centre')}${flexible('boutJaune')}
  ${manifold(M, D.max)}${install === 'clim' ? `<rect x="${M.hp - 20}" y="${M.y - 4}" width="40" height="30" rx="6" fill="url(#s-noirH)"/>` : ''}
  ${quart('vJ', 1)}${quart('vN', 1)}${pastille('data-etat="vJ"', 0, 0)}${pastille('data-etat="vN"', 0, 0)}
  ${['jaune', 'noir'].map(n => `<g data-bout="${n}">${piece(n === 'jaune' ? 'boutJ' : 'boutN', [-56, -50, 112, 106], `${ecrou(0, -20, 46, 42)}<rect x="-23" y="${n === 'jaune' ? -22 : 14}" width="46" height="9" rx="3" fill="${n === 'jaune' ? JAUNE : NOIR}"/>`)}</g>`).join('')}
  </g><g data-main class="indice"><circle r="54" fill="none" stroke="#fde047" stroke-width="8"/></g><g data-cogne style="pointer-events:none"><rect x="196" y="752" width="198" height="50" rx="25" fill="#dc2626"/>${mot(295, 785, 'ÇA COGNE !', '#fff', 26)}</g><g data-jet class="jet"></g>`;
  const q = s => svg.querySelector(s), tous = s => [...svg.querySelectorAll(s)], poser = (s, x, y) => { const g = q(s); if (g) g.setAttribute('transform', `translate(${x} ${y})`); };
  const trace = (n, d) => tous(`[data-f="${n}"]`).forEach(p => { if (p.getAttribute('d') !== d) p.setAttribute('d', d); });
  const melange = v => { const p = Moteur.abs(v); return p < .3 ? GAZ.vide : v.flu > v.air ? GAZ.fluide : GAZ.air; };
  const statut = (g, t, fond) => { g.firstChild.setAttribute('fill', fond); g.lastChild.textContent = t; };
  // tracés fixes
  trace('noir', 'M400 1206C400 1372 530 1372 530 1240V998');
  if (install === 'rotalock') { trace('bp', `M${M.bp} ${M.y}C${M.bp} 420 150 270 150 362`); trace('hp', `M${M.hp} ${M.y}C${M.hp} 420 850 270 850 362`); for (const c in D.vannes) poser(`[data-quart="${c}"]`, ...D.vannes[c]); }
  poser('[data-quart="vN"]', 530, 960); poser('[data-etat="vN"]', 530, 1044);
  const CIBLES = { volBP: [M.volants[0], M.volants[2]], volHP: [M.volants[1], M.volants[2]], fiche: [bx + 46, by + 56], filtre: [fx, fy], station: [295, 940], input: [190, 1240], portPompe: [650, 1046], pompe: [669, 1248],
    choix: [852, 1100], bouteille: [852, 1100], balance: [852, 1305], vapeur: [800, 786], liquide: [904, 786], raccV: [728, 865], raccL: [962, 865], boutN: [530, 842], vN: [548, 960],
    ...(install === 'clim' ? { arret: [135, 190], disj: [78, 464], liq: [350, 110], gaz: [350, 235], prise: [350, 325] } : { arret: [926, 76], disj: [74, 76], priseBP: [150, 502], priseHP: [850, 502], tigeBP: [262, 575], tigeHP: [738, 575], vBP: [150, 400], vHP: [850, 400] }) };
  const JETS = { prise: [350, 330, 90], priseBP: [150, 490, -90], priseHP: [850, 490, -90], jaune: [D.xLibre, 770, 90], noir: [530, 830, -90], bouteille: [740, 865, 180] };
  let jetVu = false;

  /** aide = mode guidé (couleurs, étiquettes) ; cible = pièce à montrer ; tenu = flexible pris en main. */
  function maj(e, lecture, aide, cible, tenu) {
    const o = e.ouv, B = e.rack[e.bouteille]; svg.classList.toggle('guide', aide);
    tous('[data-arc]').forEach(a => { const m = +a.dataset.max; a.setAttribute('stroke-dasharray', `${(Math.max(0, Math.min(1, (lecture[a.dataset.arc] + 1) / (m + 1))) * 100).toFixed(1)} 200`); });
    tous('[data-valeur]').forEach(t => { const s = virgule(lecture[t.dataset.valeur], 2); if (t.textContent !== s) t.textContent = s; });
    majStation(svg, e, lecture);
    const couleur = (n, gaine, v) => { q(`[data-gaine="${n}"]`)?.setAttribute('stroke', gaine); q(`[data-gaz="${n}"]`)?.setAttribute('stroke', aide ? melange(v) : gaine); };
    couleur('bp', BLEU, e.v.bp); couleur('hp', ROUGE, e.v.hp); couleur('basBP', BLEU, e.v.basBP); couleur('basHP', ROUGE, e.v.basHP); couleur('centre', JAUNE, e.v.centre); couleur('noir', NOIR, e.v.sortie);
    couleur('boutJaune', JAUNE, o.vJ || e.jaune === null ? (e.jaune === null && !o.vJ ? { air: 1, flu: 0 } : e.v.centre) : e.jaune === 'input' ? e.v.station : e.v.centre);
    couleur('sortie', NOIR, o.vN ? e.v.sortie : e.noir === null ? { air: 1, flu: 0 } : e.v.sortie);
    q('[data-gaz-rond]').setAttribute('fill', aide ? melange(e.v.centre) : '#1e3a4f');
    tous('[data-poignee]').forEach(g => { g.style.transform = `rotate(${o[g.dataset.poignee] ? 0 : 90 * g.dataset.cote}deg)`; });
    tous('[data-volant]').forEach(g => { const d = g.dataset, v = o[d.volant]; g.setAttribute('transform', `rotate(${-v * 360 + 45 * Math.min(1, v)} ${d.x} ${d.y})`); });
    tous('[data-bouchon]').forEach(g => { g.style.display = e.bouchons[g.dataset.bouchon] ? '' : 'none'; });
    // flexible jaune
    let vJ, bout, dc, db; const x0 = D.xLibre;
    if (e.jaune === 'pompe') { vJ = [650, 920]; bout = [650, 1034]; dc = `${D.centre}${x0 === 650 ? 'V878' : 'C500 740 650 690 650 800V878'}`; db = 'M650 960V1022'; }
    else if (e.jaune === 'input') { vJ = [60, 1130]; const f = e.filtre ? 1312 : 1222; bout = [190, f]; dc = `${D.centre}V690Q${x0} 745 ${x0 - 55} 745H115Q60 745 60 800V1090`; db = `M60 1170V${f - 4}C60 1368 190 1368 190 ${f + 4}`; }
    else { vJ = [x0, 628]; bout = [x0, 738 - (tenu === 'jaune' ? 12 : 0)]; dc = `${D.centre}V590`; db = `M${x0} 668V${bout[1] - 12}`; }
    trace('centre', dc); trace('boutJaune', db); poser('[data-quart="vJ"]', ...vJ); poser('[data-bout="jaune"]', ...bout); poser('[data-etat="vJ"]', ...(e.jaune === 'input' ? [72, 1046] : e.jaune ? [662, 996] : [x0 - 92, 628])); CIBLES.vJ = [vJ[0] + 14, vJ[1]]; CIBLES.boutJ = bout;
    // flexible de sortie
    let n, ds; if (e.noir === 'vapeur') { n = [722, 865]; ds = 'M530 922C530 850 600 865 722 865'; } else if (e.noir === 'liquide') { n = [982, 865]; ds = 'M530 922V740Q530 668 602 668H930Q988 668 988 730V850'; }
    else if (e.noir === 'pompe') { n = [650, 1034]; ds = 'M530 922C530 800 650 800 650 900V1022'; } else { n = [530, 842 - (tenu === 'noir' ? 12 : 0)]; ds = `M530 922V${n[1] + 12}`; }
    trace('sortie', ds); { const g = q('[data-bout="noir"]'); g.setAttribute('transform', `translate(${n}) rotate(${e.noir === 'vapeur' ? 90 : e.noir === 'pompe' ? 180 : 0})`); }
    for (const [h, k] of [['jaune', e.jaune], ['noir', e.noir]]) { const g = q(`[data-bout="${h}"]`); g.style.pointerEvents = k ? 'none' : ''; g.firstChild.setAttribute('tabindex', k ? -1 : 0); g.classList.toggle('tenu', tenu === h); }
    q('[data-filtre-monte]').style.display = e.filtre ? '' : 'none'; q('[data-filtre-libre]').style.display = e.filtre ? 'none' : '';
    // bouteille et balance
    q('[data-vide]').style.display = B ? 'none' : ''; q('[data-bouteille]').style.display = B ? '' : 'none'; q('[data-masse]').textContent = virgule(Moteur.balance(e), 2) + ' kg';
    if (B) { const P = Moteur.INSTALL[install], f = Math.min(1, (B.contenu + e.recu) / P.max * .81), h = 196 * f; q('[data-fluide]').textContent = B.fluide; q('[data-contenance]').textContent = B.fluide === P.fluide ? `max ${virgule(P.max)} kg` : '';
      q('[data-niveau]').style.display = aide ? '' : 'none'; const r = q('[data-plein]'); r.setAttribute('height', h.toFixed(1)); r.setAttribute('y', (1228 - h).toFixed(1)); }
    // pompe, disjoncteur, fiche
    const [dx, dy] = install === 'clim' ? [52, 420] : [48, 32], haut = !e.consigne;
    q('[data-manette]').innerHTML = `<rect x="${dx + 10}" y="${dy + (haut ? 10 : 32)}" width="32" height="24" rx="4" fill="${haut ? '#22c55e' : '#e2e8f0'}"/>`; q('[data-cadenas]').style.display = e.consigne ? '' : 'none';
    q('[data-inter]').innerHTML = e.pompe ? '<rect x="651" y="1217" width="36" height="32" rx="5" fill="#16a34a"/>' : '<rect x="651" y="1258" width="36" height="25" rx="5" fill="#334155"/>'; q('[data-pompe-corps]').classList.toggle('vibre', e.pompe);
    const { avant, apres } = e.masses; q('[data-lignes]').style.display = avant === null ? '' : 'none'; q('[data-note]').textContent = avant === null ? '' : `av. ${virgule(avant, 2)}`; q('[data-note2]').textContent = e.fiche ? '✓ remplie' : apres === null ? '' : `ap. ${virgule(apres, 2)}`;
    if (install === 'clim') majClim(e, o); else majRota(e, aide);
    tous('[data-etat]').forEach(g => { const k = g.dataset.etat, v = o[k]; g.style.display = aide && !((k === 'liq' || k === 'gaz') && v === 1) ? '' : 'none'; statut(g, v === 0 ? 'FERMÉ' : v === 1 ? 'OUVERT' : 'EN COURS', v === 0 ? '#ef4444' : v === 1 ? '#16a34a' : '#d97706'); });
    // anneau jaune, alerte, jet
    const m = q('[data-main]'), c = cible && CIBLES[cible]; m.style.display = c ? '' : 'none'; if (c) m.setAttribute('transform', `translate(${c[0]} ${c[1]})`);
    q('[data-cogne]').style.display = e.cogne ? '' : 'none'; q('[data-piece="station"]').classList.toggle('vibre', e.cogne);
    const actif = e.jet > 0; if (actif !== jetVu) { jetVu = actif; svg.classList.toggle('secousse', actif); const [jx, jy, a] = JETS[e.jetOu] || JETS.prise;
      q('[data-jet]').innerHTML = actif ? `<g transform="translate(${jx} ${jy}) rotate(${a})">${Array.from({ length: 26 }, (_, k) => `<circle r="${9 + k % 5 * 5}" fill="${k % 3 ? '#e0f2fe' : '#bbf7d0'}" style="--a:${(k * 37 % 50) - 25}deg;animation-delay:${(k * .06).toFixed(2)}s"/>`).join('')}</g>` : ''; }
  }
  function majClim(e, o) {
    const v = e.vis.connecteur, y = v === 0 ? 84 : (3 - v) * 9; q('[data-connecteur]').setAttribute('transform', `translate(0 ${y.toFixed(1)})`); trace('bp', `M${M.bp} ${M.y}C${M.bp} 600 350 ${600 + y / 2} 350 ${(430 + y).toFixed(1)}`);
    CIBLES.connecteur = [350, 380 + y]; CIBLES.robinet = [272, 398 + y]; q('[data-molette]').setAttribute('transform', `translate(${(o.robinet * 10).toFixed(1)} 0)`);
    let s = ''; for (let k = 0; k < 12; k++) { const a = (k / 12 + o.robinet) * 2 * Math.PI; if (Math.cos(a) > .05) s += `M256 ${(398 + 33 * Math.sin(a)).toFixed(1)}h34`; } q('[data-stries]').innerHTML = `<path d="${s}" stroke="#bfdbfe" stroke-width="3.500" opacity=".6"/>`;
    tous('[data-tige6]').forEach(g => g.setAttribute('transform', `rotate(${-o[g.dataset.tige6] * 1440} 350 ${g.dataset.y})`)); q('[data-helice]').classList.toggle('tourne', e.enService);
  }
  function majRota(e, aide) {
    q('[data-regul]').textContent = e.enService ? '+3°' : 'OFF';
    for (const [c, x, m] of [['BP', 150, 1], ['HP', 850, -1]]) {
      const v = e.vis['rac' + c], libre = v === 0, bx = libre ? x - m * 72 : x, by = libre ? 470 : 482 - (3 - v) * 7;
      trace('bas' + c, `M${x} 440C${x} 462 ${bx} ${by - 30} ${bx} ${by + 6}`); q(`[data-boutbas="${c}"]`).setAttribute('transform', `translate(${bx} ${by})`); q(`[data-tige="${c}"]`).setAttribute('transform', `translate(${(-m * Math.min(e.tige[c], 6) * 6).toFixed(1)} 0)`);
      const l = q(`[data-ligne="${c}"]`); l.style.display = aide ? '' : 'none'; l.setAttribute('stroke', Moteur.pCircuit(e) > 1.2 ? GAZ.fluide : GAZ.vide);
      const g = q(`[data-prise="${c}"]`), t = e.tige[c]; g.style.display = aide && e.verifie[c] ? '' : 'none'; statut(g, t <= .15 ? 'PRISE ISOLÉE' : t < 5.5 ? 'PRISE OUVERTE' : 'TIGE À FOND', t <= .15 ? '#ef4444' : t < 5.5 ? '#16a34a' : '#d97706');
    }
  }
  return { maj };
}
function majStation(racine, e, lecture) {
  const q = s => racine.querySelector(s);
  racine.querySelectorAll('[data-aig]').forEach(g => { const d = g.dataset; g.setAttribute('transform', `rotate(${angleAig(lecture[d.aig], +d.max).toFixed(2)} ${d.cx} ${d.cy})`); });
  racine.querySelectorAll('[data-led]').forEach(r => r.setAttribute('fill', e.alarme === r.dataset.led ? '#ff2d2d' : '#5b1a1a'));
  q('[data-voyant]').setAttribute('fill', e.marche ? '#22c55e' : '#14532d'); q('[data-ofp]').style.display = e.ofp ? '' : 'none';
  const b = q('[data-bouton]'); b.setAttribute('transform', `rotate(${angleBouton(e.bouton)} ${b.dataset.cx || 295} ${b.dataset.cy || 1078})`);
}

// ============ FAÇADE DE LA STATION, en grand ============
const POSITIONS = { k0: 0, k1: 1, kS: 1.5, k2: 2, k3: 3 };
function creerFacade(svg) {
  const C = [310, 250], rond = (n, x, y, t) => piece(n, [x - 36, y - 32, 72, 64], `<circle cx="${x}" cy="${y}" r="21" fill="#111827"/>${mot(x, y + 9, t, '#fff', 25)}`);
  svg.setAttribute('viewBox', '0 0 620 420');
  svg.innerHTML = degrades('f') + enPlus('f') + `<rect x="3" y="3" width="614" height="414" rx="26" fill="url(#f-coque)"/><rect x="16" y="16" width="588" height="388" rx="16" fill="url(#f-facade)"/>
  <rect x="225" y="24" width="170" height="54" rx="7" fill="#f8fafc" stroke="#334155" stroke-width="2"/>${[['hp', 'HP'], ['bp', 'BP'], ['plein', '80 %']].map(([n, t], i) => `<rect data-led="${n}" x="${243 + i * 52}" y="31" width="30" height="24" rx="4"/>${mot(258 + i * 52, 72, t, '#0f172a', 14)}`).join('')}
  ${cadran('station', 100, 128, 84, 15, true)}${cadran('sortie', 520, 128, 84, 45, true)}${['station', 'sortie'].map((n, i) => `<rect x="${i ? 474 : 54}" y="160" width="92" height="29" rx="6" fill="#0b1220"/><text data-chiffre="${n}" x="${i ? 520 : 100}" y="181" text-anchor="middle" font-size="20" font-weight="800" fill="${i ? '#fca5a5' : '#93c5fd'}"></text>`).join('')}
  ${mot(100, 240, 'INPUT · entrée', '#3b2a0b', 20)}${mot(520, 240, 'OUTPUT · sortie', '#3b2a0b', 20)}
  <circle cx="${C[0]}" cy="${C[1]}" r="92" fill="#111827"/><path d="M${C[0] - 88} ${C[1] - 8}A88 88 0 0 1 ${C[0] - 8} ${C[1] - 88}" fill="none" stroke="#f97316" stroke-width="10"/>
  ${rond('k0', 310, 366, '0')}${rond('k1', 196, 250, '1')}${rond('k2', 310, 134, '2')}${rond('k3', 424, 250, '3')}${piece('kS', [176, 140, 88, 62], mot(214, 178, 'START', '#7c2d12', 23))}
  ${mot(172, 292, 'lent', '#3b2a0b', 18)}${mot(362, 118, 'rapide', '#3b2a0b', 18)}${mot(452, 292, 'purge', '#3b2a0b', 18)}${mot(360, 378, 'arrêt', '#3b2a0b', 18, 'start')}
  <g data-molette-station style="cursor:grab;touch-action:none"><circle cx="${C[0]}" cy="${C[1]}" r="78" fill="#d1d5db" stroke="#6b7280" stroke-width="3"/><g data-bouton data-cx="${C[0]}" data-cy="${C[1]}"><rect x="${C[0] - 17}" y="${C[1] - 72}" width="34" height="144" rx="7" fill="#f8fafc" stroke="#9ca3af" stroke-width="3"/><rect x="${C[0] - 7}" y="${C[1] - 66}" width="14" height="34" rx="2" fill="#dc2626"/></g></g>
  ${piece('marche', [466, 276, 126, 122], `<circle data-voyant cx="529" cy="326" r="38" stroke="#0b3b22" stroke-width="5"/><path d="M529 306v18M514 314a21 21 0 1 0 30 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>${mot(529, 388, 'marche / arrêt', '#3b2a0b', 17)}`)}
  ${piece('ofp', [30, 276, 126, 122], `<circle cx="93" cy="318" r="21" fill="#6b7280"/><circle cx="93" cy="318" r="13" fill="#111827"/><g data-ofp><circle cx="93" cy="318" r="17" fill="#111827" stroke="#f8fafc" stroke-width="2"/><path d="M93 318C40 330 60 372 24 366" fill="none" stroke="#111827" stroke-width="11"/><rect x="66" y="338" width="62" height="24" rx="5" fill="#fff"/>${mot(97, 356, 'câble', '#111827', 17)}</g>${mot(93, 388, '80 % O.F.P.', '#3b2a0b', 17)}`)}
  <g data-main class="indice"><circle r="44" fill="none" stroke="#1d4ed8" stroke-width="8"/></g><g data-cogne style="pointer-events:none"><rect x="205" y="82" width="210" height="40" rx="20" fill="#dc2626"/>${mot(310, 110, 'ÇA COGNE !', '#fff', 26)}</g>`;
  const CIBLES = { k0: [310, 366], k1: [196, 250], kS: [214, 170], k2: [310, 134], k3: [424, 250], marche: [529, 326], ofp: [93, 318] };
  return (e, lecture, cible) => {
    majStation(svg, e, lecture); svg.querySelectorAll('[data-chiffre]').forEach(t => { const s = virgule(lecture[t.dataset.chiffre]) + ' bar'; if (t.textContent !== s) t.textContent = s; });
    svg.querySelector('[data-cogne]').style.display = e.cogne ? '' : 'none';
    const m = svg.querySelector('[data-main]'), c = CIBLES[cible]; m.style.display = c ? '' : 'none'; if (c) m.setAttribute('transform', `translate(${c})`);
  };
}

/** Bouteille en petit, pour la fenêtre de choix. */
const vignetteBouteille = (b, i) => `<svg viewBox="0 0 120 190" aria-hidden="true"><defs><linearGradient id="vb${i}" x2="1" y2="0"><stop offset="0" stop-color="#59636f"/><stop offset=".3" stop-color="#c3ccd6"/><stop offset="1" stop-color="#4b5561"/></linearGradient></defs><rect x="50" y="22" width="20" height="26" fill="#94a3b8"/><rect x="26" y="16" width="68" height="13" rx="4" fill="#d49a2f"/><circle cx="36" cy="9" r="8" fill="#2563eb"/><circle cx="84" cy="9" r="8" fill="#dc2626"/><path d="M16 82Q16 44 60 44Q104 44 104 82Z" fill="#eab308"/><rect x="16" y="80" width="88" height="104" rx="8" fill="url(#vb${i})"/><rect x="24" y="98" width="72" height="50" rx="5" fill="#fff"/><text x="60" y="131" text-anchor="middle" font-size="22" font-weight="800" fill="#0f172a">${b.fluide}</text></svg>`;

const LOUPES = {
  volBP: { nom: 'Volant BP du manifold', droite: 'Fermer', gauche: 'Ouvrir', dessin: 'volBP' }, volHP: { nom: 'Volant HP du manifold', droite: 'Fermer', gauche: 'Ouvrir', dessin: 'volHP' },
  robinet: { nom: 'Robinet du connecteur', droite: 'Ouvrir', gauche: 'Fermer', dessin: 'robinet' }, connecteur: { nom: 'Connecteur rapide', droite: 'Visser', gauche: 'Dévisser', dessin: 'connecteur' },
  liq: { nom: 'Vanne liquide (petit diamètre)', droite: 'Fermer', gauche: 'Ouvrir', dessin: 'liq' }, gaz: { nom: 'Vanne gaz (gros diamètre)', droite: 'Fermer', gauche: 'Ouvrir', dessin: 'gaz' },
  vapeur: { nom: 'Vanne vapeur de la bouteille', droite: 'Fermer', gauche: 'Ouvrir', dessin: 'volBP' }, liquide: { nom: 'Vanne liquide de la bouteille', droite: 'Fermer', gauche: 'Ouvrir', dessin: 'volHP' },
  racBP: { nom: 'Flexible bleu, prise BP', droite: 'Visser', gauche: 'Dévisser', dessin: 'connecteur' }, racHP: { nom: 'Flexible rouge, prise HP', droite: 'Visser', gauche: 'Dévisser', dessin: 'connecteur' },
  tigeBP: { nom: 'Tige BP, aspiration du compresseur', droite: 'Visser', gauche: 'En arrière', dessin: 'liq' }, tigeHP: { nom: 'Tige HP, bouteille de stockage', droite: 'Visser', gauche: 'En arrière', dessin: 'liq' },
};
const dessinLoupe = (svg, n) => Scene.dessinLoupe(svg, LOUPES[n].dessin);
return { creerScene, creerFacade, dessinLoupe, vignetteBouteille, LOUPES, POSITIONS, virgule };
})();
