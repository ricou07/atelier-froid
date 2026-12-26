// Version ordinateur des fiches vidéo. Le reel est vertical (1080 x 1920) : titre en haut, schéma au milieu, dialogue en bas.
// Sur écran large, le schéma passe en grand à gauche (la vidéo elle-même, recadrée) ; le titre et le dialogue sont
// recopiés à droite, image par image. Sur téléphone, rien ne change.
// La page fournit CH (chapitres), aller(i), cur() et ECRAN = {carton, titre, schema, bas} ; zones = [x, y, largeur, hauteur].
(function () {
  const large = matchMedia('(min-width:1000px) and (min-aspect-ratio:5/4)');
  const CARTON = [10, 150, 1060, 1440];      // écran de titre et « À retenir » : une seule grande zone
  const $ = id => document.getElementById(id), html = document.documentElement, stage = $('stage');
  const el = (tag, id, contenu = '') => { const e = document.createElement(tag); if (id) e.id = id; e.innerHTML = contenu; return e; };
  const ico = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const LIRE = ico('<path d="M7 4v16l13-8z" fill="currentColor"/>'), PAUSE = ico('<path d="M8 5v14M16 5v14" stroke-width="4"/>');
  const HP = '<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>';
  const SON = ico(HP + '<path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>'), MUET = ico(HP + '<path d="m17 9.5 5 5m0-5-5 5"/>');
  const PLEIN = ico('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>');
  const ordi = () => html.classList.contains('ordi');

  // --- éléments ajoutés à la page (cachés sur téléphone par ordinateur.css)
  const cadre = el('div', 'cadre'); v.before(cadre); cadre.append(v);
  const sujet = el('div', 'sujet', '<canvas></canvas><h2></h2>');
  const etapes = el('ol', 'etapes'), bas = el('canvas', 'bas');
  const barre = el('div', 'barre', `<button id="lire"></button><input id="pos" type="range" min="0" step="0.1" value="0" aria-label="Position dans la vidéo">
    <span id="temps"></span><button id="son"></button><button id="plein" aria-label="Plein écran" title="Plein écran (F)">${PLEIN}</button>`);
  cadre.after(sujet, etapes, bas, barre);
  const titre = sujet.firstChild, h2 = sujet.lastChild, lire = $('lire'), pos = $('pos'), son = $('son'), plein = $('plein');
  CH.forEach((c, i) => {
    const m = c.titre.match(/^Étape (\d+) \/ \d+ · (.*)$/), li = el('li'), b = el('button');
    b.append(Object.assign(el('b'), {textContent: m ? m[1] : '•'}), m ? m[2] : c.titre);
    b.title = c.titre; b.onclick = () => aller(i);
    li.append(b); etapes.append(li);
  });
  etapes.style.setProperty('--lignes', CH.length > 5 ? Math.ceil(CH.length / 2) : CH.length);

  const prepare = (canvas, z, nom) => { canvas.width = z[2]; canvas.height = z[3]; stage.style.setProperty(nom, z[2] / z[3]); };
  stage.style.setProperty('--r', ECRAN.schema[2] / ECRAN.schema[3]);
  if (ECRAN.titre) prepare(titre, ECRAN.titre, '--rt'); else sujet.hidden = true;      // titre déjà dans l'image
  if (ECRAN.bas) prepare(bas, ECRAN.bas, '--rb'); else bas.hidden = true;
  stage.style.setProperty('--hb', ECRAN.bas && ECRAN.bas[3] > 500 ? 40 : CH.length > 12 ? 23 : 27);

  // --- recadrage
  const enCarton = () => ECRAN.carton != null &&
    (v.currentTime < ECRAN.carton || (/^À retenir/.test(CH[CH.length - 1].titre) && cur() === CH.length - 1));
  function place() {
    if (!ordi()) { v.style.cssText = ''; return; }
    const carton = enCarton(), [x, y, w, h] = carton ? CARTON : ECRAN.schema;
    const W = cadre.clientWidth, H = cadre.clientHeight, s = Math.min(W / w, H / h);
    v.style.cssText = `width:${1080 * s}px;height:${1920 * s}px;left:${(W - w * s) / 2 - x * s}px;top:${(H - h * s) / 2 - y * s}px;` +
      `clip-path:inset(${y * s}px ${(1080 - x - w) * s}px ${(1920 - y - h) * s}px ${x * s}px)`;
    sujet.classList.toggle('carton', carton);
    h2.textContent = carton && v.currentTime < ECRAN.carton ? document.title.split(' · ')[0]
      : CH[cur()].titre.replace(/^Étape.*?· /, '');
  }
  const copie = (canvas, z) => z && canvas.getContext('2d').drawImage(v, ...z, 0, 0, z[2], z[3]);
  function dessine() {
    if (!ordi() || v.readyState < 2) return;
    place(); copie(titre, ECRAN.titre); copie(bas, ECRAN.bas);
  }
  if (v.requestVideoFrameCallback) (function suite() { v.requestVideoFrameCallback(() => { dessine(); suite(); }); })();
  else (function suite() { dessine(); requestAnimationFrame(suite); })();

  // --- barre de lecture et liste des étapes
  const mn = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let ici = -1;
  function etat() {
    const d = v.duration || 0;
    pos.max = d; pos.value = v.currentTime;
    $('temps').textContent = `${mn(v.currentTime)} / ${mn(d)}`;
    lire.innerHTML = v.paused ? LIRE : PAUSE; lire.ariaLabel = lire.title = v.paused ? 'Lecture' : 'Pause';
    son.innerHTML = v.muted ? MUET : SON; son.ariaLabel = son.title = v.muted ? 'Remettre le son' : 'Couper le son';
    if (cur() !== ici && ordi()) {
      ici = cur();
      [...etapes.children].forEach((li, k) => li.firstChild.classList.toggle('ici', k === ici));
      etapes.children[ici].scrollIntoView({block: 'nearest'});
    }
  }
  const bascule = () => { v.paused ? v.play() : v.pause(); };
  const pleinEcran = () => { document.fullscreenElement ? document.exitFullscreen() : html.requestFullscreen(); };
  for (const e of ['loadedmetadata', 'loadeddata', 'timeupdate', 'seeked', 'play', 'pause', 'volumechange'])
    v.addEventListener(e, () => { etat(); dessine(); });
  lire.onclick = bascule;
  cadre.onclick = () => { if (ordi()) bascule(); };
  pos.oninput = () => { v.currentTime = pos.value; };
  pos.onchange = () => pos.blur();
  son.onclick = () => { v.muted = !v.muted; };
  plein.onclick = pleinEcran; plein.hidden = !document.fullscreenEnabled;
  stage.addEventListener('click', e => { if (e.detail) e.target.closest('button')?.blur(); });   // Espace reste « pause » après un clic
  document.addEventListener('keydown', e => {
    if (!ordi() || e.ctrlKey || e.altKey || e.metaKey || e.target === pos) return;
    const accueil = start.style.display !== 'none';
    if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); accueil ? $('go').click() : bascule(); }
    else if (e.key.toLowerCase() === 'f') pleinEcran();
    else if (!accueil && e.key === 'ArrowRight') next.click();
    else if (!accueil && e.key === 'ArrowLeft') prev.click();
  });

  function ecran() {
    html.classList.toggle('ordi', large.matches);
    v.controls = !large.matches;
    ici = -1; place(); etat(); dessine();
  }
  large.addEventListener('change', ecran);
  new ResizeObserver(place).observe(cadre);
  ecran();
})();
