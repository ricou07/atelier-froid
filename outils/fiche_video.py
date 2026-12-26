"""Génère une fiche « vidéo » (reel) : page avec gros bouton Accueil, vidéo, étape précédente / suivante
(sans ces deux boutons si fiche.json contient "boutons": false).

Usage : py -3.14 outils/fiche_video.py ID [VIDEO_SOURCE.mp4]
    lit sources/ID/fiche.json (titres, résumé) et sources/ID/chapitres.json ([{"t": secondes, "titre": ...}])
    écrit ID/index.html ; avec VIDEO_SOURCE, recompresse aussi la vidéo (ID/reel.mp4) et l'affiche (ID/affiche.jpg)
"""
import html
import json
import subprocess
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent

PAGE = """<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>__TITRE_PAGE__ · L’atelier Froid du Lycée Marc Seguin</title><link rel="icon" href="../assets/icone.png">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;background:#070f18;font-family:"Segoe UI",system-ui,sans-serif;color:#f5f7fa;overflow:hidden}
#stage{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100vw,calc(100vh*9/16));aspect-ratio:9/16;
 container-type:size;overflow:hidden;background:#0e1e2e}
#haut{position:absolute;left:4cqw;right:4cqw;top:3.5cqw;height:12cqw;display:flex;align-items:center;justify-content:space-between;gap:3cqw;z-index:6}
#maison{display:flex;align-items:center;gap:2.2cqw;background:#d67a3a;color:#fff;text-decoration:none;font-weight:800;font-size:5.4cqw;
 border-radius:4cqw;padding:2.2cqw 5cqw 2.2cqw 4cqw;box-shadow:0 1cqw 0 #8f4c1f}
#maison:active{transform:translateY(.8cqw);box-shadow:0 .2cqw 0 #8f4c1f}
#maison svg{width:6.6cqw;height:6.6cqw}
#compteur{background:#163048;border-radius:6cqw;padding:1.6cqw 3.6cqw;font-weight:700;font-size:3.8cqw;color:#f0aa6e;white-space:nowrap}
video{position:absolute;left:0;right:0;top:18cqw;height:calc(100cqh - 18cqw - 34cqw);width:100%;object-fit:contain;background:#0b1220}
#titre{position:absolute;left:5cqw;right:5cqw;bottom:22cqw;height:10cqw;display:flex;align-items:center;justify-content:center;text-align:center;
 font-weight:700;font-size:4.2cqw;line-height:1.2;color:#f5f7fa}
#nav{position:absolute;left:5cqw;right:5cqw;bottom:5cqw;display:flex;gap:3cqw;align-items:center}
button{font:inherit;border:0;cursor:pointer;color:#fff}
#next{flex:1;white-space:nowrap;background:#d67a3a;border-radius:3cqw;padding:4.2cqw 2cqw;font-size:5.4cqw;font-weight:800;box-shadow:0 1cqw 0 #8f4c1f}
#next:active,#prev:active{transform:translateY(.8cqw);box-shadow:0 .2cqw 0 #0a1622}
#prev{background:#163048;border-radius:3cqw;width:17cqw;padding:4.2cqw 0;font-size:5.4cqw;font-weight:800;box-shadow:0 1cqw 0 #0a1622}
#prev:disabled{opacity:.35}
#start{position:absolute;inset:0;background:#0e1e2ef2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4cqw;z-index:5;padding:14cqw 8cqw 0;text-align:center}
.logo{width:52cqw;background:#fff;border-radius:3cqw;padding:2cqw 3cqw;margin-bottom:3cqw}
.chip{background:#d67a3a;border-radius:9cqw;padding:1.1cqw 3cqw;font-weight:700;font-size:3.4cqw;letter-spacing:.05em}
h1{font-family:Bahnschrift,"Segoe UI",sans-serif;font-size:8.2cqw;line-height:1.1}
h1 span{color:#f0aa6e}
#start p{color:#aabaca;font-size:4cqw}
#go{background:#d67a3a;border-radius:4cqw;padding:5cqw 10cqw;font-size:6.5cqw;font-weight:700;box-shadow:0 1cqw 0 #8f4c1f;margin-top:3cqw}
#go:active{transform:translateY(.8cqw);box-shadow:0 .2cqw 0 #8f4c1f}
</style><link rel="stylesheet" href="../assets/ordinateur.css"></head><body><div id="stage">
<div id="haut">
  <a id="maison" href="../"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 12 3l9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>Accueil</a>
  <span id="compteur"></span>
</div>
<video id="v" src="reel.mp4" poster="affiche.jpg" controls playsinline preload="metadata"></video>
<div id="titre"></div>
<div id="nav"><button id="prev" aria-label="Étape précédente">◀</button><button id="next">Étape suivante ▶</button></div>
<div id="start">
  <img class="logo" src="../assets/logo.png" alt="Lycée Professionnel Privé Marc Seguin">
  <span class="chip">__CHIP__</span>
  <h1>__TITRE__<br><span>__TITRE2__</span></h1>
  <p>__RESUME__<br>__INFOS__</p>
  <button id="go">▶ Lancer la vidéo</button>
  <p>Monte le son 🔊</p>
</div>
</div>
<script>
const CH = __CHAPITRES__;
const ECRAN = __ECRAN__;
const v = document.getElementById('v'), start = document.getElementById('start');
const next = document.getElementById('next'), prev = document.getElementById('prev');
const nEtapes = CH.filter(c => c.titre.startsWith('Étape')).length;
function cur() { let i = 0; CH.forEach((c, k) => { if (v.currentTime + 0.3 >= c.t) i = k; }); return i; }
function aller(i) { start.style.display = 'none'; v.currentTime = CH[i].t + 0.05; v.play(); maj(); }
function maj() {
  const i = cur(), c = CH[i];
  document.getElementById('titre').textContent = c.titre;
  const m = c.titre.match(/^Étape (\\d+)/);
  document.getElementById('compteur').textContent = m ? `Étape ${m[1]} / ${nEtapes}` : `${i + 1} / ${CH.length}`;
  prev.disabled = i === 0 && v.currentTime < 2;
  next.textContent = i < CH.length - 1 ? (CH[i + 1].titre.startsWith('Étape') ? 'Étape suivante ▶' : 'Suite ▶') : '↺ Revoir depuis le début';
}
next.onclick = () => { const i = cur(); aller(i < CH.length - 1 ? i + 1 : 0); };
prev.onclick = () => { const i = cur(); aller(v.currentTime - CH[i].t > 2 || i === 0 ? i : i - 1); };
document.getElementById('go').onclick = () => { start.style.display = 'none'; v.play(); };
v.addEventListener('play', () => { start.style.display = 'none'; });
v.addEventListener('timeupdate', maj);
v.addEventListener('seeked', maj);
maj();
</script>
<script src="../assets/ordinateur.js"></script>
<script data-goatcounter="https://atelier-froid.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</body></html>
"""


def gris(video, debut, zone, duree=None, ips=5):
    """Luminosité moyenne (0-255) d'une zone (x, y, largeur, hauteur) : une image, ou `ips` images/s pendant `duree`."""
    x, y, w, h = zone
    quoi = ["-t", str(duree), "-i", str(video), "-vf", f"fps={ips},crop={w}:{h}:{x}:{y}"] if duree else \
           ["-i", str(video), "-frames:v", "1", "-vf", f"crop={w}:{h}:{x}:{y}"]
    b = subprocess.run(["ffmpeg", "-v", "error", "-threads", "2", "-ss", str(debut), *quoi, "-pix_fmt", "gray",
                        "-f", "rawvideo", "-"], check=True, capture_output=True).stdout
    n = w * h
    return [sum(b[i:i + n]) / n for i in range(0, len(b), n)]


def ecran(video, ch):
    """Zones du reel pour la version ordinateur (assets/ordinateur.js), en pixels [x, y, largeur, hauteur].

    Deux mises en page existent : grand titre (schéma à partir de y = 556) ou titre serré (y = 340).
    carton = fin de l'écran de titre, repérée au gros logo blanc. Un autre découpage se met dans fiche.json ("ecran").
    """
    milieux = [(a["t"] + b["t"]) / 2 for a, b in zip(ch[1:4], ch[2:5])]
    serre = max(gris(video, t, (490, 157, 100, 6))[0] for t in milieux) > 60        # pastille bleue juste sous le logo
    dialogue = max(gris(video, t, (440, 40, 200, 8))[0] for t in milieux) > 100     # logo en haut ; sinon il est en bas, sans dialogue
    logo = gris(video, 0, (390, 270, 300, 8), ch[1]["t"] + 1)
    carton = next((i / 5 for i, g in enumerate(logo) if i and g < 100), ch[1]["t"])
    haut = 340 if serre else 556
    return {"carton": round(carton, 1),
            "titre": [30, 212, 1020, 126] if serre else [30, 272, 1020, 282],
            "schema": [10, haut, 1060, 1588 - haut],
            "bas": [10, 1612, 1060, 308] if dialogue else None}


def main():
    fid = sys.argv[1]
    src = RACINE / "sources" / fid
    meta = json.loads((src / "fiche.json").read_text(encoding="utf-8"))
    ch = json.loads((src / "chapitres.json").read_text(encoding="utf-8"))
    out = RACINE / fid
    out.mkdir(exist_ok=True)
    page = PAGE
    for k in ("titre_page", "chip", "titre", "titre2", "resume", "infos"):
        page = page.replace(f"__{k.upper()}__", html.escape(meta[k]))
    page = page.replace("__CHAPITRES__", json.dumps(ch, ensure_ascii=False))
    if len(sys.argv) > 2:
        video = sys.argv[2]
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", video, "-c:v", "libx264", "-preset", "slow",
                        "-crf", "27", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "112k", "-movflags", "+faststart",
                        str(out / "reel.mp4")], check=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", "2", "-i", video, "-frames:v", "1",
                        "-vf", "scale=540:-1", "-q:v", "4", str(out / "affiche.jpg")], check=True)
    page = page.replace("__ECRAN__", json.dumps(meta.get("ecran") or ecran(out / "reel.mp4", ch)))
    if meta.get("boutons") is False:          # pas de boutons d'étape : l'élève met pause s'il en a besoin
        page = page.replace("</style>", "#nav{display:none}\n#titre{bottom:5cqw}\n"
                            "html:not(.ordi) video{height:calc(100cqh - 18cqw - 17cqw)}\n</style>")
    (out / "index.html").write_text(page, encoding="utf-8", newline="\n")
    print("OK", out / "index.html", f"{len(ch)} chapitres")


if __name__ == "__main__":
    main()
