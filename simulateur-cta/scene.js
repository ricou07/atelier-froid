// Dessin de la centrale (SVG, vue en coupe) et de la section où on passe la sonde. Aucun calcul ici.
const SceneCta = (() => {
const fr = (v, n = 0) => v.toFixed(n).replace('.', ',').replace(/^-(0(,0*)?)$/, '$1');

// couleur de l'air selon sa température
const TEINTES = [[-10, 59, 91, 246], [8, 56, 170, 248], [18, 94, 224, 214], [24, 190, 225, 130], [31, 251, 170, 60], [42, 239, 68, 68]];
function teinte(t) {
  const i = Math.max(1, TEINTES.findIndex(c => c[0] >= t)), b = TEINTES[t >= 42 ? 5 : i], a = TEINTES[(t >= 42 ? 5 : i) - 1], k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  return `rgb(${[1, 2, 3].map(j => Math.round(a[j] + (b[j] - a[j]) * k))})`;
}
const rect = (x, y, l, h, plus = '') => `<rect x="${x}" y="${y}" width="${l}" height="${h}" ${plus}/>`;
const texte = (x, y, lignes, plus = '') => `<text x="${x}" y="${y}" text-anchor="middle" ${plus}>${lignes.map((l, i) => `<tspan x="${x}" dy="${i ? 25 : 0}">${l}</tspan>`).join('')}</text>`;
const serie = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

// place de chaque point de mesure sur le dessin
const PLACES = { an: [165, 385], ar: [1160, 120], me: [762, 385], bf: [938, 385], hu: [1115, 385], bc: [1235, 385], as: [1510, 385], amb: [1745, 400], rj: [165, 120] };

/** veines d'air : [clé de l'état, chemin, clé du débit] */
const VEINES = [
  ['an', 'M30 365H330M30 405H330'], ['an', 'M330 365H430M330 405H430'],
  ['ar', 'M1740 225V120M1740 105H530M1740 135H530'], ['rj', 'M500 105H30M500 135H30'],
  ['rc', 'M405 150V370M445 150V350'], ['me', 'M440 320H790M440 385H790M440 450H790'],
  ['bf', 'M875 320H965M875 385H965M875 450H965'], ['hu', 'M975 320H1140M975 385H1140M975 450H1140'],
  ['bc', 'M1210 320H1300M1210 385H1300M1210 450H1300'], ['as', 'M1390 365H1660M1390 405H1660'],
];
const volets = (id, x, y, n, pas, vertical) => `<g data-volet="${id}">${serie(n, i => `<g transform="translate(${vertical ? x + i * pas : x} ${vertical ? y : y + i * pas})"><g class="lame"><rect x="-5" y="${-pas / 2 + 1}" width="10" height="${pas - 2}" rx="4" fill="url(#c-acierH)" stroke="#334155" ${vertical ? 'transform="rotate(90)"' : ''}/></g><circle r="4.5" fill="#1e293b"/></g>`)}</g>`;
const cadran = (id, x, max, alarme) => {
  const p = (v, r) => { const a = (150 + 240 * v / max) * Math.PI / 180; return [x + r * Math.cos(a), 590 + r * Math.sin(a)].map(n => n.toFixed(1)).join(' '); };
  return `<g data-regle="${id}" class="piece"><path d="M${x - 24} 500V552M${x + 24} 500V552" stroke="#64748b" stroke-width="4" fill="none"/><circle cx="${x}" cy="590" r="42" fill="url(#c-noir)"/><circle cx="${x}" cy="590" r="36" fill="url(#c-cadran)"/>
    <path d="M${p(alarme, 31)}A31 31 0 0 1 ${p(max, 31)}" fill="none" stroke="#dc2626" stroke-width="6"/>${serie(6, i => `<path d="M${p(max * i / 5, 34)}L${p(max * i / 5, 27)}" stroke="#1e293b" stroke-width="2.5"/>`)}
    <g data-aiguille="${id}" data-x="${x}" data-max="${max}"><path d="M${x - 8} 588L${x + 27} 589.4V590.6L${x - 8} 592Z" fill="#0f172a"/></g><circle cx="${x}" cy="590" r="4.5" fill="#0f172a"/>
    <text data-dp="${id}" x="${x}" y="656" text-anchor="middle" class="valeur"></text></g>`;
};
const ventilateur = (x, y, r, sens) => `<g transform="translate(${x} ${y}) scale(${sens} 1)"><path d="M0 ${-r}A${r} ${r} 0 1 0 ${r} 0V${-r}Z" fill="url(#c-acier)" stroke="#334155" stroke-width="3"/></g><circle cx="${x}" cy="${y}" r="${r * .74}" fill="#0f2235"/>
  <g transform="translate(${x} ${y})"><g class="roue">${serie(12, i => `<path transform="rotate(${i * 30})" d="M${r * .3} 0Q${r * .5} ${-r * .14} ${r * .68} ${r * .04}" stroke="#dbe5ee" stroke-width="5" fill="none" stroke-linecap="round"/>`)}<circle r="${r * .26}" fill="url(#c-noir)"/></g></g>`;

function fond() {
  const caisse = 'M330 50H520V270H1400V500H330Z';
  return `${Scene.outils.degrades('c')}<defs><clipPath id="dedans"><path d="M338 58H512V278H1392V492H338Z"/></clipPath>
    <pattern id="ailettes" width="7" height="8" patternUnits="userSpaceOnUse"><rect width="7" height="8" fill="#8fa3b8"/><rect width="2.4" height="8" fill="#e2e8f0"/></pattern></defs>
  <g class="decor"><path d="M0 690H2020" stroke="#2b4a68" stroke-width="4"/>
    <text x="40" y="250" class="zone-nom">Extérieur</text>
    ${rect(1614, 212, 392, 420, 'rx="6" fill="#20384f" stroke="#7489a6" stroke-width="12"')}${rect(1620, 590, 380, 36, 'fill="#8a6a4a"')}
    ${rect(1868, 300, 104, 120, 'rx="4" fill="#9fd0f5" stroke="#e2e8f0" stroke-width="8"')}<path d="M1920 300V420M1868 360H1972" stroke="#e2e8f0" stroke-width="6"/>
    <g fill="url(#c-tole)" stroke="#475569" stroke-width="2"><path d="M1665 510H1800V522H1665Z"/><path d="M1675 522H1683V592H1675ZM1782 522H1790V592H1782Z"/></g>
    <path d="M1842 592V540Q1842 528 1854 528H1884M1842 560H1884V592" stroke="#d67a3a" stroke-width="8" fill="none" stroke-linecap="round"/>${rect(1712, 478, 46, 32, 'rx="3" fill="url(#c-noir)"')}
    <text x="1810" y="262" text-anchor="middle" class="zone-nom">Pièce</text>
  </g>
  <!-- conduits -->
  <g stroke="#94a3b8" stroke-width="6" fill="#0f2235">${rect(30, 335, 300, 100, 'data-air="an"')}${rect(30, 70, 300, 100, 'data-air="rj"')}<path data-air="ar" d="M520 70H1790V218H1690V170H520Z"/>${rect(1400, 335, 220, 100, 'data-air="as"')}</g>
  ${[335, 70].map(y => `<g stroke="#cbd5e1" stroke-width="5">${serie(6, i => `<path d="M22 ${y + 10 + i * 16}L42 ${y + 18 + i * 16}"/>`)}</g>`).join('')}
  <g stroke="#cbd5e1" stroke-width="5">${serie(5, i => `<path d="M${1700 + i * 20} 212L${1708 + i * 20} 228"/><path d="M1612 ${345 + i * 20}L1630 ${353 + i * 20}"/>`)}</g>
  <!-- enveloppe de la centrale -->
  <path d="${caisse}" fill="#0f2235" stroke="url(#c-acier)" stroke-width="18" stroke-linejoin="round"/>
  <g clip-path="url(#dedans)" class="fonds">${rect(338, 58, 180, 190, 'data-air="ar"')}${rect(338, 250, 455, 245, 'data-air="me"')}${rect(793, 270, 175, 225, 'data-air="bf"')}${rect(968, 270, 207, 225, 'data-air="hu"')}${rect(1175, 270, 220, 225, 'data-air="bc"')}</g>
  <path d="M330 255H365M485 255H520" stroke="#a9b6c6" stroke-width="14"/><path d="M322 335V435M322 70V170M1400 338V432" stroke="#0f2235" stroke-width="20"/><path d="M520 73V167" stroke="#0f2235" stroke-width="20"/>
  ${VEINES.map(([id, d], i) => `<path class="veine" data-veine="${id}" d="${d}" style="animation-delay:${-i * .37}s"/>`).join('')}`;
}
function pieces() {
  const pc = (regle, nom, zone, corps) => `<g class="piece" data-regle="${regle}" role="button" tabindex="0" aria-label="Régler : ${nom}"><rect class="zone" x="${zone[0]}" y="${zone[1]}" width="${zone[2]}" height="${zone[3]}" rx="8"/>${corps}</g>`;
  return `
  ${pc('neuf', 'registres d’air neuf', [300, 320, 50, 130], volets('neuf', 322, 347.5, 4, 25))}${volets('neuf', 322, 82.5, 4, 25)}${volets('recycle', 380, 255, 4, 30, true)}
  ${pc('vent', 'ventilateur de reprise', [570, 50, 140, 150], ventilateur(640, 120, 62, -1))}
  ${pc('g4', 'préfiltre G4', [562, 275, 62, 222], `<path data-sale="g4" d="M570 282${serie(7, i => `L618 ${297 + i * 30}L570 ${312 + i * 30}`)}" fill="none" stroke-width="12" stroke-linejoin="round"/><path d="M563 278H626M563 492H626" stroke="url(#c-acier)" stroke-width="10"/>`)}
  ${pc('f7', 'filtre fin F7', [630, 275, 108, 222], `<g data-sale="f7" stroke="#64748b" stroke-width="2.5">${serie(5, i => `<path d="M640 ${284 + i * 42}H654L728 ${300 + i * 42}Q738 ${304 + i * 42} 728 ${308 + i * 42}L654 ${324 + i * 42}H640Z"/>`)}</g>${rect(634, 278, 10, 214, 'fill="url(#c-acierH)"')}`)}
  ${cadran('g4', 590, 250, 120)}${cadran('f7', 690, 500, 200)}
  ${pc('froid', 'batterie froide', [786, 272, 128, 420], `<path d="M782 486H925L915 498H800Z" fill="url(#c-acier)" stroke="#334155" stroke-width="2"/>
    ${rect(792, 282, 76, 200, 'fill="url(#ailettes)" stroke="#475569" stroke-width="3"')}${serie(6, i => [812, 848].map(x => `<circle cx="${x}" cy="${300 + i * 32}" r="8" fill="url(#c-cuivre)" stroke="#5f2c0c" stroke-width="1.5"/>`).join(''))}
    ${serie(9, i => `<path d="M888 ${284 + i * 23}l10 6l-10 6l10 6" stroke="#e2e8f0" stroke-width="3" fill="none"/>`)}
    <path d="M812 498V584" stroke="#d67a3a" stroke-width="6"/><path d="M848 498V584" stroke="#d67a3a" stroke-width="11"/><path d="M803 524L821 540V524L803 540Z" fill="url(#c-laiton)" stroke="#5b3a08" stroke-width="2"/>
    <path d="M900 498V530Q900 546 912 546T924 530V524Q924 516 934 516T944 530V560" stroke="#cbd5e1" stroke-width="6" fill="none"/><g data-gouttes fill="#7dd3fc">${serie(3, i => `<path class="goutte" style="animation-delay:${i * .45}s" d="M944 562q7 10 0 14q-7-4 0-14"/>`)}</g>
    ${rect(770, 584, 150, 96, 'rx="8" fill="url(#c-tole)" stroke="#64748b" stroke-width="3"')}<circle cx="815" cy="632" r="36" fill="#0f2235"/><g transform="translate(815 632)"><g class="helice-gf">${serie(3, i => `<path transform="rotate(${i * 120})" d="M0 0Q16 -30 30 -12Q20 -2 0 0" fill="#94a3b8"/>`)}</g></g><circle cx="815" cy="632" r="6" fill="#334155"/><g stroke="#64748b" stroke-width="3">${serie(5, i => `<path d="M864 ${606 + i * 13}H908"/>`)}</g>`)}
  ${pc('vapeur', 'humidificateur à vapeur', [972, 272, 120, 420], `${rect(1022, 306, 16, 284, 'rx="5" fill="url(#c-acierH)" stroke="#334155" stroke-width="1.5"')}${serie(3, i => `<path d="M1030 ${325 + i * 55}h22" stroke="#cbd5e1" stroke-width="9" stroke-linecap="round"/>`)}
    <g data-vapeur fill="#fff">${serie(9, i => `<ellipse class="bouffee" style="animation-delay:${(i * .31).toFixed(2)}s" cx="1058" cy="${325 + i % 3 * 55}" rx="15" ry="10"/>`)}</g>
    ${rect(972, 582, 116, 98, 'rx="8" fill="url(#c-tole)" stroke="#64748b" stroke-width="3"')}${rect(988, 600, 44, 64, 'rx="6" fill="#7dd3fc" stroke="#475569" stroke-width="3"')}<path d="M998 600V646M1010 600V646M1022 600V646" stroke="#475569" stroke-width="4"/><circle data-temoin="vapeur" cx="1062" cy="614" r="9"/>`)}
  ${pc('chaud', 'batterie chaude', [1136, 272, 78, 420], `${rect(1142, 282, 66, 200, 'fill="url(#ailettes)" stroke="#475569" stroke-width="3"')}${serie(6, i => [1160, 1190].map(x => `<circle cx="${x}" cy="${300 + i * 32}" r="8" fill="${x === 1160 ? '#3b82f6' : '#ef4444'}" stroke="#1e293b" stroke-width="1.5"/>`).join(''))}
    <path d="M1160 494V680" stroke="#3b82f6" stroke-width="9"/><path d="M1190 494V680" stroke="#ef4444" stroke-width="9"/><path d="M1160 590H1190" stroke="#a78bfa" stroke-width="7"/><path d="M1178 572H1202L1190 590L1202 608H1178L1190 590Z" fill="url(#c-laiton)" stroke="#5b3a08" stroke-width="2"/>${rect(1200, 575, 38, 30, 'rx="5" fill="url(#c-noir)"')}<circle data-temoin="chaud" cx="1219" cy="590" r="7"/>`)}
  ${pc('vent', 'ventilateur de soufflage', [1262, 272, 130, 222], ventilateur(1330, 385, 62, 1))}
  <g class="noms">${texte(425, 540, ['Caisson', 'de mélange'])}${texte(640, 218, ['Ventilateur', 'de reprise'])}${texte(590, 525, ['G4'])}${texte(690, 525, ['F7'])}
    ${texte(812, 225, ['Batterie froide', 'détente directe'])}${texte(1012, 225, ['Humidificateur', 'à vapeur'])}${texte(1180, 225, ['Batterie', 'chaude'])}${texte(1330, 225, ['Ventilateur', 'de soufflage'])}
    ${texte(1440, 560, ['Intérieur du caisson', Moteur.PLAQUE.caisson.join(' × ') + ' mm'], 'class="cote"')}<text data-clim="text" x="40" y="285" class="clim"></text><text data-clim="tint" x="1810" y="292" text-anchor="middle" class="clim"></text><text data-vers x="1724" y="332" text-anchor="middle" class="vers"></text></g>`;
}
function pointsMesure() {
  return Moteur.POINTS.map(p => {
    const [x, y] = PLACES[p.id], gaine = ['an', 'ar', 'as', 'rj'].includes(p.id), haut = y < 200;
    return `<g class="point" data-point="${p.id}" role="button" tabindex="0" aria-label="Mesurer : ${p.nom}"><circle class="cible" cx="${x}" cy="${y}" r="42"/>
      ${gaine ? `<text x="${x}" y="${haut ? 54 : 470}" text-anchor="middle" class="nom">${p.nom}</text><text data-cote="${p.id}" x="${x}" y="${haut ? 200 : 498}" text-anchor="middle" class="cote"></text>` : ''}
      <circle class="rond" cx="${x}" cy="${y}" r="24"/><text x="${x}" y="${y}" class="num">${p.n}</text></g>`;
  }).join('');
}
function installer(svg) { svg.setAttribute('viewBox', '0 0 2020 700'); svg.innerHTML = fond() + pieces() + pointsMesure(); }

function maj(svg, r, c, { secret, actif, faits }) {
  const q = s => svg.querySelectorAll(s), x = r.neuf / 100;
  const etat = { ...c.pts, rc: { ...c.pts.ar, V: 5 * (1 - x) * c.qm / Moteur.PLAQUE.debit } };
  q('[data-air]').forEach(n => { n.style.fill = `color-mix(in srgb, ${teinte(etat[n.dataset.air].Ts)} 24%, #0f2235)`; });
  q('[data-veine]').forEach(n => { const e = etat[n.dataset.veine]; n.style.stroke = teinte(e.Ts); n.style.animationDuration = `${Math.min(12, 4 / Math.max(.3, e.V)).toFixed(2)}s`; n.style.opacity = e.V < .05 ? 0 : .9; });
  q('[data-volet]').forEach(n => { const o = n.dataset.volet === 'neuf' ? x : 1 - x; n.querySelectorAll('.lame').forEach(l => { l.style.transform = `rotate(${90 * o}deg)`; }); });
  q('.roue').forEach(n => { n.style.animationDuration = r.vent ? `${(60 / r.vent).toFixed(2)}s` : '0s'; n.style.animationPlayState = r.vent ? 'running' : 'paused'; });
  q('.helice-gf').forEach(n => { n.style.animationPlayState = c.bilan.froid > 0 ? 'running' : 'paused'; });
  q('[data-sale]').forEach(n => { const s = r[n.dataset.sale] / 100, g = `color-mix(in srgb, #5b4a35 ${Math.round(s * 100)}%, ${n.dataset.sale === 'g4' ? '#f1f5f9' : '#fde9b8'})`; n.style[n.dataset.sale === 'g4' ? 'stroke' : 'fill'] = g; });
  q('[data-aiguille]').forEach(n => { const d = n.dataset; n.setAttribute('transform', `rotate(${150 + 240 * Math.min(1, c.dp[d.aiguille] / d.max)} ${d.x} 590)`); });
  q('[data-dp]').forEach(n => { n.textContent = `${fr(c.dp[n.dataset.dp])} Pa`; });
  q('[data-gouttes]').forEach(n => { n.style.display = c.bilan.condensats > .05 ? '' : 'none'; });
  q('[data-vapeur]').forEach(n => { n.style.display = c.bilan.vapeur + c.bilan.perdue > .05 ? '' : 'none'; n.style.opacity = .35 + r.vapeur / 160; });
  q('[data-temoin]').forEach(n => { n.style.fill = c.marche && r[n.dataset.temoin] > 0 ? '#22c55e' : '#475569'; });
  q('[data-cote]').forEach(n => { n.textContent = Moteur.coteTexte(c.pts[n.dataset.cote].dims); });
  q('[data-clim]').forEach(n => { const k = n.dataset.clim; n.textContent = secret ? 'à mesurer' : `${fr(r[k], 1)} °C · ${fr(r[k === 'text' ? 'hrext' : 'hrint'])} %`; });
  q('[data-point]').forEach(n => { n.classList.toggle('choisi', n.dataset.point === actif); n.classList.toggle('fait', faits.includes(n.dataset.point)); });
}

// ============ SECTION DU CONDUIT : on y déplace la sonde ============
/** renvoie le dessin et le rectangle utile, pour passer des coordonnées 0-1 aux coordonnées du dessin */
function section(pt, sonde, notes) {
  const d = pt.dims, l = d ? d.D || d.L : 600, h = d ? d.D || d.H : 400, k = Math.min(300 / l, 200 / h), W = l * k, H = h * k, x0 = 200 - W / 2, y0 = 62 + (200 - H) / 2;
  const X = u => x0 + u * W, Y = v => y0 + v * H, sx = X(sonde.x), sy = Y(sonde.y);
  const cadre = d && d.D ? `<circle cx="${X(.5)}" cy="${Y(.5)}" r="${W / 2}"/>` : rect(x0, y0, W, H, 'rx="3"');
  const fleche = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#f0aa6e" stroke-width="2.5" marker-start="url(#fl)" marker-end="url(#fl)"/>`;
  const cote = !d ? '' : `${fleche(x0 + 3, y0 + H + 20, x0 + W - 3, y0 + H + 20)}<text x="200" y="${y0 + H + 44}" text-anchor="middle">${d.D ? `D = ${d.D} mm` : `L = ${d.L} mm`}</text>` + (d.D ? '' : `${fleche(x0 - 18, y0 + 3, x0 - 18, y0 + H - 3)}<text transform="translate(${x0 - 27} ${y0 + H / 2}) rotate(-90)" text-anchor="middle">H = ${d.H} mm</text>`);
  const cote2 = d && d.D && Math.abs(sonde.y - .5) < .03 && Math.abs(sonde.x - .5) > .03;    // diamètre horizontal : la sonde entre par le côté
  const tige = !d ? `<path d="M${sx} ${sy}L${sx + 60} 300" class="tige"/>` : cote2 ? `<path d="M${sx} ${sy}H392" class="tige"/><path d="M${x0 + W - 4} ${sy}h14" stroke="#0b1220" stroke-width="16"/>` : `<path d="M${sx} ${sy}V8" class="tige"/><path d="M${sx} ${(d.D ? Y(.5 - Math.sqrt(Math.max(0, .25 - (sonde.x - .5) ** 2))) : y0) - 9}v14" stroke="#0b1220" stroke-width="16"/>`;
  return { x0, y0, W, H, svg: `<defs><marker id="fl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#f0aa6e"/></marker></defs>
    <g fill="color-mix(in srgb, ${teinte(pt.Ts)} 26%, #0f2235)" stroke="${d ? '#cbd5e1' : '#2b4a68'}" stroke-width="6">${cadre}</g>${cote}
    ${Moteur.grille(d).map(([u, v], i) => `<g class="case ${notes[i] != null ? 'note' : ''}" data-case="${i}" role="button" tabindex="0" aria-label="Point ${i + 1}${notes[i] != null ? ', noté' : ''}"><circle cx="${X(u)}" cy="${Y(v)}" r="22" fill-opacity="0"/><circle class="pastille" cx="${X(u)}" cy="${Y(v)}" r="12"/><text x="${X(u)}" y="${Y(v)}">${notes[i] != null ? '✓' : i + 1}</text></g>`).join('')}
    <g class="sonde">${tige}<rect x="${sx - 9}" y="${sy - 12}" width="18" height="24" rx="6" fill="none" stroke="#fde047" stroke-width="4"/><path d="M${sx - 6} ${sy}h12" stroke="#fff" stroke-width="2"/></g>` };
}
return { installer, maj, section, fr, PLACES };
})();
