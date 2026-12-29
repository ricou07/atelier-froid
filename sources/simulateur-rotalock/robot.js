// Robot d'essai : joue une partie guidée par l'interface, comme un élève (anneau jaune, outil qui clignote, consigne).
// Dans la console de la page :  await import('/sources/simulateur-rotalock/robot.js'); await robot('tout')
window.robot = async (exercice, arret) => {
  const $ = s => document.querySelector(s), dors = ms => new Promise(r => setTimeout(r, ms)), vus = window.vus = [];
  const pointe = (el, type) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1 }));
  Element.prototype.setPointerCapture = () => {};
  if ($('#bilan').open) $('#bilan [data-suite=choix]').click();
  $(`input[name=exercice][value=${exercice}]`).checked = true; $('input[name=mode][value=guide]').checked = true; $('#go').click();
  for (let i = 0; i < 1500; i++) {
    await dors(60); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));   // l'écran est à jour
    const texte = $('#consigne').textContent; if (vus[vus.length - 1] !== texte) vus.push(texte);
    if (arret && texte.includes(arret)) return 'arrêt : ' + texte;
    if ($('#erreur').open) return 'ERREUR ' + $('#erreur-titre').textContent;
    if ($('#termine').classList.contains('appel')) { $('#termine').click(); await dors(100); return $('#bilan').innerText; }
    if ($('#suite').classList.contains('appel')) { $('#suite').click(); continue; }
    const outil = $('#outils .appel'); if (outil) { outil.click(); continue; }
    if (!$('#loupe').hidden) {
      const sens = /arrière|Ouvre|Dévisse|Finis|Reviens/.test(texte) ? '#gauche' : '#droite', b = $(sens), n = $('#loupe-nom').textContent;
      if (!/Ouvre|Ferme|Visse|visse|ige|Rotalock|évisse/.test(texte)) { $('#fermer').click(); continue; }
      pointe(b, 'pointerdown');
      for (let k = 0; k < 200 && $('#consigne').textContent === texte && !$('#loupe').hidden; k++) await dors(30);
      pointe(b, 'pointerup'); await dors(60); if (!$('#loupe').hidden) $('#fermer').click();
      continue;
    }
    const m = $('[data-main]'); if (m.style.display === 'none') continue;
    const [x, y] = m.getAttribute('transform').match(/[\d.]+/g).map(Number), pt = $('#dessin').createSVGPoint(); pt.x = x; pt.y = y;
    const p = pt.matrixTransform($('#dessin').getScreenCTM()), piece = document.elementFromPoint(p.x, p.y)?.closest('.piece');
    if (!piece) return `rien à toucher sous l'anneau : ${texte}`;
    if (piece.dataset.piece === 'contacteur') {
      pointe(piece, 'pointerdown'); while (!/relâche/.test($('#consigne').textContent)) await dors(30); pointe(piece, 'pointerup'); await dors(200);
    } else piece.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await dors(120);
  }
  return 'trop long : ' + $('#consigne').textContent;
};
