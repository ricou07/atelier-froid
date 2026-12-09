// Lecteur « pas à pas » pour une fiche vidéo : la vidéo s'arrête à la fin de chaque étape
// et attend « Étape suivante ». La page déclare avant ce script :
//   const ETAPES = [{debut: 0, fin: 5.5, nom: "Intro"}, ...]   (secondes dans reel.mp4)
// et contient #v (video), #start, #go, #next, #prev, #rep, #nom.
(function () {
  const v = document.getElementById('v'), next = document.getElementById('next'),
        prev = document.getElementById('prev'), rep = document.getElementById('rep'),
        nom = document.getElementById('nom'), N = ETAPES.length;
  const MARGE = 0.5;          // on s'arrête un peu avant la fin : le fondu vers la scène suivante n'apparaît pas
  let cur = 0, attente = false;

  function maj() {
    prev.disabled = cur === 0;
    nom.textContent = ETAPES[cur].nom;
    next.textContent = cur === N - 1 ? 'Recommencer ↺' : (ETAPES[cur + 1].etape ? 'Étape suivante →' : 'Suivant →');
    next.classList.toggle('attente', attente);
  }
  function joue(i) {
    cur = Math.max(0, Math.min(N - 1, i));
    attente = false;
    v.currentTime = ETAPES[cur].debut + 0.04;
    v.play().catch(() => {});
    maj();
  }
  function veille() {
    if (!v.paused && v.currentTime >= ETAPES[cur].fin - MARGE) {
      v.pause(); attente = true; maj();
    }
    requestAnimationFrame(veille);
  }
  next.onclick = () => joue(cur === N - 1 ? 0 : cur + 1);
  prev.onclick = () => joue(cur - 1);
  rep.onclick = () => joue(cur);
  v.onclick = () => { if (v.paused && !attente) v.play(); else if (!v.paused) v.pause(); };
  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next.click(); }
    if (e.key === 'ArrowLeft') prev.click();
  });
  document.getElementById('go').onclick = () => {
    document.getElementById('start').remove(); joue(0);
  };
  maj();
  requestAnimationFrame(veille);
})();
