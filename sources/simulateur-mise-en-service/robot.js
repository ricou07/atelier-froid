// Essai de la page : à coller dans la console du navigateur. Joue le mode guidé avec de vrais appuis sur l'écran.
// robot('tout') lance ; robot.log = consignes suivies ; robot.fini = texte du bilan.
window.robot = async (exercice, jusqua) => {
  const $ = s => document.querySelector(s), dors = ms => new Promise(r => setTimeout(r, ms)); robot.log = []; robot.fini = null; robot.stop = false;
  const appui = (x, y) => { const c = document.elementFromPoint(x, y); (c.closest('.piece,button') || c).dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y })); };
  if (exercice) { $(`input[value=${exercice}]`).checked = true; $('#go').click(); await dors(300); }
  let vu = '', repete = 0;
  for (let i = 0; i < 3000 && !robot.stop; i++) {
    const t = $('#consigne').textContent, outil = $('#outils .appel');
    if (t !== vu) { robot.log.push(t); vu = t; repete = 0; } else if (++repete > 200) { robot.fini = 'BLOQUÉ : ' + t; return; }
    if (jusqua && t.includes(jusqua)) { robot.fini = 'arrêt demandé'; return; }
    if ($('#erreur').open) { robot.fini = 'ERREUR ' + $('#erreur').textContent; return; }
    if ($('#termine').classList.contains('appel')) { $('#termine').click(); await dors(300); robot.fini = $('#bilan').innerText; return; }
    if ($('#papiers').open) { document.querySelectorAll('#choix-docs input').forEach(c => { c.checked = ['cerfa', 'suivi'].includes(c.value); }); $('#papiers [value=ok]').click(); await dors(200); continue; }
    if (outil) { outil.click(); await dors(60); continue; }
    if (!$('#loupe').hidden) {
      const regle = /détendeur/.test(t), g = $('#gauche').textContent.slice(1), d = $('#droite').textContent.slice(1);
      const verbe = regle ? 'Monter' : /errer|serre/i.test(t) ? 'Serrer' : /Dévisse|dévisser/.test(t) ? 'Dévisser' : /^Ouvre/.test(t) ? 'Ouvrir' : /visse/i.test(t) ? 'Visser' : /ferme/i.test(t) ? 'Fermer' : /ouvre/i.test(t) ? 'Ouvrir' : null;
      const b = d.startsWith(verbe) ? $('#droite') : g.startsWith(verbe) ? $('#gauche') : null;
      if (!b) { $('#fermer').click(); await dors(80); continue; }
      const p = n => b.dispatchEvent(new PointerEvent(n, { bubbles: true, pointerId: 1 })); b.setPointerCapture = () => {};
      p('pointerdown'); for (let k = 0; k < 700 && $('#consigne').textContent === t; k++) await dors(10); p('pointerup'); await dors(750); if (!$('#loupe').hidden) $('#fermer').click(); await dors(50); continue;
    }
    const a = $('[data-main]');
    if (a.style.display !== 'none') { await dors(420); const r = a.getBoundingClientRect(); if (a.style.display !== 'none' && $('#consigne').textContent === t) appui(r.left + r.width / 2, r.top + r.height / 2); await dors(120); } else await dors(150);
  }
};
