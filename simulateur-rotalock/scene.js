// Dessin du simulateur Rotalock (SVG). Aucune règle ici : on affiche l'état calculé par moteur.js.
// Les pièces communes (dégradés, flexibles, vannes, volants) viennent de ../simulateur-manometres/scene.js.
const SceneRotalock = (() => {
const { degrades, flexible, quart, etiquette, volant, GAZ, BLEU, ROUGE, JAUNE } = Scene.outils;
const X = { BP: 214, HP: 786 }, SENS = { BP: 1, HP: -1 };        // axe des prises ; la tige pointe vers le milieu
const Y_PRISE = 935, Y_LIBRE = 790, Y_VANNE = 620;

const enPlus = id => `<defs>
  <radialGradient id="${id}-ecranB" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#15315f"/><stop offset="1" stop-color="#060d1c"/></radialGradient>
  <radialGradient id="${id}-ecranR" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#4a1420"/><stop offset="1" stop-color="#16060b"/></radialGradient>
  <linearGradient id="${id}-fonte" x2="0" y2="1"><stop offset="0" stop-color="#8b9b94"/><stop offset=".3" stop-color="#5f716a"/><stop offset="1" stop-color="#2a3733"/></linearGradient>
  <linearGradient id="${id}-coque" x2="0" y2="1"><stop offset="0" stop-color="#3b82f6"/><stop offset=".5" stop-color="#1d4ed8"/><stop offset="1" stop-color="#172f73"/></linearGradient></defs>`;

// ============ MANIFOLD ÉLECTRONIQUE : écran rond avec la valeur au centième ============
function ecran(id, cx, cy, r, nom, max) {
  const bp = nom === 'BP', c = bp ? '#60a5fa' : '#f87171', R = r * .8;
  const p = (a, k) => `${(cx + r * k * Math.cos(a)).toFixed(1)} ${(cy + r * k * Math.sin(a)).toFixed(1)}`, a0 = .75 * Math.PI, a1 = 2.25 * Math.PI;
  const arc = `M${p(a0, .8)}A${R} ${R} 0 1 1 ${p(a1, .8)}`;
  let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#0b1220"/><circle cx="${cx}" cy="${cy}" r="${r * .96}" fill="url(#${id}-ecran${bp ? 'B' : 'R'})" stroke="#64748b" stroke-width="${r * .025}"/>
    <path d="${arc}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="${r * .09}"/><path data-arc="${nom}" data-max="${max}" d="${arc}" pathLength="100" fill="none" stroke="${c}" stroke-width="${r * .09}"/>`;
  for (let b = -1; b <= max; b++) { const g = b % 5 === 0, a = a0 + (b + 1) / (max + 1) * 1.5 * Math.PI; if (g || max < 15) s += `<path d="M${p(a, .7)}L${p(a, g ? .62 : .66)}" stroke="#cbd5e1" stroke-opacity="${g ? .9 : .5}" stroke-width="${r * .018}"/>`; }
  return s + `<text x="${cx}" y="${cy - r * .3}" font-size="${r * .24}" font-weight="800" fill="${c}" text-anchor="middle">${nom}</text>
    <text data-valeur="${nom}" x="${cx}" y="${cy + r * .17}" font-size="${r * .46}" font-weight="800" fill="#fff" text-anchor="middle" style="font-variant-numeric:tabular-nums"></text>
    <text x="${cx}" y="${cy + r * .42}" font-size="${r * .17}" fill="#cbd5e1" text-anchor="middle">bar</text>`;
}
function majEcrans(racine, valeurs) {
  racine.querySelectorAll('[data-arc]').forEach(a => {
    const m = +a.dataset.max, f = Math.max(0, Math.min(1, (valeurs[a.dataset.arc] + 1) / (m + 1)));
    a.setAttribute('stroke-dasharray', `${(f * 100).toFixed(1)} 200`);
  });
  racine.querySelectorAll('[data-valeur]').forEach(t => {
    const v = valeurs[t.dataset.valeur], s = (Math.abs(v) < .005 ? 0 : v).toFixed(2).replace('.', ',').replace('-', '−');
    if (t.textContent !== s) t.textContent = s;
  });
}

// ============ SCÈNE ============
/** Vanne Rotalock : corps laiton, écrou, prise de service en haut, tige à carré sur le côté. */
function rotalock(c) {
  const x = X[c], m = SENS[c], r = (d, y, l, h, plus) => `<rect x="${m > 0 ? x + d : x - d - l}" y="${y}" width="${l}" height="${h}" ${plus}/>`;
  const zx = m > 0 ? x + 58 : x - 184, ligne = m > 0 ? [0, x - 58] : [x + 58, 1000];
  return `<rect x="${ligne[0]}" y="1022" width="${ligne[1] - ligne[0]}" height="28" fill="url(#s-cuivre)"/><path data-ligne="${c}" d="M${ligne[0]} 1036H${ligne[1]}" stroke-width="10"/>
  <g class="piece" data-piece="tige${c}"><rect class="zone" x="${zx}" y="975" width="126" height="122"/>
    ${r(58, 1014, 22, 44, 'fill="url(#s-noir)"')}
    <g data-tige="${c}">${r(60, 1025, 84, 22, 'fill="url(#s-acier)" stroke="#475569" stroke-width="1.5"')}${r(124, 1021, 26, 30, 'rx="3" fill="url(#s-acier)" stroke="#334155" stroke-width="2"')}</g>
    <g data-bouchon="tige${c}">${r(60, 1010, 98, 52, 'rx="9" fill="url(#s-noir)" stroke="#0b1220" stroke-width="2"')}${[84, 102, 120, 138].map(d => r(d, 1013, 5, 46, 'fill="#0b1220" opacity=".55"')).join('')}</g></g>
  <g class="piece" data-piece="prise${c}"><rect class="zone" x="${x - 64}" y="862" width="128" height="120"/>
    <rect x="${x - 15}" y="918" width="30" height="74" fill="url(#s-laitonH)"/><path d="${[924, 932, 940, 948, 956].map(y => `M${x - 16} ${y}l32 4`).join('')}" stroke="#7a4d0d" stroke-width="3"/>
    <g data-bouchon="prise${c}"><rect x="${x - 25}" y="902" width="50" height="52" rx="7" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/><path d="M${x - 12} 906v44M${x} 906v44M${x + 12} 906v44" stroke="#6b430b" stroke-opacity=".6" stroke-width="3"/></g></g>
  <rect x="${x - 60}" y="985" width="120" height="100" rx="12" fill="url(#s-laiton)" stroke="#6b430b" stroke-width="2"/><rect x="${x - 48}" y="996" width="96" height="12" rx="6" fill="#fff" opacity=".3"/>
  <rect x="${x - 44}" y="1083" width="88" height="62" rx="8" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/><path d="M${x - 22} 1086v56M${x + 22} 1086v56" stroke="#6b430b" stroke-opacity=".6" stroke-width="3"/>
  <text x="${x}" y="1044" text-anchor="middle" font-size="25" font-weight="800" fill="#5b3a08">${c}</text>`;
}
const pastille = (attr, x, y, l) => `<g ${attr} class="etat" transform="translate(${x} ${y})"><rect x="${-l / 2}" y="-19" width="${l}" height="38" rx="19"/><text y="1" text-anchor="middle" dominant-baseline="central" font-size="19" font-weight="800" fill="#fff"></text></g>`;
const mot = (x, y, s, coul = '#cbd5e1', t = 21) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${t}" font-weight="700" fill="${coul}">${s}</text>`;

function creerScene(svg) {
  svg.setAttribute('viewBox', '0 0 1000 1400');
  svg.innerHTML = degrades('s') + enPlus('s') + `
  <!-- compresseur semi-hermétique -->
  <g data-compresseur><rect x="38" y="1156" width="330" height="166" rx="26" fill="#000" opacity=".35"/>
    <rect x="70" y="1306" width="56" height="24" fill="#1e2926"/><rect x="280" y="1306" width="56" height="24" fill="#1e2926"/>
    <rect x="30" y="1158" width="200" height="150" rx="34" fill="url(#s-fonte)" stroke="#1e2926" stroke-width="2"/>
    ${Array.from({ length: 8 }, (_, k) => `<path d="M${56 + k * 17} 1166v134" stroke="#1e2926" stroke-opacity=".5" stroke-width="5"/>`).join('')}
    <rect x="200" y="1140" width="168" height="172" rx="16" fill="url(#s-fonte)" stroke="#1e2926" stroke-width="2"/>
    <rect x="272" y="1150" width="86" height="54" rx="6" fill="#4a5a54" stroke="#1e2926" stroke-width="2"/>${[[282, 1160], [348, 1160], [282, 1194], [348, 1194]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#cbd5e1"/>`).join('')}
    <circle cx="314" cy="1256" r="24" fill="#0b1220" stroke="#cbd5e1" stroke-width="4"/><path d="M292 1256a22 22 0 0 0 44 0z" fill="#d9a036"/></g>
  ${mot(128, 1246, 'Compresseur', '#fff', 23)}${pastille('data-marche', 200, 1362, 230)}
  <!-- bouteille de stockage -->
  <rect x="640" y="1156" width="330" height="166" rx="78" fill="#000" opacity=".35"/><rect x="690" y="1306" width="50" height="24" fill="#475569"/><rect x="860" y="1306" width="50" height="24" fill="#475569"/>
  <rect x="630" y="1143" width="340" height="168" rx="78" fill="url(#s-acier)" stroke="#475569" stroke-width="2"/><rect x="700" y="1206" width="200" height="66" rx="8" fill="#f8fafc" opacity=".85"/>
  ${mot(800, 1233, 'Bouteille', '#1e293b', 23)}${mot(800, 1260, 'de stockage', '#1e293b', 23)}<rect x="656" y="1218" width="26" height="40" rx="5" fill="#16a34a" stroke="#1e293b" stroke-width="3"/>
  ${rotalock('BP')}${rotalock('HP')}${mot(76, 1080, 'évaporateur')}${mot(922, 1080, 'ligne liquide')}
  <!-- pompe à vide -->
  <g data-pompe-corps>
    <rect x="404" y="1104" width="204" height="228" rx="22" fill="#000" opacity=".35"/><rect x="398" y="1318" width="204" height="20" rx="8" fill="#1e293b"/>
    <rect x="392" y="1094" width="216" height="118" rx="20" fill="url(#s-pompe)" stroke="#7c2d06" stroke-width="2"/><rect x="398" y="1204" width="204" height="118" rx="18" fill="url(#s-noir)" stroke="#0b1220" stroke-width="2"/>
    ${Array.from({ length: 5 }, (_, k) => `<path d="M${414 + k * 13} 1218v90" stroke="#0b1220" stroke-opacity=".6" stroke-width="5"/>`).join('')}
    <rect x="481" y="1042" width="38" height="56" fill="url(#s-laitonH)"/><path d="M482 1050l36 5M482 1060l36 5M482 1070l36 5" stroke="#7a4d0d" stroke-width="3"/>
    <circle cx="430" cy="1152" r="20" fill="#0b1220"/><path d="M412 1152a18 18 0 0 0 36 0z" fill="#d9a036"/><circle cx="430" cy="1152" r="20" fill="none" stroke="#fcd9b6" stroke-width="3"/>${mot(530, 1160, 'Pompe à vide', '#fff', 22)}
    <g class="piece" data-piece="pompe"><rect class="zone" x="482" y="1202" width="126" height="124"/><rect x="520" y="1226" width="54" height="76" rx="8" fill="#0b1220" stroke="#64748b" stroke-width="3"/><g data-interrupteur></g>
      <text x="547" y="1252" text-anchor="middle" font-size="20" font-weight="800" fill="#fff">I</text><text x="547" y="1291" text-anchor="middle" font-size="18" font-weight="800" fill="#94a3b8">O</text></g></g>
  <!-- coffret électrique : pressostat BP et contacteur -->
  <g data-coffret><rect x="398" y="1106" width="216" height="232" rx="12" fill="#000" opacity=".35"/><rect x="390" y="1098" width="220" height="232" rx="12" fill="url(#s-tole)" stroke="#64748b" stroke-width="3"/>
    <rect x="402" y="1122" width="84" height="126" rx="8" fill="#f8fafc" stroke="#64748b" stroke-width="2"/><rect x="414" y="1132" width="60" height="54" rx="4" fill="#0b1220"/><path d="M430 1138v42M456 1138v42" stroke="#e2e8f0" stroke-width="4" stroke-dasharray="3 5"/><path data-aig-lp d="M422 0h16" stroke="#ef4444" stroke-width="5"/><path d="M448 1152h16" stroke="#ef4444" stroke-width="5"/>
    ${mot(444, 1210, 'LP', '#1e40af', 22)}${mot(444, 1233, 'Pressostat', '#334155', 15)}<rect x="436" y="1248" width="16" height="20" fill="url(#s-laitonH)"/><path d="M444 1268v60" stroke="#d67a3a" stroke-width="6"/>
    ${pastille('data-lp', 444, 1294, 92)}
    <g class="piece" data-piece="contacteur"><rect class="zone" x="490" y="1112" width="122" height="160"/><rect x="504" y="1122" width="92" height="138" rx="6" fill="url(#s-noir)" stroke="#0b1220" stroke-width="2"/>
      ${[520, 550, 580].map(x => `<circle cx="${x}" cy="1138" r="7" fill="#cbd5e1"/><circle cx="${x}" cy="1244" r="7" fill="#cbd5e1"/>`).join('')}
      <g data-armature><rect x="526" y="1168" width="48" height="46" rx="5" fill="#e2e8f0" stroke="#64748b" stroke-width="2"/><text x="550" y="1199" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">K1</text></g></g>
    ${mot(550, 1292, 'Contacteur', '#334155', 17)}${mot(540, 1318, 'Coffret électrique', '#475569', 14)}
    <g data-tournevis style="pointer-events:none"><path d="M556 1186L640 1066" stroke="#cbd5e1" stroke-width="9" stroke-linecap="round"/><path d="M576 1158L640 1066" stroke="#facc15" stroke-width="13"/><path d="M640 1066L700 980" stroke="#dc2626" stroke-width="34" stroke-linecap="round"/><path d="M646 1058L694 989" stroke="#facc15" stroke-width="12" stroke-linecap="round"/></g></g>
  <!-- flexibles -->
  ${flexible('hp', `M670 425C670 510 ${X.HP} 480 ${X.HP} 575`)}${flexible('centre', 'M500 425V680')}${flexible('bp', `M330 425C330 510 ${X.BP} 480 ${X.BP} 575`)}
  <g data-flex="HP">${flexible('basHP', 'M0 0')}</g><g data-flex="BP">${flexible('basBP', 'M0 0')}</g>
  ${['BP', 'HP'].map(c => `<g class="piece" data-piece="bout${c}" data-bout="${c}"><rect class="zone" x="-64" y="-62" width="128" height="124"/><rect x="-28" y="-30" width="56" height="60" rx="8" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/><rect x="-28" y="-30" width="56" height="12" rx="4" fill="${c === 'BP' ? BLEU : ROUGE}"/><g data-stries="${c}"></g></g>`).join('')}
  <!-- bout du flexible jaune -->
  <g class="piece" data-piece="jaune"><rect class="zone" x="434" y="884" width="132" height="122"/><clipPath id="s-sousVanne"><rect x="400" y="750" width="200" height="400"/></clipPath><g clip-path="url(#s-sousVanne)"><g data-bout-jaune><path d="M500 640v268" stroke="${JAUNE}" stroke-width="30"/><path data-gaz="boutJaune" d="M500 640v268" stroke-width="13"/>
    <rect x="472" y="900" width="56" height="50" rx="7" fill="url(#s-laitonH)" stroke="#6b430b" stroke-width="2"/><path d="M486 904v42M500 904v42M514 904v42" stroke="#6b430b" stroke-opacity=".6" stroke-width="3"/></g></g></g>
  <!-- manifold électronique -->
  <rect x="236" y="318" width="540" height="112" rx="20" fill="#000" opacity=".35"/><rect x="176" y="336" width="70" height="28" fill="url(#s-acier)"/><rect x="754" y="336" width="70" height="28" fill="url(#s-acier)"/>
  <rect x="230" y="296" width="540" height="106" rx="18" fill="url(#s-corps)" stroke="#0f1b2e" stroke-width="2"/>
  <rect x="196" y="8" width="608" height="300" rx="44" fill="url(#s-coque)" stroke="#0f1b2e" stroke-width="2"/><rect x="218" y="24" width="564" height="268" rx="32" fill="url(#s-noir)"/>
  ${ecran('s', 360, 150, 118, 'BP', 10)}${ecran('s', 640, 150, 118, 'HP', 30)}${mot(500, 285, 'MANIFOLD ÉLECTRONIQUE', '#94a3b8', 16)}
  <circle cx="500" cy="352" r="27" fill="#0b1220" stroke="#cbd5e1" stroke-width="5"/><circle cx="500" cy="352" r="20" data-gaz-rond/>
  ${[[330, BLEU], [500, JAUNE], [670, ROUGE]].map(([x, c]) => `<rect x="${x - 21}" y="400" width="42" height="34" rx="5" fill="url(#s-laitonH)"/><rect x="${x - 18}" y="424" width="36" height="12" fill="${c}"/>`).join('')}
  ${volant('volBP', 140, 350, 'volB')}${volant('volHP', 860, 350, 'volR')}${quart('vJ', 500, 728, 1)}${quart('vBP', X.BP, Y_VANNE, -1)}${quart('vHP', X.HP, Y_VANNE, 1)}
  ${etiquette('volBP', 140, 430)}${etiquette('volHP', 860, 430)}${etiquette('vBP', 92, 676)}${etiquette('vHP', 908, 676)}${etiquette('vJ', 604, 784)}
  ${pastille('data-port="BP"', 80, 965, 156)}${pastille('data-port="HP"', 920, 965, 156)}
  <g data-main class="indice"><circle r="58" fill="none" stroke="#fde047" stroke-width="8"/></g><g data-jet class="jet"></g>`;
  const q = s => svg.querySelector(s), tous = s => [...svg.querySelectorAll(s)];
  const melange = v => { const p = Moteur.abs(v); return p < .3 ? GAZ.vide : v.flu > v.air ? GAZ.fluide : GAZ.air; };
  const statut = (g, texte, fond, encre = '#fff') => { g.firstChild.setAttribute('fill', fond); g.lastChild.textContent = texte; g.lastChild.setAttribute('fill', encre); };
  const CIBLES = { volBP: [140, 350], volHP: [860, 350], vBP: [168, Y_VANNE], vHP: [832, Y_VANNE], vJ: [540, 728], jaune: [500, 925], pompe: [547, 1264], contacteur: [550, 1191],
    priseBP: [X.BP, Y_PRISE], priseHP: [X.HP, Y_PRISE], tigeBP: [X.BP + 118, 1036], tigeHP: [X.HP - 118, 1036], boutBP: [X.BP, Y_LIBRE], boutHP: [X.HP, Y_LIBRE] };
  let jetVu = '';

  /** aide = mode guidé (couleurs, étiquettes) ; cible = pièce à montrer ; tenu = flexible pris en main. */
  function maj(e, lecture, aide, cible, tenu) {
    const o = e.ouv, tourne = Moteur.marche(e);
    svg.classList.toggle('guide', aide); majEcrans(svg, lecture);
    for (const [n, c] of [['bp', BLEU], ['basBP', BLEU], ['centre', JAUNE], ['hp', ROUGE], ['basHP', ROUGE]]) {
      q(`[data-gaine="${n}"]`).setAttribute('stroke', c); q(`[data-gaz="${n}"]`).setAttribute('stroke', aide ? melange(e.v[n]) : c);
    }
    q('[data-gaz="boutJaune"]').setAttribute('stroke', aide ? (o.vJ ? melange(e.v.centre) : GAZ.air) : JAUNE);
    q('[data-gaz-rond]').setAttribute('fill', aide ? melange(e.v.centre) : '#1e3a4f');
    tous('[data-poignee]').forEach(g => { const d = g.dataset; g.style.transformOrigin = `${d.x}px ${d.y}px`; g.style.transform = `rotate(${o[d.poignee] ? 0 : 90 * d.cote}deg)`; });
    tous('[data-volant]').forEach(g => { const d = g.dataset, v = o[d.volant]; g.setAttribute('transform', `rotate(${-v * 360 + 45 * Math.min(1, v)} ${d.x} ${d.y})`); });
    tous('[data-bouchon]').forEach(g => { g.style.display = e.bouchons[g.dataset.bouchon] ? '' : 'none'; });
    for (const c of ['BP', 'HP']) {
      q(`[data-tige="${c}"]`).setAttribute('transform', `translate(${(-SENS[c] * e.tige[c] * 10).toFixed(1)} 0)`);       // vissée, la tige rentre
      const l = q(`[data-ligne="${c}"]`); l.setAttribute('stroke', Moteur.ligne(e, c) > 0 ? GAZ.fluide : '#334155'); l.style.display = aide ? '' : 'none';
      // flexible : pend dans l'air, ou posé sur une prise et descendu par le vissage
      const s = e.sur[c], x = X[s || c], y = s ? Y_PRISE - (3 - e.vis[c]) * 9 : Y_LIBRE - (tenu === c ? 14 : 0), h = y - 22;
      const d = `M${X[c]} ${Y_VANNE + 40}C${X[c]} ${x === X[c] ? h - 30 : h - 60} ${x} ${x === X[c] ? Y_VANNE + 60 : Y_VANNE + 90} ${x} ${h}`;
      tous(`[data-flex="${c}"] path`).forEach(p => { if (p.getAttribute('d') !== d) p.setAttribute('d', d); });
      const b = q(`[data-bout="${c}"]`); b.setAttribute('transform', `translate(${x} ${y})`); b.style.pointerEvents = s ? 'none' : ''; b.setAttribute('tabindex', s ? '-1' : '0'); b.classList.toggle('tenu', tenu === c);
      let t = ''; for (let k = 0; k < 12; k++) { const a = (k / 12 + e.vis[c]) * 2 * Math.PI; if (Math.cos(a) > .05) t += `M${(26 * Math.sin(a)).toFixed(1)} -16V27`; }
      q(`[data-stries="${c}"]`).innerHTML = `<path d="${t}" stroke="#6b430b" stroke-width="3.500" opacity=".6"/>`;
      const port = q(`[data-port="${c}"]`), T = e.tige[c]; port.style.display = aide && !e.bouchons['tige' + c] ? '' : 'none';
      if (T === 0) statut(port, 'PRISE ISOLÉE', '#ef4444'); else if (T === Moteur.AVANT) statut(port, 'LIGNE FERMÉE', '#7c3aed'); else statut(port, 'PRISE OUVERTE', '#16a34a');
    }
    // pompe à vide pendant la pose, coffret électrique pendant la dépose
    const pose = e.phase === 'pose', P = q('[data-pompe-corps]'), K = q('[data-coffret]');
    q('[data-bout-jaune]').setAttribute('transform', `translate(0 ${e.jauneBranche ? 100 : 0})`);
    P.style.opacity = pose ? 1 : 0; P.style.visibility = pose ? '' : 'hidden'; P.classList.toggle('vibre', e.pompe); K.style.display = pose ? 'none' : '';
    q('[data-interrupteur]').innerHTML = e.pompe ? '<rect x="527" y="1233" width="40" height="33" rx="5" fill="#16a34a"/>' : '<rect x="527" y="1270" width="40" height="27" rx="5" fill="#334155"/>';
    q('[data-aig-lp]').setAttribute('transform', `translate(0 ${1178 - Math.min(38, Math.max(0, Moteur.bar(e, 'circBP')) * 15)})`);
    const lp = q('[data-lp]'); lp.style.display = aide ? '' : 'none'; statut(lp, e.pressostat ? 'FERMÉ' : 'OUVERT', e.pressostat ? '#16a34a' : '#ef4444');
    q('[data-armature]').setAttribute('transform', tourne ? 'translate(3 5)' : ''); q('[data-armature]').firstChild.setAttribute('fill', tourne ? '#94a3b8' : '#e2e8f0');
    q('[data-tournevis]').style.display = e.force ? '' : 'none';
    q('[data-compresseur]').classList.toggle('vibre', tourne);
    if (e.force) statut(q('[data-marche]'), 'EN MARCHE · FORCÉ', '#fde047', '#422006'); else if (tourne) statut(q('[data-marche]'), 'EN MARCHE', '#22c55e', '#052e16'); else statut(q('[data-marche]'), 'ARRÊT', '#ef4444');
    tous('[data-etat]').forEach(g => {
      const v = o[g.dataset.etat]; g.style.display = aide ? '' : 'none';
      g.firstChild.setAttribute('fill', v === 0 ? '#ef4444' : v === 1 ? '#16a34a' : '#d97706'); g.lastChild.textContent = v === 0 ? 'FERMÉ' : v === 1 ? 'OUVERT' : 'EN COURS';
    });
    const m = q('[data-main]'), c = cible && CIBLES[cible]; m.style.display = c ? '' : 'none'; if (c) m.setAttribute('transform', `translate(${c[0]} ${c[1]})`);
    // jet de fluide ; petit = la fuite inévitable côté HP
    const cle = e.jet > 0 ? e.jetOu + e.petit : '';
    if (cle !== jetVu) {
      jetVu = cle; svg.classList.toggle('secousse', !!cle && !e.petit);
      const [x, y, a] = e.jetOu === 'jaune' ? [500, 950, 90] : [X[e.jetOu] || 0, 915, -90], n = e.petit ? 9 : 26;
      q('[data-jet]').innerHTML = cle ? `<g transform="translate(${x} ${y}) rotate(${a}) scale(${e.petit ? .5 : 1})">${Array.from({ length: n }, (_, k) => `<circle r="${10 + k % 5 * 6}" fill="${k % 3 ? '#e0f2fe' : '#bbf7d0'}" style="--a:${(k * 37 % 50) - 25}deg;animation-delay:${(k * .06).toFixed(2)}s"/>`).join('')}</g>` : '';
    }
  }
  return { maj };
}

// ============ VUE RAPPROCHÉE ============
const LOUPES = {
  volBP: { nom: 'Volant BP du manifold', droite: 'Fermer', gauche: 'Ouvrir' }, volHP: { nom: 'Volant HP du manifold', droite: 'Fermer', gauche: 'Ouvrir' },
  tigeBP: { nom: 'Rotalock BP (compresseur)', droite: 'Visser', gauche: 'Dévisser' }, tigeHP: { nom: 'Rotalock HP (bouteille)', droite: 'Visser', gauche: 'Dévisser' },
  raccBP: { nom: 'Raccord du flexible bleu', droite: 'Visser', gauche: 'Dévisser' }, raccHP: { nom: 'Raccord du flexible rouge', droite: 'Visser', gauche: 'Dévisser' },
};
function dessinLoupe(svg, piece) {
  if (piece.startsWith('racc')) return Scene.dessinLoupe(svg, 'connecteur');
  if (piece.startsWith('vol')) return Scene.dessinLoupe(svg, piece);
  // tige à carré et clé à cliquet
  svg.setAttribute('viewBox', '0 0 300 300');
  svg.innerHTML = degrades('l') + `<circle cx="150" cy="150" r="146" fill="#0b1626" stroke="#2b4a68" stroke-width="3"/><rect x="62" y="62" width="176" height="176" rx="26" fill="url(#l-laiton)" stroke="#6b430b" stroke-width="4"/><circle cx="150" cy="150" r="62" fill="#3b2a0b"/>
    <g data-tourne><path d="M150 150V30" stroke="#0b1220" stroke-width="42" stroke-linecap="round"/><path d="M150 150V30" stroke="url(#l-acierH)" stroke-width="34" stroke-linecap="round"/><path d="M142 92V32" stroke="#f8fafc" stroke-width="6" stroke-linecap="round" opacity=".8"/>
    <circle cx="150" cy="150" r="50" fill="url(#l-hexA)" stroke="#334155" stroke-width="4"/><circle cx="150" cy="150" r="33" fill="#475569"/><rect x="130" y="130" width="40" height="40" rx="3" fill="#e2e8f0" stroke="#1e293b" stroke-width="4"/><circle cx="150" cy="36" r="8" fill="#dc2626"/></g>`;
  const g = svg.querySelector('[data-tourne]');
  return a => g.setAttribute('transform', `rotate(${a.toFixed(1)} 150 150)`);
}
/** Coupe de la Rotalock (mode guidé) : le clapet se déplace entre le siège arrière et le siège avant. */
function dessinCoupe(svg, c) {
  svg.setAttribute('viewBox', '0 0 320 176');
  svg.innerHTML = degrades('k') + `<rect x="84" y="42" width="160" height="96" rx="12" fill="#d9a83f" stroke="#6b430b" stroke-width="3"/><rect x="132" y="136" width="66" height="22" fill="#a4711b"/>
    <path data-l d="M0 90H122" stroke-width="22"/><path d="M0 78H84M0 102H84" stroke="#d67a3a" stroke-width="4"/>
    <path d="M165 100V176" stroke="${GAZ.fluide}" stroke-width="24"/><rect x="118" y="66" width="86" height="48" fill="${GAZ.fluide}"/><path data-p d="M218 112V0" stroke-width="20"/><rect data-p2 x="204" y="68" width="24" height="44"/>
    <path d="M118 60v18M118 102v18M204 60v18M204 102v18" stroke="#6b430b" stroke-width="7"/><rect x="230" y="74" width="26" height="32" fill="#334155"/>
    <g data-clapet><rect x="186" y="84" width="120" height="12" fill="url(#k-acier)" stroke="#334155"/><rect x="184" y="68" width="16" height="44" rx="2" fill="#e2e8f0" stroke="#334155" stroke-width="2"/></g>
    <text x="6" y="66" font-size="19" font-weight="700" fill="#e2e8f0">Ligne</text><text x="236" y="24" font-size="19" font-weight="700" fill="#e2e8f0">Prise</text><text x="204" y="170" font-size="17" font-weight="700" fill="#e2e8f0">${c === 'BP' ? 'Compresseur' : 'Bouteille'}</text>`;
  const q = s => svg.querySelector(s);
  return (t, max) => {
    q('[data-clapet]').setAttribute('transform', `translate(${(-t / max * 62).toFixed(1)} 0)`);
    q('[data-l]').setAttribute('stroke', t === max ? '#334155' : GAZ.fluide);
    q('[data-p]').setAttribute('stroke', t > 0 ? GAZ.fluide : '#0b1220'); q('[data-p2]').setAttribute('fill', t > 0 ? GAZ.fluide : '#0b1220');
  };
}
function creerCadrans(svg) {
  svg.setAttribute('viewBox', '0 0 620 310');
  svg.innerHTML = enPlus('c') + `<rect x="4" y="4" width="612" height="302" rx="44" fill="url(#c-coque)"/><rect x="18" y="18" width="584" height="274" rx="34" fill="#111a26"/>` + ecran('c', 165, 155, 126, 'BP', 10) + ecran('c', 455, 155, 126, 'HP', 30);
  return lecture => majEcrans(svg, lecture);
}
return { creerScene, creerCadrans, dessinLoupe, dessinCoupe, LOUPES };
})();
