"""Reel interactif piqué-tiré : page HTML 9:16, bouton étape suivante, voix off Henri (edge-tts).
Usage : py -3.14 build_reel.py DOSSIER_SCHEMAS SORTIE.html"""
import asyncio, base64, html, json, sys
from pathlib import Path
import edge_tts

VOICE, RATE = "fr-FR-HenriNeural", "+6%"
import tempfile
HERE = Path(__file__).resolve().parent
D = HERE
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parent.parent / "extrudeur-virax" / "index.html"
TMP = Path(tempfile.mkdtemp())

# kind, chip, titre, lignes, alerte, schéma, voix
SLIDES = [
    dict(kind="hook"),
    dict(kind="list", chip="AVANT DE COMMENCER", red=True, title="Sécurité", items=[
        "Lunettes pendant le perçage, l’extrusion et le recuit",
        "Tube serré à l’étau avec mordaches, jamais tenu à la main",
        "Perceuse à deux mains, cheveux attachés",
        "Rien d’inflammable près du chalumeau",
        "Les bavures coupent : ébavure avant d’y toucher"],
     say="D'abord, la sécurité. Les lunettes, pendant le perçage, l'extrusion et le recuit. Le tube est serré à l'étau, avec des mordaches, jamais tenu à la main. La perceuse se tient à deux mains, cheveux attachés. Rien d'inflammable près du chalumeau. Et attention, les bavures coupent : on ébavure avant d'y toucher."),
    dict(kind="list", chip="MATÉRIEL", title="Ce qu’il te faut", items=[
        "Tube principal (Ø supérieur) + branche (Ø inférieur)",
        "Pointeau et marteau",
        "Perceuse + foret (Ø de la branche − 3 mm)",
        "Outil à extruder au Ø de la branche + cliquet",
        "Pince à pointer, ébavureur",
        "Chalumeau (recuit et brasure)"],
     say="Le matériel. Le tube principal, de diamètre supérieur, et la branche, de diamètre inférieur. Un pointeau et un marteau. Une perceuse, avec un foret de trois millimètres de moins que la branche. L'outil à extruder au diamètre de la branche, et son cliquet. La pince à pointer, l'ébavureur, et le chalumeau."),
    dict(kind="step", n=1, title="Percer le trou", img=1, lines=[
        "Foret = Ø de la branche − 3 mm.",
        "Exemple : 12 − 3 = 9 mm.",
        "Trace l’axe du piquage, coup de pointeau aux cotes du plan.",
        "Perce droit, lentement, sans forcer. Ébavure le trou."],
     say="Étape 1 : percer le trou. Le foret fait trois millimètres de moins que le diamètre de la branche. Par exemple, pour une branche de douze : douze moins trois, foret de neuf millimètres. Trace l'axe du piquage et donne un coup de pointeau aux cotes du plan. Perce bien droit, lentement, sans forcer. Puis ébavure le trou."),
    dict(kind="step", n=2, title="Recuire le cuivre", img=2, lines=[
        "Indispensable : le cuivre dur se fend.",
        "Chauffe autour du trou jusqu’au rouge sombre, flamme en mouvement.",
        "Refroidis, brosse l’oxyde noir."], warn="Tube brûlant : pince ou gants !",
     say="Étape 2 : recuire le cuivre. C'est indispensable, sinon le cuivre dur se fend. Chauffe autour du trou jusqu'au rouge sombre, en gardant la flamme en mouvement. Laisse refroidir, puis brosse l'oxyde noir. Attention, le tube reste brûlant : pince ou gants."),
    dict(kind="step", n=3, title="Placer l’outil", img=3, lines=[
        "Outil à extruder dans le trou, bien centré.",
        "Le tube principal ne bouge plus."],
     say="Étape 3 : place l'outil à extruder dans le trou, bien centré. À partir de maintenant, le tube principal ne bouge plus."),
    dict(kind="step", n=4, title="Tirer le collet", img=4, rot=True, lines=[
        "Cliquet sur l’outil : appuie et dévisse.",
        "Sens inverse des aiguilles d’une montre.",
        "Le métal sort et forme le collet au Ø de la branche.",
        "Collet fendu ? Appelle le prof."],
     say="Étape 4 : tirer le collet. Pose le cliquet sur l'outil, appuie, et dévisse, dans le sens inverse des aiguilles d'une montre. Le métal est tiré vers l'extérieur et forme le collet, au diamètre de la branche. Si le collet est fendu, appelle le professeur."),
    dict(kind="step", n=5, title="Remettre rond (si besoin)", img=5, lines=[
        "Tube principal ovalisé par l’extrusion ?",
        "Remets-le rond avec l’outil Virax 2526.",
        "Sinon, passe à la suite."],
     say="Étape 5 : regarde le tube principal. S'il est ovalisé par l'extrusion, remets-le rond avec l'outil Virax vingt-cinq vingt-six. Sinon, passe à la suite."),
    dict(kind="step", n=6, title="Pointer, emboîter, braser", img=6, lines=[
        "Pince à pointer au bout de la branche : les pointages font butée.",
        "La branche ne descend pas au fond du tube principal.",
        "Nettoie, emboîte, brase."],
     say="Étape 6 : avec la pince, fais les pointages au bout de la branche. Ils font butée sur le collet : la branche ne descend pas au fond du tube principal, et ne gêne pas le passage du fluide. Nettoie, emboîte, et brase."),
    dict(kind="err", chip="ERREURS FRÉQUENTES", title="À éviter", items=[
        ("Foret trop gros / trou décentré", "Collet trop court ou de travers. Vérifie le foret (Ø branche − 3 mm) et le pointeau."),
        ("Trou pas ébavuré", "L’outil travaille mal, le collet peut se fendre."),
        ("Branche non pointée", "Elle s’enfonce dans le tube principal et gêne le passage du fluide.")],
     say="Les erreurs à éviter. Un foret trop gros, ou un trou décentré : le collet sort trop court, ou de travers. Un trou pas ébavuré : l'outil travaille mal, et le collet peut se fendre. Une branche non pointée : elle s'enfonce dans le tube principal, et gêne le passage du fluide."),
    dict(kind="end",
     say="À retenir : le bon foret, le recuit, l'ébavurage, et les pointages. Et ton collet sera propre."),
]
SLIDES[0]["say"] = ("Le piqué-tiré, avec l'extrudeur Virax. On pique une branche de diamètre inférieur "
                    "sur un tube principal de diamètre supérieur, sans raccord en té. Six étapes.")

async def synth():
    out = []
    for i, s in enumerate(SLIDES):
        f = TMP / f"voix{i:02d}.mp3"
        await edge_tts.Communicate(s["say"], VOICE, rate=RATE).save(str(f))
        out.append("data:audio/mpeg;base64," + base64.b64encode(f.read_bytes()).decode())
    return out

LOGO = "data:image/png;base64," + base64.b64encode((HERE.parent.parent / "assets" / "logo.png").read_bytes()).decode()
def logo(cls="logo a"): return f'<img class="{cls}" src="{LOGO}" alt="Lycée Marc Seguin">'
def img64(i): return "data:image/png;base64," + base64.b64encode((D / f"s{i}.png").read_bytes()).decode()
NB = " "
e = lambda s: html.escape(s).replace("Ø ", "Ø" + NB).replace(" :", NB + ":").replace(" ?", NB + "?").replace(" !", NB + "!")

def slide_html(i, s):
    k = s["kind"]
    if k == "hook":
        return f'''<section class="s hook">{logo()}
  <span class="chip a" style="--d:.1s">TUTO CUIVRE</span>
  <h1 class="a" style="--d:.3s">Piquer une branche</h1>
  <h1 class="cu a" style="--d:.6s">sur un tube principal</h1>
  <h2 class="a" style="--d:1s">sans raccord en té.</h2>
  <p class="sub a" style="--d:1.5s">Branche&nbsp;: Ø&nbsp;inférieur<br>Tube principal&nbsp;: Ø&nbsp;supérieur</p>
  <p class="sub a" style="--d:1.8s">Le piqué-tiré avec l’extrudeur Virax 2527</p>
  <p class="big cu a" style="--d:2.1s">6 étapes</p></section>'''
    if k == "list":
        lis = "".join(f'<li class="a" style="--d:{.5+j*.4:.1f}s"><b>{j+1}</b><span>{e(t)}</span></li>' for j, t in enumerate(s["items"]))
        cls = "red" if s.get("red") else ""
        return f'''<section class="s list {cls}"><span class="chip a {cls}">{e(s["chip"])}</span>
  <h1 class="a" style="--d:.1s">{e(s["title"])}</h1><ul>{lis}</ul></section>'''
    if k == "step":
        lis = "".join(f'<li class="a" style="--d:{.9+j*.6:.1f}s">{e(t)}</li>' for j, t in enumerate(s["lines"]))
        warn = f'<div class="warn a" style="--d:{.9+len(s["lines"])*.6:.1f}s">! {e(s["warn"])}</div>' if s.get("warn") else ""
        rot = '<svg class="rot" viewBox="0 0 100 100"><path d="M50 12 A38 38 0 1 0 88 50" fill="none" stroke="#d67a3a" stroke-width="9" stroke-linecap="round"/><path d="M75 54 L101 54 L88 34 Z" fill="#d67a3a"/></svg>' if s.get("rot") else ""
        return f'''<section class="s step"><div class="num">{s["n"]}</div>
  <span class="chip a">ÉTAPE {s["n"]}/6</span>
  <h1 class="a" style="--d:.15s">{e(s["title"])}</h1>
  <div class="card a" style="--d:.3s"><img src="{img64(s["img"])}" alt="Schéma étape {s["n"]}">{rot}</div>
  <ul>{lis}</ul>{warn}</section>'''
    if k == "err":
        it = "".join(f'<div class="box a" style="--d:{.5+j*.8:.1f}s"><h3>× {e(a)}</h3><p>{e(b)}</p></div>' for j, (a, b) in enumerate(s["items"]))
        return f'''<section class="s err"><span class="chip red a">{e(s["chip"])}</span>
  <h1 class="a" style="--d:.1s">{e(s["title"])}</h1>{it}</section>'''
    words = ["Le bon foret", "+ Recuit", "+ Ébavurage", "+ Pointages"]
    w = "".join(f'<p class="big a" style="--d:{.6+j*.35:.2f}s">{e(x)}</p>' for j, x in enumerate(words))
    return f'''<section class="s end">{logo()}<h2 class="a">Le secret d’un</h2><h1 class="cu a" style="--d:.2s">collet propre</h1>{w}<a class="home a" style="--d:2.2s" href="../">← Toutes les fiches</a></section>'''

CSS = r"""
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;background:#070f18;font-family:"Segoe UI",system-ui,sans-serif;color:#f5f7fa;overflow:hidden}
#stage{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100vw,calc(100vh*9/16));aspect-ratio:9/16;
 container-type:size;overflow:hidden;background:#0e1e2e;
 background-image:repeating-linear-gradient(120deg,#16304800 0 9cqw,#163048 9cqw 14cqw);animation:bg 30s linear infinite}
@keyframes bg{to{background-position:100cqw 0}}
.s{position:absolute;inset:0;padding:12cqw 6.5cqw 24cqw;display:none;flex-direction:column}
.s.on{display:flex}
.a{opacity:0;transform:translateY(3cqw)}
.s.on .a{animation:in .5s cubic-bezier(.2,.8,.3,1) forwards;animation-delay:var(--d,0s)}
@keyframes in{to{opacity:1;transform:none}}
.chip{align-self:flex-start;background:#d67a3a;border-radius:9cqw;padding:1.1cqw 3cqw;font-weight:700;font-size:3.4cqw;letter-spacing:.05em}
.chip.red{background:#e4483c}
h1{font-family:Bahnschrift,"Segoe UI",sans-serif;font-size:8.6cqw;line-height:1.1;margin-top:2cqw}
h2{font-size:5.2cqw;margin-top:3cqw}
.cu{color:#f0aa6e}
.sub{color:#aabaca;font-weight:600;font-size:4.2cqw;margin-top:4cqw}
.big{font-family:Bahnschrift,sans-serif;font-size:7cqw;font-weight:700;margin-top:3cqw}
.hook{justify-content:center}
.end{justify-content:center;align-items:center;text-align:center}
.end .sub{margin-top:9cqw}
ul{list-style:none;margin-top:4cqw}
.list li{display:flex;gap:4cqw;align-items:center;background:#163048;border:.4cqw solid #d67a3a;border-radius:2.6cqw;padding:3cqw 4cqw;margin-top:2.6cqw;font-size:4.4cqw}
.list.red li{border-color:#e4483c}
.list li b{font-family:Bahnschrift;font-size:6.5cqw;color:#d67a3a;min-width:4cqw}
.list.red li b{color:#e4483c}
.num{position:absolute;right:9cqw;top:6cqw;font-family:Bahnschrift;font-size:20cqw;color:#d67a3a;opacity:.33}
.step h1{max-width:72cqw}
.card{position:relative;background:#fff;border-radius:3.4cqw;margin:3.5cqw 3cqw 2cqw;height:62cqw;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0}
.card img{max-width:92%;max-height:92%;object-fit:contain}
.s.on .card img{animation:kb 14s ease-out forwards}
@keyframes kb{to{transform:scale(1.07)}}
.rot{position:absolute;right:4cqw;top:4cqw;width:17cqw;animation:spin 2.2s linear infinite}
@keyframes spin{to{transform:rotate(-360deg)}}
.step li{position:relative;padding-left:5cqw;font-size:4.5cqw;line-height:1.3;margin-top:1.8cqw}
.step li::before{content:"";position:absolute;left:0;top:.9cqw;width:1.6cqw;height:3.4cqw;border-radius:.5cqw;background:#d67a3a}
.warn{background:#e4483c;border-radius:2.4cqw;padding:2.4cqw 4cqw;font-weight:700;font-size:4.4cqw;margin-top:3cqw}
.box{background:#163048;border:.4cqw solid #e4483c;border-radius:2.6cqw;padding:4cqw;margin-top:4cqw}
.box h3{color:#e4483c;font-size:5cqw}.box p{font-size:4.4cqw;margin-top:2cqw}
#bar{position:absolute;left:6.5cqw;right:6.5cqw;top:4cqw;height:1.2cqw;border-radius:1cqw;background:#163048}
#bar i{display:block;height:100%;width:0;border-radius:1cqw;background:#d67a3a;transition:width .5s}
#nav{position:absolute;left:6.5cqw;right:6.5cqw;bottom:6cqw;display:flex;gap:3cqw;align-items:center}
button{font:inherit;border:0;cursor:pointer;color:#fff}
#next{flex:1;white-space:nowrap;background:#d67a3a;border-radius:3cqw;padding:4.2cqw 2cqw;font-size:5cqw;font-weight:700;box-shadow:0 1cqw 0 #8f4c1f}
#next:active{transform:translateY(.8cqw);box-shadow:0 .2cqw 0 #8f4c1f}
#prev,#rep{background:#163048;border-radius:3cqw;width:15cqw;padding:4.2cqw 0;font-size:5.4cqw}
#prev:disabled{opacity:.3}
#voix{position:absolute;left:6.5cqw;bottom:24cqw;font-size:3.2cqw;color:#aabaca;display:flex;gap:1.5cqw;align-items:center;opacity:0;transition:opacity .3s}
#voix.on{opacity:1}
#voix i{display:inline-block;width:.8cqw;height:3cqw;background:#f0aa6e;border-radius:.4cqw;animation:eq .6s ease-in-out infinite alternate}
#voix i:nth-child(2){animation-delay:.2s}#voix i:nth-child(3){animation-delay:.4s}
@keyframes eq{from{transform:scaleY(.3)}}
#start{position:absolute;inset:0;background:#0e1e2ee8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5cqw;z-index:5}
#start button{background:#d67a3a;border-radius:4cqw;padding:5cqw 10cqw;font-size:6.5cqw;font-weight:700}
.logo{width:52cqw;background:#fff;border-radius:3cqw;padding:2cqw 3cqw;margin-bottom:6cqw}
.end .logo{margin:0 auto 8cqw}
#start p{color:#aabaca;font-size:4cqw}
.home{color:#f0aa6e;font-size:4.2cqw;font-weight:600;text-decoration:none;border:.3cqw solid #f0aa6e;border-radius:6cqw;padding:2cqw 5cqw;margin-top:8cqw;display:inline-block}
#maison{position:absolute;left:6.5cqw;top:6.4cqw;color:#aabaca;font-size:3.3cqw;text-decoration:none;z-index:2}
"""

JS = r"""
const VOIX = __VOIX__;
const S=[...document.querySelectorAll('.s')], N=S.length;
const next=document.getElementById('next'), prev=document.getElementById('prev'),
      bar=document.querySelector('#bar i'), voix=document.getElementById('voix');
const au=new Audio(); let cur=0;
au.onplay=()=>voix.classList.add('on'); au.onended=au.onpause=()=>voix.classList.remove('on');
function show(i){
  cur=Math.max(0,Math.min(N-1,i));
  S.forEach((s,k)=>s.classList.toggle('on',k===cur));
  bar.style.width=(cur/(N-1)*100)+'%';
  prev.disabled=cur===0;
  next.textContent = cur===N-1 ? 'Recommencer ↺' : (cur>=2 && cur<8 ? 'Étape suivante →' : 'Suivant →');
  au.pause(); au.src=VOIX[cur]; au.currentTime=0; au.play().catch(()=>{});
}
next.onclick=()=>show(cur===N-1?0:cur+1);
prev.onclick=()=>show(cur-1);
document.getElementById('rep').onclick=()=>{au.currentTime=0;au.play()};
document.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key===' ')next.click();if(e.key==='ArrowLeft')prev.click();});
document.querySelector('#start button').onclick=()=>{document.getElementById('start').remove();show(0)};
"""

def main():
    voix = asyncio.run(synth())
    body = "\n".join(slide_html(i, s) for i, s in enumerate(SLIDES))
    page = f"""<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Piqué-tiré, extrudeur Virax · L’atelier Froid du Lycée Marc Seguin</title><link rel="icon" href="../assets/icone.png">
<style>{CSS}</style><link rel="stylesheet" href="../assets/ordinateur-extrudeur.css"></head><body><div id="stage"><div id="bar"><i></i></div><a id="maison" href="../">⌂ Accueil</a>
{body}
<div id="voix"><i></i><i></i><i></i> voix off</div>
<div id="nav"><button id="prev" aria-label="Étape précédente">←</button><button id="next">Suivant →</button><button id="rep" aria-label="Réécouter">🔊</button></div>
<div id="start">{logo("logo")}<h1 style="text-align:center">Piqué-tiré<br><span class="cu">extrudeur Virax</span></h1><button>▶ Commencer</button><p>Monte le son 🔊</p><a class="home" href="../">← Toutes les fiches</a></div>
</div><script>{JS.replace("__VOIX__", json.dumps(voix))}</script><script data-goatcounter="https://atelier-froid.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</body></html>"""
    OUT.write_text(page, encoding="utf-8")
    print("OK", OUT, round(OUT.stat().st_size / 1e6, 1), "Mo")

main()
