// Schémas de l'armoire, redessinés pour la régulation par pump down. Dessin fixe.
const Schemas = (() => {
const N = '#0369a1', P = '#14171c', C = '#b91c1c', NOIR = '#0f172a';
const t = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.t || 19}" font-weight="${o.g || 700}" fill="${o.c || NOIR}" text-anchor="${o.a || 'start'}">${s}</text>`;
const l = (d, c = NOIR, e = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${e}"/>`;
const pt = (x, y, c = NOIR) => `<circle cx="${x}" cy="${y}" r="6.500" fill="${c}"/>`;
const num = (x, y, s) => t(x, y, s, { t: 16, c: '#a16207' });
/** Contact vertical de y à y+80. nf : normalement fermé. */
const contact = (x, y, nom, a, b, c, nf, cote = -1) => l(`M${x} ${y}V${y + 22}M${x} ${y + 58}V${y + 80}`, c) + l(nf ? `M${x} ${y + 58}L${x + 14} ${y + 16}M${x} ${y + 22}H${x + 18}` : `M${x} ${y + 58}L${x - 22} ${y + 20}`, c) + t(x + 8, y + 12, a, { t: 15 }) + t(x + 8, y + 76, b, { t: 15 }) + t(cote < 0 ? x - 32 : x + 34, y + 48, nom, { a: cote < 0 ? 'end' : 'start', t: 21 });
const borne = (x, y, n, d = 1) => `<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="${NOIR}" stroke-width="3"/>${l(`M${x - 13} ${y + 13}L${x + 13} ${y - 13}`, NOIR, 2.5)}${t(x + 17 * d, y + 6, n, { t: 17, c: '#1d4ed8', a: d > 0 ? 'start' : 'end' })}`;
const bobine = (x, y, nom, a, b) => l(`M${x} ${y}V${y + 24}M${x} ${y + 66}V${y + 90}`, C) + `<rect x="${x - 32}" y="${y + 24}" width="64" height="42" fill="#fff" stroke="${NOIR}" stroke-width="4"/>` + t(x + 8, y + 16, a, { t: 15 }) + t(x + 8, y + 86, b, { t: 15 }) + t(x, y + 52, nom, { a: 'middle', t: 19 });
const lampe = (x, y, nom) => l(`M${x} ${y}V${y + 22}M${x} ${y + 68}V${y + 90}`, C) + `<circle cx="${x}" cy="${y + 45}" r="23" fill="#fff" stroke="${NOIR}" stroke-width="4"/>${l(`M${x - 16} ${y + 29}L${x + 16} ${y + 61}M${x + 16} ${y + 29}L${x - 16} ${y + 61}`, NOIR, 3)}` + t(x - 24, y + 22, nom, { t: 19, a: 'end' });
const moteur = (x, y, nom, sous) => `<circle cx="${x}" cy="${y}" r="52" fill="#fff" stroke="${NOIR}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="45" fill="none" stroke="${NOIR}" stroke-width="2"/>${t(x, y - 2, 'M', { a: 'middle', t: 30 })}${t(x, y + 26, '1 ~', { a: 'middle', t: 21 })}${t(x + 60, y + 8, nom, { t: 22 })}${t(x, y + 82, sous, { a: 'middle', t: 19, g: 600 })}`;
const cadre = (titre, dedans) => `<rect width="1000" height="1400" fill="#fbfaf5"/>${t(500, 56, titre, { a: 'middle', t: 30 })}${dedans}`;
const boite = (x, y, s) => `<rect x="${x}" y="${y}" width="44" height="40" fill="#fff" stroke="${NOIR}" stroke-width="3"/>${t(x + 22, y + 28, s, { a: 'middle', t: 21 })}${l(`M${x + 44} ${y + 20}h26`, NOIR, 2)}`;

/** Pôle de sectionneur : barre de séparation en haut, et cartouche sur la lame si fus. */
const section = (x, y, a, b, c, fus) => l(`M${x} ${y}V${y + 20}M${x} ${y + 58}V${y + 80}M${x} ${y + 58}L${x - 22} ${y + 20}`, c) + l(`M${x - 10} ${y + 20}h20`, c) + (fus ? `<rect x="-7" y="-13" width="14" height="26" fill="none" stroke="${c}" stroke-width="3" transform="translate(${x - 11} ${y + 39}) rotate(-30)"/>` : '') + t(x + 9, y + 12, a, { t: 15 }) + t(x + 9, y + 76, b, { t: 15 });

function puissance(svg) {
  svg.setAttribute('viewBox', '0 0 1000 1400');
  const pole = (x, y, a, b, c) => l(`M${x} ${y}V${y + 22}M${x} ${y + 58}V${y + 80}M${x} ${y + 58}L${x - 22} ${y + 20}`, c) + t(x + 9, y + 12, a, { t: 15 }) + t(x + 9, y + 76, b, { t: 15 });
  const therm = (x, y, a, b, c) => l(`M${x} ${y}V${y + 22}H${x + 24}V${y + 56}H${x}V${y + 80}`, c) + t(x + 9, y + 12, a, { t: 15 }) + t(x + 9, y + 76, b, { t: 15 });
  svg.innerHTML = cadre('Schéma de puissance', `
  ${t(30, 126, 'Ph', { c: P })}${t(30, 186, 'N', { c: N })}${t(30, 246, 'PE', { c: '#4d7c0f' })}
  ${l('M62 120H190M250 120H930', P)}${l('M62 180H190M250 180H870', N)}${l('M62 240H112', '#4d7c0f')}${l('M190 120L250 102', P)}${l('M190 180L250 162', N)}${l('M220 111V171', NOIR, 2)}
  ${borne(100, 120, '')}${borne(100, 180, '')}${borne(100, 240, '')}${t(114, 106, 'X1', { t: 17, c: '#1d4ed8' })}${t(114, 166, 'X2', { t: 17, c: '#1d4ed8' })}${t(118, 246, 'terre', { t: 17 })}
  ${t(196, 218, 'Q1', { t: 22 })}${t(174, 142, '3', { t: 15 })}${t(256, 142, '4', { t: 15 })}${t(174, 202, '1', { t: 15 })}${t(256, 202, '2', { t: 15 })}
  ${num(150, 112, '2')}${num(150, 172, '3')}${num(420, 112, '4')}${num(420, 172, '5')}
  ${pt(380, 180, N)}${pt(480, 120, P)}${l('M380 180V270', N)}${l('M480 120V270', P)}
  ${l('M870 180V290', N)}${l('M930 120V290', P)}${t(900, 322, 'vers F2', { a: 'middle' })}${t(900, 346, '(commande)', { a: 'middle', t: 17, g: 600 })}
  ${t(290, 320, 'Q2', { t: 22 })}${section(380, 270, '1', '2', N)}${section(480, 270, '3', '4', P, 1)}${t(530, 318, 'aM 8 A', { t: 17, g: 600 })}${l('M369 308H469', NOIR, 2)}
  ${l('M380 350V450', N)}${l('M480 350V450', P)}${num(356, 405, '7')}${num(448, 405, '10')}
  ${t(280, 500, 'KM1', { t: 22 })}${pole(380, 450, '1', '2', N)}${pole(480, 450, '3', '4', P)}${pole(580, 450, '5', '6', P)}${l('M369 488H569', NOIR, 2)}
  ${l('M380 530V630', N)}${l('M480 530V630M580 530V630', P)}${t(326, 578, 'F1 embroché', { a: 'end', t: 17, g: 600 })}${t(326, 600, 'sous KM1', { a: 'end', t: 17, g: 600 })}${[380, 480, 580].map(x => `<rect x="${x - 6}" y="556" width="12" height="50" rx="3" fill="#d9905f" stroke="${NOIR}" stroke-width="2"/>`).join('')}
  <rect x="340" y="640" width="290" height="60" fill="none" stroke="${NOIR}" stroke-width="2" stroke-dasharray="9 7"/>${t(290, 680, 'F1', { t: 22 })}${therm(380, 630, '', '2', N)}${therm(480, 630, '', '4', P)}${therm(580, 630, '', '6', P)}
  ${l('M480 710V750H690V420H580V450', P)}${num(698, 590, '12')}
  ${l('M380 710V1010H410V1078', N)}${l('M580 710V970H470V1078', P)}${borne(380, 800, 'X3', -1)}${borne(580, 800, 'X4')}${num(390, 770, '9')}${num(590, 740, '13')}
  ${pt(580, 860, P)}${l('M580 860H780V890', P)}${borne(780, 890, 'X13')}${l('M780 899V910', P)}${contact(780, 910, '', '1', '2', P)}${boite(664, 930, 'P>')}${t(812, 956, 'B2', { t: 21 })}${t(812, 978, 'HP régulation', { t: 16, g: 600 })}${l('M780 990V1078', P)}${borne(780, 1032, 'X14')}${num(790, 1064, '15')}
  ${pt(380, 1000, N)}${l('M380 1000H440M500 1000H740M740 1000H765M795 1000H840V1078', N)}${l('M440 1000a30 22 0 0 1 60 0M765 1000a15 13 0 0 1 30 0', N)}
  ${t(388, 1072, 'N', { t: 16 })}${t(476, 1072, 'L', { t: 16 })}${t(760, 1072, 'L', { t: 16 })}${t(848, 1072, 'N', { t: 16 })}
  ${moteur(440, 1125, 'M2', 'compresseur')}${moteur(810, 1125, 'M3', 'ventilateur condenseur')}
  ${l('M388 1125H330V1160M314 1160H346M320 1168H340M326 1176H334', '#4d7c0f')}${l('M758 1125H700V1160M684 1160H716M690 1168H710M696 1176H704', '#4d7c0f')}
  ${t(500, 1290, 'La phase traverse deux pôles de KM1 et de F1, pour que les', { a: 'middle', t: 18, g: 600 })}${t(500, 1314, 'trois bilames du relais thermique voient le même courant.', { a: 'middle', t: 18, g: 600 })}`);
}
function commande(svg) {
  svg.setAttribute('viewBox', '0 0 1000 1400');
  const bas = 1290;
  svg.innerHTML = cadre('Schéma de commande · pump down', `
  ${l(`M40 120V${bas}H960`, N)}${l('M100 120V140H960', C)}${t(116, 98, 'F2', { t: 22 })}${l('M40 74V86M100 74V86M31 86h18M91 86h18M40 120L24 88M100 120L84 88', NOIR)}<rect x="-6" y="-11" width="12" height="22" fill="none" stroke="${NOIR}" stroke-width="3" transform="translate(92 104) rotate(-27)"/>${t(152, 98, 'gG 2 A', { t: 16, g: 600 })}${num(116, 132, '20')}${num(52, 1282, '21')}
  ${pt(170, 140, C)}${contact(170, 140, 'F1', '95', '96', C, 1)}${l('M170 220V280', C)}${borne(170, 250, 'X5')}${num(142, 278, '22')}
  ${boite(58, 304, 'P>')}${contact(170, 280, '', '1', '2', C, 1)}${t(58, 368, 'B1', { t: 19 })}${t(58, 388, 'HP sécu.', { t: 16, g: 600 })}
  ${pt(170, 288, C)}${l('M170 288H250V302M250 338V360H820V1130', C)}${l('M250 338L230 304', C)}${t(258, 354, '4', { t: 15 })}${borne(420, 360, '')}${t(404, 344, 'X7', { t: 17, c: '#1d4ed8' })}${num(560, 352, '29')}
  ${l('M170 360V450', C)}${borne(170, 405, 'X6')}${num(142, 438, '23')}${pt(170, 450, C)}${l('M170 450H740', C, 6)}${t(480, 436, 'ligne de sécurité', { a: 'middle', t: 17, c: C })}
  ${l('M170 450V600', C)}${boite(58, 620, 'P<')}${contact(170, 600, '', '1', '2', C)}${t(50, 596, 'B5 BP', { t: 17 })}${t(50, 690, 'régulation', { t: 16, g: 600 })}${l('M170 680V1130', C)}${borne(170, 760, 'X8')}${num(142, 820, '24')}${bobine(170, 1130, 'KM1', 'A1', 'A2')}${l(`M170 1220V${bas}`, N)}
  ${pt(330, 450, C)}${contact(330, 450, 'S1', '3', '4', C)}${l('M330 530V640', C)}${borne(330, 580, 'X9')}${num(302, 624, '25')}${boite(222, 660, 'θ>')}${contact(330, 640, '', '3', '4', C)}${t(230, 730, 'B3', { t: 19 })}${l('M330 720V1130', C)}${borne(330, 790, 'X10')}${num(302, 850, '26')}${bobine(330, 1130, 'EV1', '1', '2')}${l('M362 1175h18M380 1160l20 30h-20l20 -30z', NOIR, 3)}${l(`M330 1220V${bas}`, N)}
  ${pt(480, 450, C)}${l('M480 450V600', C)}${contact(480, 600, 'S2', '3', '4', C)}${l('M480 680V740H600', C)}${pt(600, 450, C)}${l('M600 450V600', C)}${contact(600, 600, 'KM1', '13', '14', C)}${l('M600 680V1090', C)}${pt(600, 740, C)}${borne(600, 800, 'X12')}${num(572, 860, '27')}${moteur(600, 1142, '', '')}${t(536, 1150, 'M1', { t: 22, a: 'end' })}${l(`M600 1194V${bas}`, N)}${borne(600, 1250, 'X11')}
  ${l('M740 450V600', C)}${contact(740, 600, 'S2', '13', '14', C)}${l('M740 680V1130', C)}${num(712, 860, '28')}${lampe(740, 1130, 'H1')}${l(`M740 1220V${bas}`, N)}
  ${lampe(820, 1130, 'H2')}${l(`M820 1220V${bas}`, N)}${pt(890, 140, C)}${contact(890, 140, 'F1', '97', '98', C)}${l('M890 220V1130', C)}${num(864, 860, '30')}${lampe(890, 1130, 'H3')}${l(`M890 1220V${bas}`, N)}${l('M960 140V1130', C)}${lampe(960, 1130, 'H4')}${l(`M960 1220V${bas}`, N)}
  ${[['KM1', 170], ['EV1', 330], ['ventil.', 600]].map(() => '').join('')}${t(600, 1325, 'ventilateur évaporateur', { a: 'middle', t: 16, g: 600 })}${t(740, 1325, 'forcé', { a: 'middle', t: 16, g: 600 })}${t(820, 1345, 'défaut HP', { a: 'middle', t: 16, g: 600 })}${t(890, 1325, 'therm.', { a: 'middle', t: 16, g: 600 })}${t(955, 1345, 'tension', { a: 'middle', t: 16, g: 600 })}${t(170, 1325, 'compresseur', { a: 'middle', t: 16, g: 600 })}${t(330, 1325, 'électrovanne', { a: 'middle', t: 16, g: 600 })}
  ${t(500, 1378, 'B3 commande EV1. La BP commande le compresseur par B5.', { a: 'middle', t: 18, g: 600 })}`);
}
return { puissance, commande };
})();
