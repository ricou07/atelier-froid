// Dessin de la mise en service (SVG). Aucune règle ici : on affiche l'état calculé par moteur.js.
// Les pièces communes (cadrans, volants, vannes, flexibles) viennent de ../simulateur-manometres/scene.js.
const SceneMES = (() => {
const { degrades, flexible, quart, etiquette, volant, GAZ, BLEU, ROUGE, JAUNE, hexagone, vanneClim, cadran, majCadrans } = Scene.outils;
const COULEUR = { air: GAZ.air, vide: GAZ.vide, flu: GAZ.fluide, n2: '#a78bfa' };
const LV = 380;           // axe des vannes dans le dessin commun, décalé de (-80, -8) ici
const RACC = { iG: [300, 215], iL: [430, 215], eG: [418, 1110], eL: [410, 1250] };
const PLACE_JAUNE = { libre: [720, 600], azote: [800, 852], pompe: [560, 874] };

const zone = (x, y, l = 62, h = 62) => `<rect class="zone" x="${x - l}" y="${y - h}" width="${2 * l}" height="${2 * h}"/>`;
const piece = (nom, z, d) => `<g class="piece" data-piece="${nom}">${z}${d}</g>`;
const mot = (x, y, s, t = 23, c = '#cbd5e1') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${t}" font-weight="700" fill="${c}">${s}</text>`;
const tube = (d, l) => `<path d="${d}" fill="none" stroke="#0a0f16" stroke-width="${l + 5}"/><path d="${d}" fill="none" stroke="#2d3746" stroke-width="${l}"/><path data-tube d="${d}" fill="none" stroke-width="${l * .3}"/>`;

function ecrou(n) {
  const [x, y] = RACC[n], v = n[0] === 'i', g = n[1] === 'G' ? 30 : 23;     // gros ou petit diamètre
  const corps = v ? `<rect x="${x - g}" y="${y - 20}" width="${2 * g}" height="46" rx="6" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/><path d="M${x - g * .45} ${y - 18}v42M${x + g * .45} ${y - 18}v42" stroke="#6b430b" stroke-opacity=".6" stroke-width="3"/>`
    : `<rect x="${x - 26}" y="${y - g}" width="46" height="${2 * g}" rx="6" fill="url(#s-laiton)" stroke="#6b430b" stroke-width="2"/><path d="M${x - 24} ${y - g * .45}h42M${x - 24} ${y + g * .45}h42" stroke="#6b430b" stroke-opacity=".6" stroke-width="3"/>`;
  const filet = v ? `<rect x="${x - g * .7}" y="${y - 44}" width="${g * 1.4}" height="40" fill="url(#s-laitonH)"/><path d="${[0, 8, 16, 24].map(k => `M${x - g * .7} ${y - 40 + k}l${g * 1.4} 4`).join('')}" stroke="#7a4d0d" stroke-width="2.5"/>`
    : `<rect x="${x - 76}" y="${y - g * .7}" width="68" height="${g * 1.4}" fill="url(#s-laiton)"/><path d="${[0, 8, 16, 24].map(k => `M${x - 42 + k} ${y - g * .7}l4 ${g * 1.4}`).join('')}" stroke="#7a4d0d" stroke-width="2.5"/>`;
  const mousse = Array.from({ length: 9 }, (_, k) => `<circle cx="${x - 26 + k * 41 % 52}" cy="${y - 20 + k * 29 % 44}" r="${7 + k % 3 * 3}" fill="#fff" opacity=".8"/>`).join('');
  const bulles = Array.from({ length: 7 }, (_, k) => `<circle class="bulle" cx="${x - 24 + k * 8}" cy="${y}" r="${11 + k % 3 * 5}" fill="#e0f2fe" fill-opacity=".55" stroke="#fff" stroke-width="3" style="animation-delay:${k * .17}s"/>`).join('');
  return piece(n, zone(x, y + (v ? 5 : 0), 60, 58), `${filet}<g data-ecrou-flare="${n}" data-v="${v ? 1 : ''}">${corps}</g><g data-mousse="${n}">${mousse}</g><g data-bulles="${n}">${bulles}</g>
    <g data-fait="${n}"><circle cx="${x + 34}" cy="${y - 34}" r="17" fill="#16a34a"/><path d="M${x + 26} ${y - 34}l6 7 11-13" fill="none" stroke="#fff" stroke-width="5"/></g>`);
}

function creerScene(svg) {
  svg.setAttribute('viewBox', '0 0 1000 1400');
  svg.innerHTML = degrades('s') + `<g>
  <!-- liaisons cuivre isolées -->
  ${tube('M300 238V285Q300 325 345 325H400Q440 325 440 365V1070Q440 1110 432 1110', 28)}${tube('M430 238V300Q430 335 449 335Q468 335 468 370V1210Q468 1250 424 1250', 18)}
  <!-- unité intérieure -->
  ${piece('ui', '<rect class="zone" x="14" y="20" width="470" height="148"/>', `<rect x="26" y="32" width="452" height="142" rx="22" fill="#000" opacity=".35"/><rect x="20" y="24" width="452" height="140" rx="22" fill="url(#s-tole)" stroke="#94a3b8" stroke-width="2"/>
    <path d="M44 124H448" stroke="#94a3b8" stroke-width="3"/><rect x="44" y="132" width="404" height="18" rx="8" fill="#334155"/>${mot(190, 88, 'Unité intérieure', 27, '#334155')}<circle cx="440" cy="50" r="8" data-voyant/>
    <g class="souffle" data-souffle>${[70, 130, 190].map(x => `<path d="M${x} 172q-14 24 0 48t0 48" fill="none" stroke="#7dd3fc" stroke-width="7" stroke-linecap="round"/>`).join('')}</g>`)}
  <!-- disjoncteur, télécommande, réglette, documents -->
  <path d="M46 462V800Q46 850 100 850" fill="none" stroke="#0a0f16" stroke-width="15"/><path d="M46 462V800Q46 850 100 850" fill="none" stroke="#475569" stroke-width="10"/>
  ${piece('disj', zone(90, 400), `<rect x="42" y="344" width="96" height="112" rx="10" fill="#f1f5f9" stroke="#64748b" stroke-width="3"/><rect x="68" y="360" width="44" height="78" rx="6" fill="#1e293b"/><g data-levier></g>`)}${mot(90, 482, 'Disjoncteur')}
  ${piece('clim', zone(235, 400), `<rect x="198" y="342" width="74" height="116" rx="14" fill="#f8fafc" stroke="#94a3b8" stroke-width="3"/><rect x="208" y="354" width="54" height="36" rx="5" fill="#a7c7b5"/><text data-telec x="235" y="380" text-anchor="middle" font-size="21" font-weight="800" fill="#0f172a"></text><circle cx="235" cy="412" r="13" fill="#2563eb"/><path d="M235 404v8" stroke="#fff" stroke-width="4"/><path d="M216 440h14M240 440h14" stroke="#94a3b8" stroke-width="7" stroke-linecap="round"/>`)}${mot(235, 482, 'Télécom.')}
  ${piece('reglette', zone(110, 568, 60), `<rect x="66" y="512" width="88" height="112" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="3"/>${mot(110, 542, 'R32', 25, '#92400e')}<path d="M80 556h60M80 572h60M80 588h60M80 604h60M110 552v58" stroke="#b45309" stroke-width="3"/>`)}${mot(110, 650, 'Réglette')}
  ${piece('docs', zone(245, 568, 60), `<rect x="200" y="512" width="90" height="114" rx="8" fill="#92602f"/><rect x="209" y="526" width="72" height="92" fill="#fff"/><rect x="226" y="504" width="38" height="20" rx="5" fill="#94a3b8"/><path d="M218 544h54M218 558h54M218 572h54M218 586h36" stroke="#94a3b8" stroke-width="4"/><g data-signe><path d="M226 602q10-18 18-4t24-8" fill="none" stroke="#2563eb" stroke-width="4"/><circle cx="284" cy="520" r="17" fill="#16a34a"/><path d="M276 520l6 7 11-13" fill="none" stroke="#fff" stroke-width="5"/></g>`)}${mot(245, 650, 'Documents')}
  <!-- unité extérieure -->
  ${piece('ue', '<rect class="zone" x="10" y="984" width="190" height="346"/>', `<rect x="20" y="988" width="192" height="346" rx="16" fill="#000" opacity=".35"/><rect x="14" y="980" width="192" height="346" rx="16" fill="url(#s-tole)" stroke="#94a3b8" stroke-width="2"/><rect x="14" y="1306" width="192" height="20" rx="8" fill="#64748b"/>
    <circle cx="108" cy="1120" r="84" fill="#17212f"/><g class="helice" data-helice style="transform-origin:108px 1120px">${[0, 120, 240].map(a => `<path d="M108 1120C94 1088 102 1058 124 1048C138 1064 134 1096 108 1120Z" fill="#93a4b8" stroke="#475569" stroke-width="2" transform="rotate(${a} 108 1120)"/>`).join('')}<circle cx="108" cy="1120" r="13" fill="#cbd5e1"/></g>
    ${[80, 62, 44, 27].map(r => `<circle cx="108" cy="1120" r="${r}" fill="none" stroke="#94a3b8" stroke-width="3" opacity=".75"/>`).join('')}${[0, 45, 90, 135].map(a => `<path d="M26 1120h164" stroke="#94a3b8" stroke-width="3" opacity=".75" transform="rotate(${a} 108 1120)"/>`).join('')}
    ${mot(108, 1246, 'Unité', 25, '#334155')}${mot(108, 1276, 'extérieure', 25, '#334155')}<rect x="70" y="966" width="60" height="26" rx="6" fill="#334155"/>`)}
  <g data-marche><rect x="14" y="1342" width="192" height="38" rx="19" fill="#38bdf8"/><text x="110" y="1362" text-anchor="middle" dominant-baseline="central" font-size="21" font-weight="800" fill="#082f49">MARCHE · FROID</text></g>
  ${piece('cable', zone(100, 894, 62, 60), `<g data-fiche><path data-fil fill="none" stroke="#475569" stroke-width="10"/><rect x="76" y="862" width="48" height="46" rx="8" fill="#f59e0b" stroke="#92400e" stroke-width="3"/><path d="M90 908v18M110 908v18" stroke="#cbd5e1" stroke-width="7"/><path d="M104 868l-12 18h14l-9 16" fill="none" stroke="#451a03" stroke-width="4"/></g>`)}
  <!-- vannes de l'unité extérieure, prise de pression, connecteur rapide -->
  <g transform="translate(-80 -8)">${vanneClim('gaz', 1118, 48)}${vanneClim('liq', 1258, 36)}
  ${piece('prise', `<rect class="zone" x="${LV - 66}" y="956" width="132" height="104"/>`, `<rect x="${LV - 17}" y="1004" width="34" height="72" fill="url(#s-laitonH)"/><path d="${[1010, 1018, 1026, 1034].map(y => `M${LV - 18} ${y}l36 5`).join('')}" stroke="#7a4d0d" stroke-width="3"/>
    <g data-bouchon="prise"><rect x="${LV - 25}" y="984" width="50" height="50" rx="7" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/><path d="M${LV - 12} 988v42M${LV} 988v42M${LV + 12} 988v42" stroke="#6b430b" stroke-opacity=".6" stroke-width="3"/></g>`)}</g>
  ${ecrou('iG')}${ecrou('iL')}${ecrou('eG')}${ecrou('eL')}
  <!-- bouteille d'azote -->
  <rect x="868" y="1108" width="116" height="280" rx="46" fill="#000" opacity=".35"/><rect x="862" y="1100" width="116" height="280" rx="46" fill="url(#s-noirH)" stroke="#0b1220" stroke-width="2"/><path d="M864 1150a56 50 0 0 1 112 0z" fill="#111827"/>
  <rect x="902" y="1040" width="36" height="66" fill="url(#s-laitonH)"/><path d="M905 1064H800V956" fill="none" stroke="#7a4d0d" stroke-width="26"/><path d="M905 1064H800V956" fill="none" stroke="#d9a036" stroke-width="20"/>
  ${mot(920, 1262, 'AZOTE', 27, '#fff')}${mot(920, 1294, '200 bar', 23, '#cbd5e1')}
  ${piece('bouteille', zone(920, 1050, 58, 60), `<g data-robinet-n2><circle cx="920" cy="1030" r="36" fill="url(#s-hexA)" stroke="#334155" stroke-width="3"/>${[0, 60, 120].map(a => `<path d="M892 1030h56" stroke="#334155" stroke-width="8" stroke-linecap="round" transform="rotate(${a} 920 1030)"/>`).join('')}</g>`)}
  ${piece('sortieN2', zone(800, 958, 62, 58), `<rect x="776" y="948" width="48" height="26" rx="5" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/>`)}
  ${piece('detente', zone(800, 1080, 58, 62), `<rect x="786" y="1106" width="28" height="36" fill="url(#s-acierH)"/><rect x="770" y="1130" width="60" height="16" rx="7" fill="url(#s-noirH)"/><circle cx="800" cy="1066" r="52" fill="url(#s-laiton)" stroke="#6b430b" stroke-width="3"/><circle cx="800" cy="1066" r="41" fill="#f8fafc" stroke="#334155" stroke-width="2"/><text data-sortie x="800" y="1072" text-anchor="middle" font-size="33" font-weight="800" fill="#0f172a"></text>${mot(800, 1092, 'bar', 17, '#475569')}`)}
  <!-- pompe à vide et vacuomètre -->
  <g data-pompe-corps><rect x="488" y="1262" width="290" height="116" rx="20" fill="#000" opacity=".35"/><rect x="544" y="1216" width="32" height="44" fill="url(#s-laitonH)"/><rect x="482" y="1254" width="156" height="116" rx="18" fill="url(#s-pompe)" stroke="#7c2d06" stroke-width="2"/><rect x="630" y="1262" width="144" height="102" rx="24" fill="url(#s-noir)" stroke="#0b1220" stroke-width="2"/>
    ${mot(560, 1306, 'Pompe', 24, '#fff')}${mot(560, 1334, 'à vide', 24, '#fff')}
    ${piece('pompe', zone(704, 1312), '<rect x="678" y="1276" width="52" height="74" rx="8" fill="#0b1220" stroke="#64748b" stroke-width="3"/><g data-interrupteur></g><text x="704" y="1303" text-anchor="middle" font-size="20" font-weight="800" fill="#fff">I</text><text x="704" y="1340" text-anchor="middle" font-size="18" font-weight="800" fill="#94a3b8">O</text>')}</g>
  ${quart('vP', 560, 1175, -1)}
  <g data-vacuo>${piece('vacuo', zone(560, 1052, 70, 64), `<rect x="544" y="976" width="32" height="30" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/><rect x="546" y="1104" width="28" height="26" fill="url(#s-laitonH)"/><rect x="490" y="1002" width="140" height="106" rx="16" fill="#1d4ed8" stroke="#172f73" stroke-width="3"/><rect x="502" y="1014" width="116" height="60" rx="7" fill="#0b1f16"/><text data-vide x="560" y="1055" text-anchor="middle" font-size="37" font-weight="800" fill="#86efac"></text>${mot(560, 1097, 'mbar', 21, '#fff')}`)}</g>
  <!-- flexibles et manifold -->
  ${flexible('hp', 'M832 360C832 460 950 420 950 515')}${flexible('centre', 'M0 0')}${flexible('bp', 'M0 0')}
  <rect x="936" y="606" width="28" height="22" fill="url(#s-acierH)"/><rect x="928" y="624" width="44" height="32" rx="7" fill="url(#s-noirH)"/>
  <rect x="674" y="214" width="32" height="50" fill="url(#s-laitonH)"/><rect x="826" y="214" width="32" height="50" fill="url(#s-laitonH)"/><rect x="630" y="286" width="40" height="28" fill="url(#s-acier)"/><rect x="862" y="286" width="40" height="28" fill="url(#s-acier)"/>
  <rect x="664" y="260" width="204" height="82" rx="14" fill="url(#s-corps)" stroke="#0f1b2e" stroke-width="2"/><circle cx="766" cy="300" r="25" fill="#0b1220" stroke="#cbd5e1" stroke-width="5"/><circle cx="766" cy="300" r="18" data-rond/>
  ${[[700, BLEU], [766, JAUNE], [832, ROUGE]].map(([x, c]) => `<rect x="${x - 19}" y="340" width="38" height="28" rx="5" fill="url(#s-laitonH)"/><rect x="${x - 16}" y="360" width="32" height="10" fill="${c}"/>`).join('')}
  ${piece('mano', '<circle class="zone" cx="642" cy="118" r="110"/>', cadran('s', 642, 118, 108, 'BP', 50, BLEU))}${cadran('s', 882, 118, 108, 'HP', 50, ROUGE)}
  ${volant('volBP', 600, 300, 'volB')}${volant('volHP', 932, 300, 'volR')}${quart('vHP', 950, 560, -1)}
  <!-- connecteur rapide -->
  <g transform="translate(-80 -8)"><g data-connecteur>
    <g class="piece" data-piece="connecteur"><rect class="zone" x="${LV - 70}" y="866" width="140" height="116"/><rect x="${LV + 20}" y="878" width="52" height="30" fill="url(#s-laiton)"/><rect x="${LV - 28}" y="836" width="56" height="94" rx="8" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/>
      <rect x="${LV - 40}" y="926" width="80" height="52" rx="8" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/><g data-stries></g></g>
    <g class="piece" data-piece="robinet"><rect class="zone" x="${LV - 70}" y="742" width="140" height="122"/><g data-molette><rect x="${LV - 13}" y="806" width="26" height="36" fill="url(#s-laitonH)"/><rect x="${LV - 44}" y="762" width="88" height="50" rx="11" fill="url(#s-bleu)" stroke="#172f73" stroke-width="2"/><g data-stries-molette></g></g></g>${etiquette('robinet', LV - 122, 800)}</g></g>
  <!-- bout du flexible jaune : sa vanne se déplace avec lui -->
  <g data-bout-jaune>${piece('jaune', '<rect class="zone" x="-62" y="62" width="124" height="104"/>', `<path d="M0 46v22" stroke="${JAUNE}" stroke-width="26"/><rect x="-27" y="62" width="54" height="42" rx="7" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/><path d="M-13 65v36M0 65v36M13 65v36" stroke="#6b430b" stroke-opacity=".6" stroke-width="3"/>
    <g data-chiffon><path d="M-44 82Q-20 66 0 80T46 78Q56 120 40 150Q18 138 2 154Q-20 140-42 152Q-58 116-44 82Z" fill="#f1f5f9" stroke="#94a3b8" stroke-width="3"/><path d="M-22 92q4 26-4 46M8 94q-6 22 0 44M28 92q6 20 0 38" fill="none" stroke="#cbd5e1" stroke-width="4"/></g>`)}${quart('vJ', 0, 0, 1)}${etiquette('vJ', 88, 48)}</g>
  ${etiquette('volBP', 590, 376)}${etiquette('volHP', 934, 376)}${etiquette('vHP', 934, 700)}${etiquette('vP', 660, 1200)}${etiquette('bouteille', 920, 1188)}${etiquette('gaz', 300, 1177)}${etiquette('liq', 300, 1312)}
  <g data-main class="indice"><circle r="58" fill="none" stroke="#fde047" stroke-width="8"/></g><g data-jet class="jet"></g></g>`;
  const q = s => svg.querySelector(s), tous = s => [...svg.querySelectorAll(s)];
  const stries = (g, demi, y0, y1, tour, couleur) => {
    let s = ''; for (let k = 0; k < 14; k++) { const a = (k / 14 + tour) * 2 * Math.PI; if (Math.cos(a) > .05) s += `M${(LV + demi * Math.sin(a)).toFixed(1)} ${y0}V${y1}`; }
    g.innerHTML = `<path d="${s}" stroke="${couleur}" stroke-width="4" opacity=".6"/>`;
  };
  const couleur = v => Moteur.abs(v) < .3 ? COULEUR.vide : v.flu > v.air + v.n2 ? COULEUR.flu : v.n2 > v.air ? COULEUR.n2 : COULEUR.air;
  const montre = (s, v) => { q(s).style.display = v ? '' : 'none'; };
  const pj = [...PLACE_JAUNE.libre]; let jetVu = '', cibleVue = null, n = 0;

  /** aide = mode guidé (couleurs, étiquettes, chiffres) ; cible = pièce à montrer. */
  function maj(e, lecture, aide, cible) {
    const o = e.ouv;
    svg.classList.toggle('guide', aide); majCadrans(svg, lecture, aide);
    for (const [k, c, v] of [['bp', BLEU, e.v.bp], ['centre', JAUNE, e.v.centre], ['hp', ROUGE, e.v.hp]]) { q(`[data-gaine="${k}"]`).setAttribute('stroke', c); q(`[data-gaz="${k}"]`).setAttribute('stroke', aide ? couleur(v) : c); }
    tous('[data-tube]').forEach(p => p.setAttribute('stroke', aide ? couleur(e.v.circ) : '#4b5768'));
    q('[data-rond]').setAttribute('fill', aide ? couleur(e.v.centre) : '#1e3a4f');
    tous('[data-poignee]').forEach(g => { const d = g.dataset; g.style.transformOrigin = `${d.x}px ${d.y}px`; g.style.transform = `rotate(${o[d.poignee] ? 0 : 90 * d.cote}deg)`; });
    tous('[data-volant]').forEach(g => { const d = g.dataset; g.setAttribute('transform', `rotate(${-o[d.volant] * 315} ${d.x} ${d.y})`); });
    tous('[data-tige]').forEach(g => { const d = g.dataset; g.setAttribute('transform', `rotate(${-o[d.tige] * 1440} ${d.x} ${d.y})`); });
    tous('[data-bouchon]').forEach(g => { g.style.display = e.bouchons[g.dataset.bouchon] ? '' : 'none'; });
    // connecteur et flexible bleu
    const y = e.connecteur === 0 ? -74 : 46 - (3 - e.connecteur) * 12, yc = 885 + y;
    q('[data-connecteur]').setAttribute('transform', `translate(0 ${y.toFixed(1)})`);
    chemin('bp', `M700 360C700 540 560 500 525 650S500 ${yc} 370 ${yc}`);
    stries(q('[data-stries]'), 38, 930, 974, e.connecteur, '#6b430b'); stries(q('[data-stries-molette]'), 42, 766, 808, o.robinet, '#bfdbfe');
    q('[data-molette]').setAttribute('transform', `translate(0 ${(o.robinet * 14).toFixed(1)})`);
    // flexible jaune : il rejoint l'appareil où il est branché
    const but = PLACE_JAUNE[e.jaune || 'libre']; for (const k of [0, 1]) pj[k] = Math.abs(but[k] - pj[k]) < .5 ? but[k] : pj[k] + (but[k] - pj[k]) * .2;
    q('[data-bout-jaune]').setAttribute('transform', `translate(${pj[0].toFixed(1)} ${pj[1].toFixed(1)})`);
    const ys = pj[1] - 44; chemin('centre', `M766 360C766 ${(360 + (ys - 360) * .5).toFixed(1)} ${pj[0].toFixed(1)} ${(ys - (ys - 360) * .5).toFixed(1)} ${pj[0].toFixed(1)} ${ys.toFixed(1)}`);
    montre('[data-chiffon]', e.chiffon);
    // écrous flare : dévissé = écarté du raccord
    const essai = !e.libere && Moteur.bar(e, 'circ') > .5;
    tous('[data-ecrou-flare]').forEach(g => {
      const r = g.dataset.ecrouFlare, d = Math.max(0, Moteur.DECLIC - e.serre[r]) * 6; g.setAttribute('transform', g.dataset.v ? `translate(0 ${d})` : `translate(${d} 0)`);
      montre(`[data-mousse="${r}"]`, e.mousse[r]); montre(`[data-bulles="${r}"]`, essai && e.bulles[r]);
      montre(`[data-fait="${r}"]`, aide && (e.libere ? e.detecte[r] && !e.pumpDown : essai && e.savon[r]));
    });
    // azote
    q('[data-sortie]').textContent = Math.round(o.bouteille ? e.detente * Moteur.BAR_PAR_TOUR : 0);
    q('[data-robinet-n2]').setAttribute('transform', `rotate(${o.bouteille ? 200 : 0} 920 1030)`);
    // vacuomètre et pompe
    q('[data-vacuo]').setAttribute('transform', e.vacuo ? '' : 'translate(112 116)');
    const mb = Moteur.abs(e.v.vac) * 1000; q('[data-vide]').textContent = mb > 1100 ? '- - -' : mb >= 100 ? Math.round(mb) : mb.toFixed(1).replace('.', ',');
    q('[data-interrupteur]').innerHTML = e.pompe ? '<rect x="684" y="1282" width="40" height="32" rx="5" fill="#16a34a"/>' : '<rect x="684" y="1318" width="40" height="28" rx="5" fill="#334155"/>';
    q('[data-pompe-corps]').classList.toggle('vibre', e.pompe);
    // électricité et climatiseur
    const marche = e.clim === 'froid';
    q('[data-levier]').innerHTML = e.disj ? '<rect x="74" y="364" width="32" height="38" rx="5" fill="#22c55e"/>' : '<rect x="74" y="396" width="32" height="38" rx="5" fill="#ef4444"/>';
    q('[data-telec]').textContent = marche ? '18°' : 'OFF'; q('[data-fiche]').setAttribute('transform', `translate(0 ${e.cable ? 44 : 0})`); q('[data-fil]').setAttribute('d', `M100 ${e.cable ? 804 : 848}V866`);
    q('[data-helice]').classList.toggle('tourne', marche); montre('[data-marche]', marche); montre('[data-souffle]', marche); q('[data-voyant]').setAttribute('fill', marche ? '#22c55e' : '#94a3b8');
    montre('[data-signe]', !!e.docs);
    tous('[data-etat]').forEach(g => {
      const k = g.dataset.etat, v = o[k]; g.style.display = aide && !(k === 'vP' && !e.vacuo) ? '' : 'none';
      g.firstChild.setAttribute('fill', v === 0 ? '#ef4444' : v === 1 ? '#16a34a' : '#d97706'); g.lastChild.textContent = v === 0 ? 'FERMÉ' : v === 1 ? 'OUVERT' : 'EN COURS';
    });
    // anneau jaune sur la pièce à toucher
    const m = q('[data-main]'); m.style.display = cible ? '' : 'none';
    if (cible && (cible !== cibleVue || n++ % 10 === 0)) {
      const r = q(`[data-piece="${cible}"] .zone`).getBoundingClientRect(), p = new DOMPoint(r.left + r.width / 2, r.top + r.height / 2).matrixTransform(svg.getScreenCTM().inverse());
      m.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    }
    cibleVue = cible;
    // jet de fluide ou d'azote
    const ou = e.jet > 0 ? e.jetOu : '';
    if (ou !== jetVu) {
      jetVu = ou; const doux = ou === 'chiffon'; svg.classList.toggle('secousse', !!ou && !doux);
      const [jx, jy, a] = ou === 'jaune' || doux ? [pj[0], pj[1] + 130, 90] : ou === 'rouge' ? [950, 650, 90] : ou === 'azote' ? [800, 960, -90] : RACC[ou] ? [...RACC[ou], -40] : [300, 990, -90];
      q('[data-jet]').innerHTML = ou ? `<g transform="translate(${jx} ${jy}) rotate(${a})${doux ? ' scale(.35)' : ''}">${Array.from({ length: doux ? 10 : 26 }, (_, k) => `<circle r="${10 + k % 5 * 6}" fill="${k % 3 ? '#e0f2fe' : '#ddd6fe'}" style="--a:${(k * 37 % 50) - 25}deg;animation-delay:${(k * .06).toFixed(2)}s"/>`).join('')}</g>` : '';
    }
  }
  const chemins = {};
  function chemin(nom, d) {      // gaine, gaz et ombre partagent le même tracé
    if (chemins[nom] === d) return; chemins[nom] = d;
    const g = q(`[data-gaine="${nom}"]`); for (const p of [g.previousElementSibling, g, g.nextElementSibling]) p.setAttribute('d', d);
  }
  return { maj };
}

// ============ VUE RAPPROCHÉE ============
const flare = nom => ({ nom, droite: 'Serrer', gauche: 'Desserrer' });
const LOUPES = {
  ...Scene.LOUPES, detente: { nom: 'Vis du manodétendeur', droite: 'Monter', gauche: 'Baisser' },
  iL: flare('Petit écrou, unité intérieure'), iG: flare('Gros écrou, unité intérieure'), eL: flare('Petit écrou, unité extérieure'), eG: flare('Gros écrou, unité extérieure'),
};
function dessinLoupe(svg, piece) {
  if (piece in Scene.LOUPES) return Scene.dessinLoupe(svg, piece);
  const C = 150; let fixe, mobile;
  if (piece === 'detente') {
    fixe = `<circle cx="${C}" cy="${C}" r="104" fill="url(#l-hexL)" stroke="#6b430b" stroke-width="4"/>`;
    mobile = `<circle cx="${C}" cy="${C}" r="52" fill="url(#l-hexA)" stroke="#334155" stroke-width="3"/><path d="M34 ${C}H266" stroke="#0b1220" stroke-width="36" stroke-linecap="round"/><path d="M34 ${C}H266" stroke="url(#l-noir)" stroke-width="28" stroke-linecap="round"/><circle cx="${C}" cy="${C}" r="24" fill="#94a3b8"/><circle cx="42" cy="${C}" r="8" fill="#fff"/>`;
  } else {
    const r = piece[1] === 'G' ? 74 : 60;
    fixe = `<circle cx="${C}" cy="${C}" r="${r * 1.28}" fill="#26384c"/>`;
    mobile = `<path d="M${C} ${C}V14" stroke="#0b1220" stroke-width="46" stroke-linecap="round"/><path d="M${C} ${C}V16" stroke="url(#l-acierH)" stroke-width="38" stroke-linecap="round"/><path d="M${C} 62V20" stroke="#dc2626" stroke-width="38" stroke-linecap="round"/><circle cx="${C}" cy="${C}" r="${r * 1.2}" fill="url(#l-hexA)" stroke="#334155" stroke-width="4"/>
      <polygon points="${hexagone(C, C, r)}" fill="url(#l-hexL)" stroke="#6b430b" stroke-width="4"/><circle cx="${C}" cy="${C}" r="${r * .5}" fill="url(#l-cuivre)" stroke="#6b430b" stroke-width="3"/><circle cx="${C}" cy="${C}" r="${r * .36}" fill="#1a0f06"/>`;
  }
  svg.setAttribute('viewBox', '0 0 300 300');
  svg.innerHTML = degrades('l') + `<circle cx="${C}" cy="${C}" r="146" fill="#0b1626" stroke="#2b4a68" stroke-width="3"/>${fixe}<g data-tourne>${mobile}</g>`;
  const g = svg.querySelector('[data-tourne]');
  return a => g.setAttribute('transform', `rotate(${a.toFixed(1)} ${C} ${C})`);
}
function creerCadrans(svg) {
  svg.setAttribute('viewBox', '0 0 620 310');
  svg.innerHTML = degrades('c') + cadran('c', 153, 150, 142, 'BP', 50, BLEU) + cadran('c', 467, 150, 142, 'HP', 50, ROUGE);
  return (lecture, aide) => majCadrans(svg, lecture, aide);
}
return { creerScene, creerCadrans, dessinLoupe, LOUPES };
})();
