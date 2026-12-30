// Joue des dépannages complets dans la page, avec de vrais clics. À coller dans la console, puis :  await robot(1)  ou  await robotTous()
// Chaque panne doit finir à 20/20 en évaluation, sans erreur dans la console.
window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16);   // un navigateur en arrière-plan bride l'affichage, pas les minuteries
window.robot = async n => {
  const $ = s => document.querySelector(s), pause = ms => new Promise(r => setTimeout(r, ms));
  const tape = s => { const g = typeof s === 'string' ? $(s) : s; if (!g) throw new Error(`Panne ${n} : introuvable ${s}`); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); };
  const vue = v => tape(`[data-vue=${v}]`), ARMOIRE = /^(X\d+|PE|Q\d|F\d|KM1|S\d|H\d)$/;
  const agir = (ou, quoi) => { vue(ARMOIRE.test(ou) ? 'armoire' : 'installation'); tape(`[data-piece="${ou}"]`); tape(`#fiche [data-g=${quoi}]`); };
  const vu = ou => { vue(ARMOIRE.test(ou) ? 'armoire' : 'installation'); tape(`[data-piece="${ou}"]`); return $('#fiche .vu').textContent; };
  for (const d of ['bilan', 'erreur', 'carnet']) if ($('#' + d).open) $('#' + d).close();
  await pause(60); if (!$('#depart').open) $('#depart').showModal();
  $('#panne').value = String(n); $('input[value=evaluation]').checked = true; $('#go').click(); await pause(60);
  const P = Pannes.CAUSES[n - 1], [ou, quoi] = P.repare, geste = Moteur.COMPOSANTS[ou].gestes[quoi][1] === 'geste';
  tape('[data-outil=elec]'); tape('[data-outil=froid]');
  tape('[data-outil=V]'); vue('armoire'); tape('[data-borne="X1:h"]'); tape('[data-borne="X2:h"]'); await pause(320);
  const u = $('.ecran').innerText;
  if (!geste) { agir('Q1', 'basculer'); agir('Q1', 'cadenas'); agir('Q1', 'vat'); }
  agir(ou, quoi);
  if (!geste) { agir('Q1', 'cadenas'); agir('Q1', 'basculer'); }
  while ($('#vitesse').textContent !== 'Temps ×20') tape('#vitesse');
  for (let i = 0; i < 80; i++) {
    await pause(250);
    if (/Déclenché/.test(vu('F1'))) agir('F1', 'rearmer'); if (/Déclenché/.test(vu('B1'))) agir('B1', 'rearmer');
    if (i > 30 && vu('M2') === 'Il tourne.') break;
  }
  tape('#termine'); tape('#termine'); await pause(50);
  return `${n} ${P.id} : ${u.replace(/\s+/g, ' ')} · ${$('#bilan .note') ? $('#bilan .note').innerText.replace(/\s+/g, '') : '?'} ${[...document.querySelectorAll('#bilan li b')].map(x => x.innerText.replace(/\s+/g, ' ')).join(' ; ')}`;
};
window.robotTous = async (de = 1, a = Pannes.CAUSES.length) => { const l = []; for (let n = de; n <= a; n++) l.push(await robot(n)); return l; };
