// Robot d'essai : joue la partie guidée par l'interface, comme un élève (outil qui clignote, anneau, fenêtres).
// Dans la console de la page :  await import('/sources/simulateur-recuperation/robot.js'); await robot()
// robot('texte') s'arrête quand la consigne contient ce texte. window.vus : consignes affichées.
window.robot = async (arret, reprendre) => {
  const $ = s => document.querySelector(s), dors = ms => new Promise(r => setTimeout(r, ms)), vus = window.vus = reprendre ? window.vus : [];
  const pointe = (el, type) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1 }));
  Element.prototype.setPointerCapture = () => {};
  const visible = el => el && getComputedStyle(el).display !== 'none';
  if (!reprendre) { if ($('#bilan').open) $('#bilan [data-suite=choix]').click(); $('input[name=mode][value=guide]').checked = true; $('#go').click(); }
  /** pièce sous l'anneau, trouvée comme le ferait un doigt */
  const sousAnneau = svg => {
    const m = $(svg + ' [data-main]'); if (m.style.display === 'none') return null;
    const [x, y] = m.getAttribute('transform').match(/-?[\d.]+/g).map(Number), pt = $(svg).createSVGPoint(); pt.x = x; pt.y = y;
    const p = pt.matrixTransform($(svg).getScreenCTM()), vu = document.elementFromPoint(p.x, p.y); return vu?.closest('.piece') || `rien sous l'anneau (${Math.round(p.x)}, ${Math.round(p.y)}) : ${vu?.id || vu?.tagName}`;
  };
  for (let i = 0; i < 4000; i++) {
    await dors(50);
    const texte = $('#consigne').textContent; if (vus.at(-1) !== texte) vus.push(texte);
    if (arret && texte.includes(arret)) return 'arrêt : ' + texte;
    if ($('#erreur').open) return 'ERREUR ' + $('#erreur-titre').textContent + ' / ' + texte;
    if ($('#rack').open) { const max = parseFloat($('#rack small').textContent.match(/[\d,]+/)?.[0].replace(',', '.') || 0), b = [...document.querySelectorAll('#rack button[data-i]')].filter(x => /max/.test(x.textContent)).sort((x, y) => parseFloat(x.querySelector('strong').textContent.replace(',', '.')) - parseFloat(y.querySelector('strong').textContent.replace(',', '.')))[0]; b.click(); continue; }
    if ($('#peser').open) { if (/note la masse|Note la masse/.test(texte)) { $('#b-noter').click(); } else $('#b-tare').click(); await dors(60); $('#peser [data-fermer]').click(); await dors(60); continue; }
    if ($('#papiers').open) {
      const m = [...document.querySelectorAll('#masses b')].map(b => parseFloat(b.textContent.replace(',', '.'))); $('#masse').value = (m[1] - m[0]).toFixed(2).replace('.', ',');
      document.querySelectorAll('#docs label').forEach(l => { l.firstChild.checked = /suivi|Cerfa/.test(l.textContent); }); $('#papiers-form button[type=submit]').click(); await dors(60);
      if ($('#papiers').open) return 'fiche refusée : ' + $('#papiers-info').textContent; continue;
    }
    if ($('#termine').classList.contains('appel')) { $('#termine').click(); await dors(100); return $('#bilan').innerText; }
    const outil = $('#outils .appel'); if (outil) { if (visible($('#facade')) && visible($('#ranger'))) $('#ranger').click(); outil.click(); continue; }
    if (!$('#loupe').hidden) {
      if (!/Ouvre|Ferme|Visse|évisse|Vérifie|décolle|Rouvre|Remets la tige|Reviens en arrière/.test(texte)) { $('#fermer').click(); continue; }
      const b = $(/Ouvre le volant|Ouvre la vanne vapeur|Dévisse|Vérifie|Ferme le robinet|Rouvre|Reviens/.test(texte) ? '#gauche' : '#droite');
      pointe(b, 'pointerdown');
      for (let k = 0; k < 300 && $('#consigne').textContent === texte && !$('#loupe').hidden && !$('#erreur').open; k++) await dors(20);
      if (/décolle/.test(texte)) await dors(150);
      pointe(b, 'pointerup'); await dors(60); if (!$('#loupe').hidden) $('#fermer').click();
      continue;
    }
    if (visible($('#facade'))) { const p = sousAnneau('#tableau'); if (typeof p === 'string') return p; if (p) { p.dispatchEvent(new MouseEvent('click', { bubbles: true })); await dors(900); continue; } }
    if (visible($('#ranger')) && visible($('#facade')) && !/Laisse|Surveille|Attends|vide/.test(texte)) { $('#ranger').click(); continue; }
    const p = sousAnneau('#dessin'); if (!p) continue;
    if (typeof p === 'string') { if (visible($('#ranger')) && visible($('#facade'))) { $('#ranger').click(); continue; } return p + ' / ' + texte; }
    p.dispatchEvent(new MouseEvent('click', { bubbles: true })); await dors(100);
  }
  return 'trop long : ' + $('#consigne').textContent;
};
