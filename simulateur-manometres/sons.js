// Bruitages fabriqués par le navigateur (Web Audio), aucun fichier à charger.
const Sons = (() => {
  let ctx, sortie, muet = false, boucles = {};
  function demarrer() {
    if (ctx) { ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ctx = new C(); sortie = ctx.createGain(); sortie.gain.value = muet ? 0 : .5; sortie.connect(ctx.destination);
    const bruit = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = bruit.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // une boucle = du souffle filtré + un bourdonnement, volume à 0 au départ
    const boucle = (filtre, freq, q, souffle, bourdon, onde) => {
      const g = ctx.createGain(); g.gain.value = 0; g.connect(sortie);
      const s = ctx.createBufferSource(); s.buffer = bruit; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = filtre; f.frequency.value = freq; f.Q.value = q;
      const gs = ctx.createGain(); gs.gain.value = souffle; s.connect(f).connect(gs).connect(g); s.start();
      let o; if (bourdon) { o = ctx.createOscillator(); o.type = onde; o.frequency.value = bourdon; const go = ctx.createGain(); go.gain.value = .16; o.connect(go).connect(g); o.start(); }
      return { g, o };
    };
    boucles = { clim: boucle('lowpass', 380, .5, .5, 50, 'triangle'), pompe: boucle('lowpass', 900, 1, .28, 74, 'sawtooth'), jet: boucle('highpass', 2600, .7, .8) };
  }
  const niveau = (n, v) => { if (ctx) boucles[n].g.gain.setTargetAtTime(v, ctx.currentTime, .12); };
  function bip(freq, duree = .08, v = .25, onde = 'sine', quand = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + quand, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = onde; o.frequency.value = freq; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + duree);
    o.connect(g).connect(sortie); o.start(t); o.stop(t + duree);
  }
  return {
    demarrer,
    /** ambiance selon l'état : climatiseur, pompe, jet */
    ambiance(e) {
      if (!ctx) return;
      niveau('clim', e.clim === 'froid' && !e.fini ? .3 : 0); niveau('pompe', e.pompe && !e.fini ? .3 : 0); niveau('jet', e.jet > 0 ? .7 : 0);
      if (e.clim === 'froid') boucles.clim.o.frequency.setTargetAtTime(48 + Math.max(0, 9.5 - Moteur.abs(e.v.circ)) * 1.4, ctx.currentTime, .3);   // le compresseur force
    },
    clic: () => bip(240, .05, .3, 'square'), butee: () => { bip(150, .07, .4, 'square'); }, cran: () => bip(900, .015, .06, 'square'),
    detecteur: () => [0, .45, .9].forEach(t => bip(1500, .06, .2, 'square', t)),
    faute: () => { bip(220, .2, .3, 'sawtooth'); bip(165, .3, .3, 'sawtooth', .18); },
    bravo: () => [523, 659, 784].forEach((f, i) => bip(f, .3, .2, 'triangle', i * .13)),
    muet(v) { muet = v; if (ctx) sortie.gain.setTargetAtTime(v ? 0 : .5, ctx.currentTime, .03); },
    pause(v) { if (ctx) v ? ctx.suspend() : ctx.resume(); },
  };
})();
