// Dessin du simulateur (SVG). Aucune règle ici : on affiche l'état calculé par moteur.js.
const Scene = (() => {

const BLEU = '#2563eb', ROUGE = '#dc2626', JAUNE = '#eab308';
const GAZ = { air: '#f1f5f9', vide: '#05080f', fluide: '#22c55e' };

// dégradés partagés ; « id » évite les doublons entre les dessins de la page
const degrades = id => {
  const g = (nom, stops, horiz) => `<linearGradient id="${id}-${nom}" ${horiz ? 'x2="1" y2="0"' : 'x2="0" y2="1"'}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const laiton = [[0, '#8a5a12'], [.18, '#e2b04a'], [.38, '#ffe9ad'], [.6, '#d49a2f'], [1, '#7a4d0d']];
  const acier = [[0, '#6b7a8c'], [.2, '#cbd5e1'], [.4, '#f8fafc'], [.65, '#a9b6c6'], [1, '#5b6a7c']];
  return `<defs>${g('laitonH', laiton, 1)}${g('laiton', laiton)}${g('acierH', acier, 1)}${g('acier', acier)}
    ${g('corps', [[0, '#7489a6'], [.12, '#4a5f7d'], [.8, '#2c3d56'], [1, '#1b2940']])}
    ${g('cuivre', [[0, '#8f4c1f'], [.35, '#f3b083'], [.65, '#d67a3a'], [1, '#7c3f17']])}
    ${g('tole', [[0, '#ffffff'], [.55, '#e6ebf1'], [1, '#b3bdca']])}
    ${g('pompe', [[0, '#fb923c'], [.45, '#ea6a12'], [1, '#9a3d06']])}
    ${g('noir', [[0, '#55606f'], [.3, '#2b3440'], [1, '#10161f']])}
    ${g('noirH', [[0, '#141b25'], [.35, '#55606f'], [1, '#10161f']], 1)}
    ${g('bleu', [[0, '#1e3a8a'], [.25, '#3b82f6'], [.45, '#93c5fd'], [.7, '#2563eb'], [1, '#172f73']], 1)}
    ${g('orange', [[0, '#ffb26b'], [.5, '#f97316'], [1, '#b4460a']])}
    <radialGradient id="${id}-cadran" cx=".42" cy=".36" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".8" stop-color="#eef2f6"/><stop offset="1" stop-color="#cfd8e2"/></radialGradient>
    <radialGradient id="${id}-volB" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#8ab8ff"/><stop offset=".55" stop-color="#2563eb"/><stop offset="1" stop-color="#15307c"/></radialGradient>
    <radialGradient id="${id}-volR" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#ff9d9d"/><stop offset=".55" stop-color="#dc2626"/><stop offset="1" stop-color="#7c1212"/></radialGradient>
    <radialGradient id="${id}-hexL" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffeeb8"/><stop offset=".55" stop-color="#d9a036"/><stop offset="1" stop-color="#80520f"/></radialGradient>
    <radialGradient id="${id}-hexA" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#b6c2d0"/><stop offset="1" stop-color="#58687a"/></radialGradient>
  </defs>`;
};
const hexagone = (cx, cy, r, rot = 0) => Array.from({ length: 6 }, (_, k) => {
  const a = (k * 60 + rot) * Math.PI / 180; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');

// ============ MANOMÈTRE ============
// -1 à 0 bar sur 45°, puis 0 à max sur 225° (0 bar à gauche, comme sur les reels).
const angle = (bar, max) => bar < 0 ? 180 + Math.max(-1, bar) * 45 : 180 + Math.min(max, bar) / max * 225;
function cadran(id, cx, cy, r, nom, max, couleur) {
  const p = (a, k) => [cx + r * k * Math.cos(a * Math.PI / 180), cy + r * k * Math.sin(a * Math.PI / 180)].map(v => v.toFixed(1));
  let s = `<circle cx="${cx}" cy="${cy + r * .05}" r="${r * 1.03}" fill="#000" opacity=".35"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${couleur}"/>
    <circle cx="${cx}" cy="${cy}" r="${r * .97}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="${r * .03}"/>
    <circle cx="${cx}" cy="${cy}" r="${r * .87}" fill="url(#${id}-cadran)"/>`;
  const [x0, y0] = p(135, .79), [x1, y1] = p(180, .79);
  s += `<path d="M${x0} ${y0}A${r * .79} ${r * .79} 0 0 1 ${x1} ${y1}" fill="none" stroke="#7c3aed" stroke-width="${r * .07}"/>`;
  const pas = max > 20 ? 2 : 1, gros = max > 20 ? 10 : 5;
  for (let b = 0; b <= max; b += pas) {
    const a = angle(b, max), g = b % gros === 0, [xa, ya] = p(a, .83), [xb, yb] = p(a, g ? .69 : .76);
    s += `<path d="M${xa} ${ya}L${xb} ${yb}" stroke="#1e293b" stroke-width="${r * (g ? .03 : .014)}"/>`;
    if (g) { const [xt, yt] = p(a, .55); s += `<text x="${xt}" y="${yt}" font-size="${r * .165}" font-weight="700" fill="#1e293b" text-anchor="middle" dominant-baseline="central">${b}</text>`; }
  }
  const [xm, ym] = p(135, .6);
  s += `<text x="${xm}" y="${ym}" font-size="${r * .15}" font-weight="700" fill="#6d28d9" text-anchor="middle" dominant-baseline="central">−1</text>
    <text x="${cx}" y="${cy - r * .27}" font-size="${r * .23}" font-weight="800" fill="${couleur}" text-anchor="middle">${nom}</text>
    <text x="${cx}" y="${cy + r * .43}" font-size="${r * .13}" fill="#475569" text-anchor="middle">bar</text>
    <text data-lecture="${nom}" x="${cx}" y="${cy + r * .68}" font-size="${r * .19}" font-weight="800" fill="#0f172a" text-anchor="middle"></text>
    <g data-aiguille="${nom}" data-max="${max}" data-cx="${cx}" data-cy="${cy}"><path d="M${cx - r * .16} ${cy - r * .035}L${cx + r * .74} ${cy - r * .008}V${cy + r * .008}L${cx - r * .16} ${cy + r * .035}Z" fill="#0f172a"/></g>
    <circle cx="${cx}" cy="${cy}" r="${r * .085}" fill="#0f172a"/><circle cx="${cx - r * .02}" cy="${cy - r * .02}" r="${r * .03}" fill="#94a3b8"/>
    <path d="M${p(200, .82)}A${r * .82} ${r * .82} 0 0 1 ${p(285, .82)}A${r * 1.1} ${r * 1.1} 0 0 0 ${p(200, .82)}" fill="#fff" opacity=".35"/>`;
  return s;
}
function majCadrans(racine, valeurs, chiffres) {
  racine.querySelectorAll('[data-aiguille]').forEach(g => {
    const d = g.dataset; g.setAttribute('transform', `rotate(${angle(valeurs[d.aiguille], +d.max).toFixed(2)} ${d.cx} ${d.cy})`);
  });
  racine.querySelectorAll('[data-lecture]').forEach(t => {
    const v = valeurs[t.dataset.lecture], a = Math.abs(v) < .05 ? 0 : v;
    const s = chiffres ? a.toFixed(1).replace('.', ',').replace('-', '−') : '';
    if (t.textContent !== s) t.textContent = s;
  });
}

// ============ SCÈNE ============
const LV = 380;           // axe des vannes du climatiseur
const flexible = (nom, d) => `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="34" transform="translate(3 6)"/>
  <path data-gaine="${nom}" d="${d}" fill="none" stroke-width="30"/><path data-gaz="${nom}" d="${d}" fill="none" stroke-width="13"/>`;
// vanne quart de tour ; la poignée est dessinée ouverte (dans l'axe) et tourne de 90° pour fermer
const quart = (nom, x, y, cote) => `<g class="piece" data-piece="${nom}"><rect class="zone" x="${x - 66 + cote * 44}" y="${y - 62}" width="132" height="124"/>
  <rect x="${x - 27}" y="${y - 48}" width="54" height="96" rx="9" fill="url(#s-acierH)" stroke="#475569" stroke-width="2"/>
  <path d="M${x - 27} ${y - 30}h54M${x - 27} ${y + 30}h54" stroke="#475569" stroke-opacity=".5" stroke-width="3"/>
  <g data-poignee="${nom}" data-x="${x}" data-y="${y}" data-cote="${cote}"><rect x="${x - 13}" y="${y - 108}" width="26" height="122" rx="12" fill="url(#s-orange)" stroke="#8a3506" stroke-width="2"/>
  <circle cx="${x}" cy="${y}" r="17" fill="#334155"/><circle cx="${x}" cy="${y}" r="7" fill="#94a3b8"/></g></g>`;
const etiquette = (nom, x, y) => `<g class="etat" data-etat="${nom}" transform="translate(${x} ${y})"><rect x="-62" y="-20" width="124" height="40" rx="20"/><text y="1" text-anchor="middle" dominant-baseline="central" font-size="23" font-weight="800" fill="#fff"></text></g>`;
const texte = (x, y, s, ancre = 'start') => `<text x="${x}" y="${y}" font-size="24" fill="#cbd5e1" text-anchor="${ancre}" font-weight="600">${s}</text>`;
const volant = (nom, x, y, grad) => `<g class="piece" data-piece="${nom}"><rect class="zone" x="${x - 64}" y="${y - 64}" width="128" height="128"/>
  <g data-volant="${nom}" data-x="${x}" data-y="${y}"><circle cx="${x}" cy="${y}" r="47" fill="url(#s-${grad})" stroke="#0b1220" stroke-width="3"/>
  ${Array.from({ length: 12 }, (_, k) => `<path d="M${x} ${y - 47}v11" stroke="#fff" stroke-opacity=".45" stroke-width="4" transform="rotate(${k * 30} ${x} ${y})"/>`).join('')}
  <path d="M${x - 24} ${y}h48M${x} ${y - 24}v48" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g></g>`;
// vanne du climatiseur vue de face : corps, tige 6 pans, bouchon
const vanneClim = (nom, y, r) => `<g class="piece" data-piece="${nom}"><rect class="zone" x="${LV - 100}" y="${y - 58}" width="170" height="116"/>
  <rect x="288" y="${y - r * .62}" width="70" height="${r * 1.24}" fill="url(#s-laiton)"/>
  <circle cx="${LV}" cy="${y}" r="${r}" fill="url(#s-hexL)" stroke="#6b430b" stroke-width="2"/>
  <circle cx="${LV}" cy="${y}" r="${r * .66}" fill="#3b2a0b"/>
  <g data-tige="${nom}" data-x="${LV}" data-y="${y}"><circle cx="${LV}" cy="${y}" r="${r * .56}" fill="url(#s-hexA)"/><polygon points="${hexagone(LV, y, r * .34)}" fill="#0f172a"/><path d="M${LV} ${y - r * .54}v${r * .16}" stroke="#dc2626" stroke-width="4"/></g>
  <g data-bouchon="${nom}"><polygon points="${hexagone(LV, y, r * .98, 30)}" fill="url(#s-hexL)" stroke="#6b430b" stroke-width="2.5"/><circle cx="${LV}" cy="${y}" r="${r * .6}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="3"/></g></g>`;

function creerScene(svg) {
  const H = {
    bp: 'M330 425C330 510 470 470 470 575',
    centre: 'M500 425C500 560 660 600 660 790',
    hp: 'M670 425C670 510 860 480 860 575',
  };
  svg.setAttribute('viewBox', '0 0 1000 1400');
  svg.innerHTML = degrades('s') + `
  <g data-chocs>
  <!-- climatiseur -->
  <g class="piece" data-piece="clim"><rect class="zone" x="14" y="960" width="276" height="370"/>
    <rect x="26" y="974" width="272" height="358" rx="18" fill="#000" opacity=".35"/>
    <rect x="18" y="960" width="272" height="358" rx="18" fill="url(#s-tole)" stroke="#94a3b8" stroke-width="2"/>
    <rect x="18" y="1296" width="272" height="22" rx="8" fill="#64748b"/><rect x="46" y="1318" width="54" height="18" fill="#334155"/><rect x="208" y="1318" width="54" height="18" fill="#334155"/>
    <circle cx="136" cy="1112" r="108" fill="#cbd5e1"/><circle cx="136" cy="1112" r="102" fill="#17212f"/>
    <g class="helice" data-helice style="transform-origin:136px 1112px">${[0, 120, 240].map(a => `<path d="M136 1112C118 1070 128 1030 158 1018C176 1040 170 1080 136 1112Z" fill="#93a4b8" stroke="#475569" stroke-width="2" transform="rotate(${a} 136 1112)"/>`).join('')}<circle cx="136" cy="1112" r="16" fill="#cbd5e1"/></g>
    ${[96, 76, 56, 36].map(r => `<circle cx="136" cy="1112" r="${r}" fill="none" stroke="#94a3b8" stroke-width="3" opacity=".75"/>`).join('')}
    ${[0, 30, 60, 90, 120, 150].map(a => `<path d="M34 1112h204" stroke="#94a3b8" stroke-width="3" opacity=".75" transform="rotate(${a} 136 1112)"/>`).join('')}
    ${Array.from({ length: 9 }, (_, k) => `<path d="M256 ${1010 + k * 16}h22" stroke="#94a3b8" stroke-width="5"/>`).join('')}
    <circle cx="262" cy="984" r="7" data-voyant="clim"/>
    <text x="150" y="1262" text-anchor="middle" font-size="24" font-weight="700" fill="#334155">Unité extérieure</text></g>
  <g class="marche" data-marche="clim"><rect x="18" y="1346" width="272" height="38" rx="19" fill="#38bdf8"/><text x="154" y="1366" text-anchor="middle" dominant-baseline="central" font-size="22" font-weight="800" fill="#082f49">EN MARCHE · FROID</text></g>
  <!-- tubes cuivre isolés -->
  <path d="M470 1118H480Q506 1118 506 1146V1390" fill="none" stroke="#0a0f16" stroke-width="40"/><path d="M470 1118H480Q506 1118 506 1146V1390" fill="none" stroke="#2d3746" stroke-width="35"/><path d="M499 1150V1390" stroke="#4b5768" stroke-width="5"/>
  <path d="M430 1258H436Q456 1258 456 1280V1390" fill="none" stroke="#0a0f16" stroke-width="28"/><path d="M430 1258H436Q456 1258 456 1280V1390" fill="none" stroke="#2d3746" stroke-width="24"/><path d="M451 1284V1390" stroke="#4b5768" stroke-width="4"/>
  <rect x="400" y="1106" width="72" height="24" fill="url(#s-cuivre)"/><rect x="400" y="1251" width="34" height="14" fill="url(#s-cuivre)"/>
  ${vanneClim('gaz', 1118, 48)}${vanneClim('liq', 1258, 36)}
  <!-- prise de pression, au-dessus de la vanne gaz -->
  <g class="piece" data-piece="prise"><rect class="zone" x="${LV - 66}" y="956" width="132" height="104"/>
    <rect x="${LV - 17}" y="1004" width="34" height="72" fill="url(#s-laitonH)"/>
    <path d="${[1010, 1018, 1026, 1034].map(y => `M${LV - 18} ${y}l36 5`).join('')}" stroke="#7a4d0d" stroke-width="3"/>
    <circle cx="${LV}" cy="1005" r="5" fill="#334155"/>
    <g data-bouchon="prise"><rect x="${LV - 25}" y="984" width="50" height="50" rx="7" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/><path d="M${LV - 12} 988v42M${LV} 988v42M${LV + 12} 988v42" stroke="#6b430b" stroke-opacity=".6" stroke-width="3"/></g></g>
  <!-- pompe à vide -->
  <g data-pompe-corps>
    <rect x="556" y="1112" width="404" height="190" rx="24" fill="#000" opacity=".35"/>
    <rect x="566" y="1290" width="380" height="26" rx="10" fill="#1e293b"/>
    <rect x="550" y="1100" width="190" height="190" rx="22" fill="url(#s-pompe)" stroke="#7c2d06" stroke-width="2"/>
    <rect x="728" y="1112" width="226" height="172" rx="34" fill="url(#s-noir)" stroke="#0b1220" stroke-width="2"/>
    ${Array.from({ length: 7 }, (_, k) => `<path d="M${764 + k * 14} 1130v136" stroke="#0b1220" stroke-opacity=".55" stroke-width="5"/>`).join('')}
    <rect x="640" y="1048" width="40" height="56" fill="url(#s-laitonH)"/><path d="M641 1056l38 5M641 1066l38 5M641 1076l38 5" stroke="#7a4d0d" stroke-width="3"/>
    <circle cx="645" cy="1206" r="26" fill="#0b1220"/><path d="M621 1206a24 24 0 0 0 48 0z" fill="#d9a036"/><circle cx="645" cy="1206" r="26" fill="none" stroke="#fcd9b6" stroke-width="4"/>
    <text x="645" y="1268" text-anchor="middle" font-size="23" font-weight="800" fill="#fff">Pompe à vide</text>
    <path d="M790 1112v-22q0-18 18-18h72q18 0 18 18v22" fill="none" stroke="#334155" stroke-width="16"/>
    <g class="piece" data-piece="pompe"><rect class="zone" x="832" y="1132" width="132" height="132"/>
      <rect x="876" y="1160" width="54" height="76" rx="8" fill="#0b1220" stroke="#64748b" stroke-width="3"/><g data-interrupteur><rect x="883" y="1167" width="40" height="33" rx="5"/></g>
      <text x="903" y="1186" text-anchor="middle" font-size="20" font-weight="800" fill="#fff">I</text><text x="903" y="1224" text-anchor="middle" font-size="18" font-weight="800" fill="#94a3b8">O</text></g>
  </g>
  <!-- flexibles -->
  ${flexible('hp', H.hp)}${flexible('centre', H.centre)}<g data-flex-bas>${flexible('bas', 'M0 0')}</g>${flexible('bp', H.bp)}
  <!-- bout du flexible rouge, bouché -->
  <rect x="846" y="668" width="28" height="30" fill="url(#s-acierH)"/><rect x="838" y="694" width="44" height="34" rx="7" fill="url(#s-noirH)"/>
  <!-- bout du flexible jaune -->
  <g class="piece" data-piece="jaune"><rect class="zone" x="590" y="944" width="140" height="110"/>
    <g data-bout-jaune><path d="M660 822v138" stroke="${JAUNE}" stroke-width="30"/><path data-gaz="boutJaune" d="M660 822v138" stroke-width="13"/>
      <rect x="632" y="952" width="56" height="50" rx="7" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/><path d="M646 956v42M660 956v42M674 956v42" stroke="#6b430b" stroke-opacity=".6" stroke-width="3"/></g></g>
  <!-- manifold -->
  <rect x="236" y="312" width="540" height="112" rx="20" fill="#000" opacity=".35"/>
  <rect x="312" y="278" width="36" height="34" fill="url(#s-laitonH)"/><rect x="652" y="278" width="36" height="34" fill="url(#s-laitonH)"/>
  <rect x="176" y="336" width="70" height="28" fill="url(#s-acier)"/><rect x="754" y="336" width="70" height="28" fill="url(#s-acier)"/>
  <rect x="230" y="302" width="540" height="100" rx="18" fill="url(#s-corps)" stroke="#0f1b2e" stroke-width="2"/>
  <circle cx="500" cy="352" r="27" fill="#0b1220" stroke="#cbd5e1" stroke-width="5"/><circle cx="500" cy="352" r="20" data-gaz-rond="centre"/>
  ${[[330, BLEU], [500, JAUNE], [670, ROUGE]].map(([x, c]) => `<rect x="${x - 21}" y="400" width="42" height="34" rx="5" fill="url(#s-laitonH)"/><rect x="${x - 18}" y="424" width="36" height="12" fill="${c}"/>`).join('')}
  ${cadran('s', 330, 150, 134, 'BP', 15, BLEU)}${cadran('s', 670, 150, 134, 'HP', 50, ROUGE)}
  ${volant('volBP', 140, 350, 'volB')}${volant('volHP', 860, 350, 'volR')}
  ${quart('vHP', 860, 620, 1)}${quart('vJ', 660, 836, 1)}${quart('vBP', 470, 620, -1)}
  <!-- connecteur rapide à robinet -->
  <g data-connecteur>
    <g class="piece" data-piece="connecteur"><rect class="zone" x="${LV - 74}" y="866" width="138" height="116"/>
      <rect x="${LV + 20}" y="878" width="52" height="30" fill="url(#s-laiton)"/>
      <rect x="${LV - 28}" y="836" width="56" height="94" rx="8" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/>
      <g data-ecrou><rect x="${LV - 40}" y="926" width="80" height="52" rx="8" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/><g data-stries></g></g></g>
    <g class="piece" data-piece="robinet"><rect class="zone" x="${LV - 74}" y="742" width="138" height="122"/>
      <g data-molette><rect x="${LV - 13}" y="806" width="26" height="36" fill="url(#s-laitonH)"/><rect x="${LV - 44}" y="762" width="88" height="50" rx="11" fill="url(#s-bleu)" stroke="#172f73" stroke-width="2"/><g data-stries-molette></g></g></g>
  </g>
  ${etiquette('volBP', 140, 430)}${etiquette('volHP', 860, 430)}${etiquette('vBP', 268, 560)}${etiquette('vHP', 752, 660)}${etiquette('vJ', 850, 836)}${etiquette('robinet', 226, 790)}${etiquette('gaz', 612, 1144)}${etiquette('liq', 612, 1284)}
  <g data-legende>${texte(550, 1108, 'Vanne gaz (gros Ø)')}${texte(550, 1248, 'Vanne liquide (petit Ø)')}</g>
  </g>
  <g data-main class="indice"><circle r="58" fill="none" stroke="#fde047" stroke-width="8"/></g>
  <g data-jet class="jet"></g>`;
  const q = s => svg.querySelector(s), tous = s => [...svg.querySelectorAll(s)];

  // stries d'une pièce ronde vue de côté : elles défilent quand elle tourne
  const stries = (g, demi, y0, y1, tour, couleur) => {
    let s = ''; const n = 14;
    for (let k = 0; k < n; k++) { const a = (k / n + tour) * 2 * Math.PI; if (Math.cos(a) > 0.05) s += `M${(LV + demi * Math.sin(a)).toFixed(1)} ${y0}V${y1}`; }
    g.innerHTML = `<path d="${s}" stroke="${couleur}" stroke-width="4" opacity=".6"/>`;
  };
  const melange = v => { const p = Moteur.abs(v); return p < .3 ? GAZ.vide : v.flu > v.air ? GAZ.fluide : GAZ.air; };
  const JETS = { prise: [LV, 1000, -90], jaune: [660, 985, 90], rouge: [860, 720, 90] };
  const CIBLES = { volBP: [140, 350], volHP: [860, 350], vBP: [420, 620], vHP: [900, 620], vJ: [700, 836], robinet: [LV, 0], connecteur: [LV, 0], liq: [LV, 1258], gaz: [LV, 1118], prise: [LV, 1010], jaune: [660, 980], pompe: [903, 1198], clim: [150, 1112] };
  let dy = null, jetVu = false;

  /** aide = mode guidé (couleurs, étiquettes, chiffres) ; cible = pièce à montrer. */
  function maj(e, lecture, aide, cible) {
    const o = e.ouv;
    svg.classList.toggle('guide', aide);
    majCadrans(svg, lecture, aide);
    for (const [n, c] of [['bp', BLEU], ['bas', BLEU], ['centre', JAUNE], ['hp', ROUGE]]) {
      q(`[data-gaine="${n}"]`).setAttribute('stroke', c);
      q(`[data-gaz="${n}"]`).setAttribute('stroke', aide ? melange(e.v[n]) : c);
    }
    q('[data-gaz="boutJaune"]').setAttribute('stroke', aide ? (o.vJ ? melange(e.v.centre) : GAZ.air) : JAUNE);
    q('[data-gaz-rond]').setAttribute('fill', aide ? melange(e.v.centre) : '#1e3a4f');
    tous('[data-poignee]').forEach(g => { const d = g.dataset; g.style.transformOrigin = `${d.x}px ${d.y}px`; g.style.transform = `rotate(${o[d.poignee] ? 0 : 90 * d.cote}deg)`; });
    tous('[data-volant]').forEach(g => { const d = g.dataset; g.setAttribute('transform', `rotate(${-o[d.volant] * 360 + (o[d.volant] ? 45 * Math.min(1, o[d.volant]) : 0)} ${d.x} ${d.y})`); });
    tous('[data-tige]').forEach(g => { const d = g.dataset; g.setAttribute('transform', `rotate(${-o[d.tige] * 1440} ${d.x} ${d.y})`); });
    tous('[data-bouchon]').forEach(g => { g.style.display = e.bouchons[g.dataset.bouchon] ? '' : 'none'; });
    // connecteur : descend en se vissant
    const y = e.connecteur === 0 ? -74 : 46 - (3 - e.connecteur) * 12;
    if (y !== dy) {
      dy = y; q('[data-connecteur]').setAttribute('transform', `translate(0 ${y.toFixed(1)})`);
      const d = `M470 660V${(820 + y * .5).toFixed(1)}C470 ${(880 + y).toFixed(1)} 470 ${(893 + y).toFixed(1)} 446 ${(893 + y).toFixed(1)}`;
      tous('[data-flex-bas] path').forEach(p => p.setAttribute('d', d));
    }
    stries(q('[data-stries]'), 38, 930, 974, e.connecteur, '#6b430b');
    stries(q('[data-stries-molette]'), 42, 766, 808, o.robinet, '#bfdbfe');
    q('[data-molette]').setAttribute('transform', `translate(0 ${(o.robinet * 14).toFixed(1)})`);
    // flexible jaune et pompe
    q('[data-bout-jaune]').setAttribute('transform', `translate(0 ${e.jauneBranche ? 58 : 0})`);
    q('[data-pompe-corps]').setAttribute('transform', `translate(0 ${e.jauneBranche ? 0 : 50})`);
    q('[data-pompe-corps]').style.opacity = e.phase === 'depose' ? 0 : 1;
    q('[data-pompe-corps]').style.pointerEvents = e.phase === 'depose' ? 'none' : '';
    q('[data-interrupteur]').innerHTML = e.pompe ? '<rect x="883" y="1167" width="40" height="33" rx="5" fill="#16a34a"/>' : '<rect x="883" y="1204" width="40" height="27" rx="5" fill="#334155"/>';
    q('[data-pompe-corps]').classList.toggle('vibre', e.pompe);
    // climatiseur
    q('[data-helice]').classList.toggle('tourne', e.clim === 'froid');
    q('[data-marche]').style.display = e.clim === 'froid' ? '' : 'none';
    q('[data-voyant]').setAttribute('fill', e.clim === 'froid' ? '#22c55e' : '#94a3b8');
    // étiquettes OUVERT / FERMÉ
    tous('[data-etat]').forEach(g => {
      const v = o[g.dataset.etat]; g.style.display = aide && !((g.dataset.etat === 'gaz' || g.dataset.etat === 'liq') && e.phase === 'pose') ? '' : 'none';
      g.firstChild.setAttribute('fill', v === 0 ? '#ef4444' : v === 1 ? '#16a34a' : '#d97706');
      g.lastChild.textContent = v === 0 ? 'FERMÉ' : v === 1 ? 'OUVERT' : 'EN COURS';
    });
    q('[data-legende]').style.display = aide && e.phase === 'depose' ? '' : 'none';
    // anneau jaune sur la pièce à toucher
    const m = q('[data-main]'), c = cible && CIBLES[cible];
    m.style.display = c ? '' : 'none';
    if (c) m.setAttribute('transform', `translate(${c[0]} ${cible === 'robinet' ? 790 + y : cible === 'connecteur' ? 920 + y : c[1]})`);
    // jet de fluide
    const j = q('[data-jet]'), actif = e.jet > 0;
    if (actif !== jetVu) {
      jetVu = actif; svg.classList.toggle('secousse', actif);
      const [jx, jy, a] = JETS[e.jetOu] || JETS.prise;
      j.innerHTML = actif ? `<g transform="translate(${jx} ${jy}) rotate(${a})">${Array.from({ length: 26 }, (_, k) => `<circle r="${10 + k % 5 * 6}" fill="${k % 3 ? '#e0f2fe' : '#bbf7d0'}" style="--a:${(k * 37 % 50) - 25}deg;animation-delay:${(k * .06).toFixed(2)}s"/>`).join('')}</g>` : '';
    }
  }
  return { maj };
}

// ============ VUE RAPPROCHÉE : la pièce que l'on tourne ============
const LOUPES = {
  volBP: { nom: 'Volant BP du manifold', droite: 'Fermer', gauche: 'Ouvrir' },
  volHP: { nom: 'Volant HP du manifold', droite: 'Fermer', gauche: 'Ouvrir' },
  robinet: { nom: 'Robinet du connecteur', droite: 'Ouvrir', gauche: 'Fermer' },
  connecteur: { nom: 'Connecteur rapide', droite: 'Visser', gauche: 'Dévisser' },
  liq: { nom: 'Vanne liquide (petit diamètre)', droite: 'Fermer', gauche: 'Ouvrir' },
  gaz: { nom: 'Vanne gaz (gros diamètre)', droite: 'Fermer', gauche: 'Ouvrir' },
};
function dessinLoupe(svg, piece) {
  const C = 150, dents = (r, n, h, l, c) => Array.from({ length: n }, (_, k) => `<path d="M${C} ${C - r}v${h}" stroke="${c}" stroke-width="${l}" transform="rotate(${k * 360 / n} ${C} ${C})"/>`).join('');
  let fixe = '', mobile = '';
  if (piece === 'volBP' || piece === 'volHP') {
    mobile = `<circle cx="${C}" cy="${C}" r="112" fill="url(#l-${piece === 'volBP' ? 'volB' : 'volR'})" stroke="#0b1220" stroke-width="4"/>${dents(112, 24, 18, 7, 'rgba(255,255,255,.45)')}
      <circle cx="${C}" cy="${C}" r="70" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="5"/><path d="M${C - 52} ${C}h104M${C} ${C - 52}v104" stroke="#fff" stroke-width="13" stroke-linecap="round"/><circle cx="${C}" cy="${C - 88}" r="8" fill="#fff"/>`;
  } else if (piece === 'robinet') {
    fixe = `<rect x="${C - 46}" y="${C}" width="92" height="150" fill="url(#l-laitonH)"/>`;
    mobile = `<circle cx="${C}" cy="${C}" r="104" fill="url(#l-volB)" stroke="#172f73" stroke-width="4"/>${dents(104, 36, 22, 5, 'rgba(191,219,254,.75)')}
      <circle cx="${C}" cy="${C}" r="58" fill="#2563eb" stroke="#93c5fd" stroke-width="3"/><circle cx="${C}" cy="${C - 72}" r="9" fill="#fff"/>`;
  } else if (piece === 'connecteur') {
    fixe = `<rect x="${C}" y="${C - 24}" width="150" height="48" fill="url(#l-laiton)"/>`;
    mobile = `<circle cx="${C}" cy="${C}" r="110" fill="url(#l-hexL)" stroke="#6b430b" stroke-width="4"/>${dents(110, 40, 24, 5, 'rgba(107,67,11,.7)')}
      <circle cx="${C}" cy="${C}" r="62" fill="#d49a2f" stroke="#6b430b" stroke-width="3"/><circle cx="${C}" cy="${C}" r="30" fill="#3b2a0b"/><circle cx="${C}" cy="${C - 74}" r="9" fill="#fff"/>`;
  } else {
    const r = piece === 'gaz' ? 100 : 84;
    fixe = `<circle cx="${C}" cy="${C}" r="${r}" fill="url(#l-hexL)" stroke="#6b430b" stroke-width="4"/><circle cx="${C}" cy="${C}" r="${r * .7}" fill="#3b2a0b"/>`;
    mobile = `<circle cx="${C}" cy="${C}" r="${r * .6}" fill="url(#l-hexA)"/><polygon points="${hexagone(C, C, r * .4)}" fill="#0f172a"/>
      <path d="M${C} ${C}V26" stroke="#0b1220" stroke-width="34" stroke-linecap="round"/><path d="M${C} ${C}V26" stroke="url(#l-acierH)" stroke-width="26" stroke-linecap="round"/><path d="M${C - 6} ${C - 14}V30" stroke="#f8fafc" stroke-width="5" stroke-linecap="round" opacity=".8"/>
      <polygon points="${hexagone(C, C, 22)}" fill="#94a3b8" stroke="#334155" stroke-width="3"/>`;
  }
  svg.setAttribute('viewBox', '0 0 300 300');
  svg.innerHTML = degrades('l') + `<circle cx="${C}" cy="${C}" r="146" fill="#0b1626" stroke="#2b4a68" stroke-width="3"/>${fixe}<g data-tourne>${mobile}</g>`;
  const g = svg.querySelector('[data-tourne]');
  return angleDeg => g.setAttribute('transform', `rotate(${angleDeg.toFixed(1)} ${C} ${C})`);
}

function creerCadrans(svg) {
  svg.setAttribute('viewBox', '0 0 620 310');
  svg.innerHTML = degrades('c') + cadran('c', 153, 150, 142, 'BP', 15, BLEU) + cadran('c', 467, 150, 142, 'HP', 50, ROUGE);
  return (lecture, aide) => majCadrans(svg, lecture, aide);
}
function creerCadranBP(svg) {
  svg.setAttribute('viewBox', '0 0 310 310');
  svg.innerHTML = degrades('b') + cadran('b', 155, 150, 142, 'BP', 15, BLEU);
  return (lecture, aide) => majCadrans(svg, lecture, aide);
}
return { creerScene, creerCadrans, creerCadranBP, dessinLoupe, LOUPES,
  outils: { degrades, flexible, quart, etiquette, volant, GAZ, BLEU, ROUGE, JAUNE, hexagone, vanneClim, cadran, majCadrans } };   // repris par simulateur-rotalock/ et simulateur-mise-en-service/
})();
