// Joue un exercice complet dans le navigateur, avec les vrais boutons. À coller dans la console de simulateur-cta/
// Résultat dans window.robot : { note, mesures, erreurs }. Environ 1 minute.
window.robot = null;
(async () => {
  const $ = id => document.getElementById(id), pause = ms => new Promise(f => setTimeout(f, ms)), erreurs = [];
  const attendre = async (f, quoi) => { for (let i = 0; i < 150; i++) { if (f()) return; await pause(100); } erreurs.push('jamais : ' + quoi); };
  window.confirm = () => true;
  if (!$('depart').open) $('recommencer').click();
  document.querySelector('[name=situation][value=hasard]').click(); document.querySelector('[name=mode][value=exercice]').click(); $('go').click();
  const mesures = {};
  for (const id of Moteur.DEMANDES) {
    document.querySelector(`[data-point=${id}]`).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await pause(300);                                        // l'écran doit d'abord voir le nouveau conduit
    const n = document.querySelectorAll('#section .case').length;
    for (let i = 1; i <= n; i++) { await pause(300); await attendre(() => $('l-etat').textContent === 'Mesure stable', 'stable ' + id); $('noter').click(); if (document.querySelectorAll('#section .case.note').length !== i) erreurs.push(`${id} point ${i} non noté`); }
    mesures[id] = { v: +$('l-moy').textContent.match(/: ([\d,]+)/)[1].replace(',', '.'), cote: document.querySelector(`[data-cote=${id}]`).textContent };
  }
  $('ouvrir-carnet').click();
  for (const id of Moteur.DEMANDES) {
    const [a, b] = mesures[id].cote.match(/\d+/g).map(Number), S = b ? a * b / 1e6 : Math.PI * (a / 1000) ** 2 / 4, ecrire = (k, t) => { const i = document.querySelector(`[data-rep="${id}:${k}"]`); i.value = t; i.dispatchEvent(new Event('input', { bubbles: true })); };
    ecrire('S', S.toFixed(3).replace('.', ',')); ecrire('qv', String(Math.round(mesures[id].v * S * 3600)));
  }
  $('fermer-carnet').click(); $('termine').click(); await pause(200);
  window.robot = { note: document.querySelector('#bilan .note')?.textContent, mesures, erreurs };
})();
