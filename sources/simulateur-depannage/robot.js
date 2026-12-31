// Joue des dépannages complets dans la page, avec de vrais clics. À coller dans la console, puis :  await robot(1)  ou  await robotTous()
// Chaque panne doit finir à 20/20 en évaluation, sans erreur dans la console.
window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16);   // un navigateur en arrière-plan bride l'affichage, pas les minuteries
window.robot = async (n, fluide = 'R134a') => {      // n = 0 : fonctionnement normal
  const $ = s => document.querySelector(s), pause = ms => new Promise(r => setTimeout(r, ms));
  const tape = s => { const g = typeof s === 'string' ? $(s) : s; if (!g) throw new Error(`Panne ${n} : introuvable ${s}`); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); };
  const vue = v => tape(`[data-vue=${v}]`), ARMOIRE = /^(X\d+|PE|Q\d|F\d|KM1|S\d|H\d)$/;
  const agir = (ou, quoi) => { vue(ARMOIRE.test(ou) ? 'armoire' : 'installation'); tape(`[data-piece="${ou}"]`); tape(`#fiche [data-g=${quoi}]`); };
  const vu = ou => { vue(ARMOIRE.test(ou) ? 'armoire' : 'installation'); tape(`[data-piece="${ou}"]`); return $('#fiche .vu').textContent; };
  for (const d of ['bilan', 'erreur', 'carnet']) if ($('#' + d).open) $('#' + d).close();
  await pause(60); if (!$('#depart').open) $('#depart').showModal();
  $(`input[value=${n ? 'depannage' : 'normal'}]`).click(); if (n) $('#panne').value = String(n); $('#fluide').value = fluide; $('input[value=evaluation]').checked = true; $('#go').click(); await pause(60);
  // appuie sur la prochaine étape du panneau, dans l'ordre des reels, jusqu'à ce qu'il se ferme
  const etapes = async nom => { for (let i = 0; i < 900; i++) { const s = Procedures.LISTES[nom].find(x => $(`#fiche [data-e="${x.id}"]`)); if (s) { tape(`#fiche [data-e="${s.id}"]`); if (s.id === 'c-marche') { await pause(400); for (const p of ['F1', 'B1']) for (let k = 0; k < 80 && /Déclenché/.test(vu(p)); k++) { agir(p, 'rearmer'); await pause(200); } if ($('#reprendre') && !$('#reprendre').hidden || $('#fiche').hidden || !$('#fiche .manos')) { await pause(300); tape('#reprendre'); } } } else if ($('#fiche').hidden && $('#reprendre').hidden) return; await pause(60); } throw new Error('procédure sans fin ' + nom); };
  const manos = async nom => { if ($('[data-outil=P]').getAttribute('aria-pressed') !== 'true') tape('[data-outil=P]'); vue('installation'); tape('[data-piece=vanneBP]'); await etapes(nom); };
  const vite = () => { while ($('#vitesse').textContent !== 'Temps ×20') tape('#vitesse'); };
  const P = n ? Pannes.CAUSES[n - 1] : { id: 'normal', repare: ['B3', 'plus'] }, [ou, quoi] = P.repare, type = Moteur.COMPOSANTS[ou].gestes[quoi][1], geste = type === 'geste';
  tape('[data-outil=elec]'); tape('[data-outil=froid]');
  tape('[data-outil=V]'); vue('armoire'); tape('[data-borne="X1:h"]'); tape('[data-borne="X2:h"]'); await pause(320);
  const u = $('.ecran').innerText;
  if (!geste) { agir('Q1', 'basculer'); agir('Q1', 'cadenas'); agir('Q1', 'vat'); }
  if (n) agir(ou, quoi); vite();
  if (type === 'fluide') await etapes('fluide'); else if (!n) await manos('pose');
  if (type === 'piece') { agir('Q1', 'cadenas'); agir('Q1', 'basculer'); }
  for (let i = 0; i < 80; i++) {
    await pause(250);
    if (/Déclenché/.test(vu('F1'))) agir('F1', 'rearmer'); if (/Déclenché/.test(vu('B1'))) agir('B1', 'rearmer');
    if (i > 30 && vu('M2') === 'Il tourne.') break;
  }
  if (type === 'fluide' || !n) await manos('depose');
  tape('#termine'); tape('#termine'); await pause(50);
  return `${n} ${P.id} ${fluide} : ${u.replace(/\s+/g, ' ')} · ${$('#bilan .note') ? $('#bilan .note').innerText.replace(/\s+/g, '') : '?'} ${[...document.querySelectorAll('#bilan li b')].map(x => x.innerText.replace(/\s+/g, ' ')).join(' ; ')}`;
};
window.robotTous = async (de = 1, a = Pannes.CAUSES.length) => { const l = []; for (let n = de; n <= a; n++) l.push(await robot(n)); return l; };
