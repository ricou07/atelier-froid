"""Symboles frigorifiques (NF EN 1861) : page du site, affiche A3, fiche élève A4 recto verso et vignette.
Usage : py -3.14 sources/symboles-frigorifiques/build.py   (pip install playwright, puis playwright install chromium)
Pour ajouter ou corriger un symbole : liste SEC (nom, rôle, dessin dans un cadre de 120 x 80)."""
import math,base64,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
RACINE=Path(__file__).resolve().parents[2]; SORTIE=RACINE/'symboles-frigorifiques'
S='fill="none" stroke="#111" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"'
def l(*p,**k): return f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in zip(p[::2],p[1::2]))}" {"".join(f" {a.replace(chr(95),chr(45))}={chr(34)}{b}{chr(34)}" for a,b in k.items())}/>'
def pg(*p,fill='#fff'): return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in zip(p[::2],p[1::2]))}" fill="{fill}"/>'
def c(x,y,r,f='#fff'): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/>'
def rc(x,y,w,h,f='#fff'): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}"/>'
def t(x,y,s,z=13): return f'<text x="{x}" y="{y+z*.35:.1f}" font-size="{z}" font-weight="700" text-anchor="middle" fill="#111" stroke="none">{s}</text>'
def dot(x,y,r=3): return c(x,y,r,'#111')
def ar(x,y,d,s=6):
    q={'r':(-s,-s*.7,-s,s*.7),'l':(s,-s*.7,s,s*.7),'u':(-s*.7,s,s*.7,s),'d':(-s*.7,-s,s*.7,-s)}[d]
    return l(x+q[0],y+q[1],x,y,x+q[2],y+q[3])
def pa(d,f='none'): return f'<path d="{d}" fill="{f}"/>'
# --- machines tournantes (refoulement en haut)
def cotes(x,y,r): return l(x-.88*r,y+.47*r,x-.45*r,y-.89*r)+l(x+.88*r,y+.47*r,x+.45*r,y-.89*r)
def tiges(x,y,r,h=12): return l(x,y+r+h-2,x,y+r)+l(x,y-r,x,y-r-h)+ar(x,y-r-h,'u')
def comp(inn='',x=60,y=41,r=23): return tiges(x,y,r)+c(x,y,r)+cotes(x,y,r)+inn
def helice(x,y,r):
    o=''
    for a in(0,120,240): o+=f'<ellipse cx="{x}" cy="{y-r*.5}" rx="{r*.2}" ry="{r*.5}" fill="#fff" transform="rotate({a} {x} {y})"/>'
    return o
def vent(x,y,r): return c(x,y,r)+cotes(x,y,r)+helice(x,y,r*.62)
def spirale(x,y):
    p=[]
    for i in range(0,61): a=i/60*2.1*2*math.pi; q=1+i/60*10.5; p+=[x+q*math.cos(a),y+q*math.sin(a)]
    return l(*p)
def pompe(inn='',x=60,y=41,r=23): return tiges(x,y,r)+c(x,y,r)+l(x-r,y,x,y-r,x+r,y)+inn
# --- échangeurs
def ail(x0,x1,y,n=4,h=8): return l(x0-14,y,x1+14,y)+ar(x1+14,y,'r')+''.join(l(x,y-h,x,y+h) for x in [x0+(x1-x0)*(i+1)/(n+1) for i in range(n)])
def sep(f=''): return l(20,22,40,22)+l(80,22,100,22)+pg(40,10,80,10,80,46,60,68,40,46)+l(60,16,60,44)+f+l(60,68,60,77)
def cuve(h=False):
    if h: return pa('M30 22 H90 Q104 40 90 58 H30 Q16 40 30 22 Z','#fff')+l(40,22,40,10)+l(80,58,80,72)
    return l(60,15,60,4)+l(60,65,60,77)+pa('M42 20 Q60 9 78 20 V60 Q60 71 42 60 Z','#fff')
# --- vannes
def noeud(x,y,a=23,b=13,f='#fff'): return pg(x,y,x-a,y-b,x-a,y+b,fill=f)+pg(x,y,x+a,y-b,x+a,y+b,fill=f)
def ligne(y,x0=14,x1=106): return l(x0,y,x1,y)
def vanne(y=42,**k): return ligne(y)+noeud(60,y)
def chapeau(x,y): return l(x-8,y-4.5,x-8,y-18,x+8,y-18,x+8,y-4.5)
def regl(x,y,a=23,b=13): return noeud(x,y,a,b)+l(x-.42*a,y+.42*b,x,y+1.35*b,x+.42*a,y+.42*b)
def rond(s,z=15): return l(60,54,60,74)+c(60,34,21)+t(60,34,s,z)
def tev(ext):
    o=l(8,61,112,61)+ar(112,61,'r')+regl(32,61,18,11)+l(32,62,32,48)+c(32,38,11)+t(32,38,'TC',11)+l(32,27,32,16)+c(37,13,6)+l(37,7,90,7,90,57)+c(90,58,3.5)
    if ext: o+=l(38,58,38,50,52,50,52,24,101,24,101,62)
    return o
def pc(av):
    s=1 if av else -1
    return l(10,58,110,58)+ar(110,58,'r')+regl(60,58)+l(60,58,60,39)+c(60,25,14)+t(60,25,'PC',12)+l(60+14*s,25,60+36*s,25,60+36*s,58)+dot(60+36*s,58,2.4)
F=lambda x,y:(x,y)
SEC=[
('Compresseurs, pompes et ventilateur','#1F5FA8','#E3EDF8',[
 ('Compresseur','symbole général',comp()),
 ('Compresseur à pistons','pistons en va-et-vient',comp(l(60,27,60,52)+l(50,52,70,52))),
 ('Compresseur à vis','deux vis qui s’engrènent',comp(l(51,42,60,33,69,42)+l(51,52,60,43,69,52))),
 ('Compresseur rotatif','un piston qui tourne',comp(c(60,42,9))),
 ('Compresseur scroll','deux spirales',comp(spirale(60,42))),
 ('Moto-compresseur','compresseur et moteur ensemble',tiges(36,41,20)+l(36,31,84,31)+l(36,41,84,41)+l(36,51,84,51)+c(36,41,20)+cotes(36,41,20)+c(86,41,20)+t(86,41,'M',19)),
 ('Pompe','symbole général',pompe()),
 ('Pompe centrifuge','une roue pousse le liquide',pompe(l(60,18,60,64))),
 ('Pompe avec moteur','fait circuler l’eau ou le liquide',tiges(36,41,20)+c(36,41,20)+l(16,41,36,21,56,41)+l(56,41,66,41)+c(86,41,20)+t(86,41,'M',19)),
 ('Ventilateur axial','fait circuler l’air',tiges(60,41,23)+vent(60,41,23)),
]),
('Échangeurs (condenseurs, évaporateurs)','#C0392B','#FBE6E3',[
 ('Échangeur','symbole général',l(60,76,60,62)+l(60,20,60,7)+ar(60,7,'u')+c(60,41,21)+l(20,41,45,41,52,32,68,50,75,41,100,41)+ar(100,41,'r')),
 ('Échangeur','général, autre dessin',l(60,76,60,62)+l(60,20,60,7)+ar(60,7,'u')+c(60,41,21)+l(104,31,49,31,73,41,49,51,104,51)+ar(104,31,'r')),
 ('Condenseur ou évaporateur à air','ailettes et ventilateur',rc(34,5,52,68)+vent(60,25,15)+ail(34,86,58)),
 ('Batterie sans ventilateur','l’air circule tout seul',rc(34,5,52,68)+ail(34,86,58)),
 ('Batterie à ailettes','tube avec des ailettes',rc(30,26,60,30)+ail(30,90,41)),
 ('Échangeur à plaques','fluide et eau entre des plaques',l(34,26,34,10)+l(34,56,34,72)+l(86,26,86,10)+ar(86,10,'u')+l(86,56,86,72)+ar(86,72,'d')+rc(26,26,68,30)+l(34,26,86,56)+l(34,56,86,26)+l(48,26,48,56)+l(60,26,60,56)+l(72,26,72,56)),
 ('Échangeur multitubulaire','tubes dans une grande enveloppe',l(40,20,40,10)+l(80,62,80,72)+pa('M26 20 H94 Q104 41 94 62 H26 Q16 41 26 20 Z','#fff')+l(34,20,34,62)+l(86,20,86,62)+''.join(l(34,y,86,y) for y in(28.4,36.8,45.2,53.6))),
 ('Échangeur à double tube','un tube dans un autre tube',l(36,28,36,10)+l(84,54,84,72)+ar(84,72,'d')+rc(28,28,64,26)+l(14,41,106,41)+ar(106,41,'r')),
 ('Échangeur coaxial','deux tubes enroulés',l(28,20,39,20)+l(81,20,92,20)+l(28,62,39,62)+l(81,62,92,62)+c(60,41,29)+c(60,41,21)+c(60,41,13)+l(39,20,81,62)+l(39,62,81,20)),
 ('Tour de refroidissement','refroidit l’eau du condenseur',pg(46,5,74,5,88,54,32,54)+rc(32,54,56,18)+vent(60,17,9)+l(14,36,60,36)+l(53,45,60,36,67,45)+l(60,36,60,46)+l(88,66,108,66)+ar(108,66,'r')),
]),
('Réservoirs et accessoires de la tuyauterie','#0B6E6E','#E0F1F0',[
 ('Bouteille verticale','stocke le liquide HP',cuve()),
 ('Bouteille horizontale','stocke le liquide HP',cuve(True)),
 ('Séparateur de liquide','bouteille anti-coup de liquide',sep()),
 ('Séparateur d’huile','renvoie l’huile au compresseur',sep(l(80,34,64,47)+'<ellipse cx="61" cy="50" rx="6" ry="3.6" fill="#fff"/>')),
 ('Filtre','arrête les impuretés',ligne(41)+rc(32,27,56,28)+l(42,27,42,55,stroke_dasharray='5 4')+l(78,27,78,55,stroke_dasharray='5 4')),
 ('Filtre déshydrateur','arrête aussi l’humidité',ligne(41)+rc(32,27,56,28)+l(42,27,42,55,stroke_dasharray='5 4')+l(78,27,78,55,stroke_dasharray='5 4')+l(42,27,78,55)+l(42,55,78,27)),
 ('Voyant liquide','montre les bulles',ligne(41)+rc(34,26,52,30)+c(60,41,12)),
 ('Voyant avec indicateur d’humidité','change de couleur s’il y a de l’humidité',ligne(41)+rc(34,26,52,30)+c(60,41,12)+dot(60,41,7)),
 'FLUX']),
('Vannes et sécurité','#8A5A00','#FFF4D1',[
 ('Vanne','symbole général',vanne()),
 ('Vanne à boisseau sphérique','s’ouvre en ¼ de tour',vanne()+dot(60,42,4)),
 ('Vanne à capuchon','le capuchon évite les fuites',vanne(46)+chapeau(60,46)),
 ('Vanne de service (Rotalock)','à capuchon, avec prise de pression',vanne(40)+l(60,60,60,76)+pg(60,40,47,61,73,61)+chapeau(60,40)),
 ('Vanne 4 voies','inverse le cycle (pompe à chaleur)',l(60,4,60,16)+pg(51,12,69,12,60,26)+rc(24,26,72,18)+''.join(pg(x,44,x-9,60,x+9,60)+l(x,60,x,74) for x in(34,60,86))),
 ('Électrovanne','commandée par une bobine',vanne(54)+l(60,54,60,38)+rc(53,12,14,26)+l(53,20,67,31)),
 ('Clapet anti-retour','un seul sens de passage',vanne()+dot(60,42,4.5)+dot(37,29,4.5)),
 ('Soupape de sécurité','s’ouvre si la pression est trop haute',vanne(54)+dot(60,54,4)+l(76,45,76,63)+l(60,54,60,38,53,34,67,28,53,22,67,16,60,12)),
 ('Vanne de réglage','règle le débit',ligne(40)+regl(60,40)),
 ('Vanne de réglage motorisée','détendeur électronique',ligne(54)+l(60,54,60,34)+c(60,23,11)+regl(60,54)),
]),
('Détente et régulation de pression','#5B3A8C','#EDE6F6',[
 ('Détendeur thermostatique','égalisation interne',tev(0)),
 ('Détendeur thermostatique','égalisation externe',tev(1)),
 ('Régulateur de pression amont','règle la pression d’évaporation',pc(0)),
 ('Régulateur de pression aval','limite la BP au compresseur',pc(1)),
 'AMONT']),
('Mesure, pressostats et thermostats','#444444','#EEEEEE',[
 ('Manomètre','indique la pression',rond('PI')),('Thermomètre','indique la température',rond('TI')),('Indicateur de niveau','indique le niveau',rond('LI')),
 ('Thermostat','enclenche ou coupe selon la température',rond('TS')),
 ('Pressostat BP','régulation',rond('PSL',13)),('Pressostat BP','sécurité',rond('PZL',13)),('Pressostat HP','régulation',rond('PSH',13)),('Pressostat HP','sécurité',rond('PZH',13)),
 'LETTRES'])]
NOTE={
'FLUX':'<b>Pour dessiner un schéma</b><span>Trace la HP en <i style="color:#C0392B">rouge</i> et la BP en <i style="color:#1F5FA8">bleu</i>.</span><span>Une flèche donne le sens du fluide.</span><span>Tourne le symbole dans le sens du tuyau.</span><span>Compresseur : traits serrés <i>côté refoulement</i>.</span>',
'AMONT':'<b>Amont ou aval ?</b><span>Suis le petit tube du rond PC. Il prend la pression <i>avant</i> la vanne : amont. <i>Après</i> : aval.</span>',
'LETTRES':'<b>Lire les lettres dans les ronds</b><span><i>1re lettre :</i> P pression, T température, L niveau</span><span><i>Ensuite :</i> I indique, S commute, C régule, Z sécurité</span><span><i>À la fin :</i> H trop haut, L trop bas</span><span><i>PZH</i> = sécurité, pression trop haute</span>'}
logo=base64.b64encode(open(RACINE/'assets'/'logo.png','rb').read()).decode()
def page(secs,fmt,fn,st='',sub=''):
    h=f'<header><img src="data:image/png;base64,{logo}"><div><h1>Les symboles frigorifiques</h1><p>Schémas fluidiques, d’après la norme NF EN 1861{sub}</p></div></header>'
    for ti,co,bg,it in secs:
        n=0; cells=''
        for s in it:
            if isinstance(s,str):
                sp=5-n%5; cells+=f'<div class="note" style="grid-column:span {sp};background:{bg};border-color:{co}">{NOTE[s]}</div>'; n+=sp
            else:
                cells+=f'<div class="cell" style="border-color:{co}66"><svg viewBox="0 0 120 80"><g {S}>{s[2]}</g></svg><b>{s[0]}</b>{f"<span>{s[1]}</span>" if fn or s[0] in DUP else ""}</div>'; n+=1
        cells=cells; h+=f'<section><h2 style="background:{co}">{ti}</h2><div class="g" style="--r:{math.ceil(n/5)}">{cells}</div></section>'
    return f'<div class="page {fmt}" style="{st}">{h}<footer>LP Marc Seguin · L’atelier Froid</footer></div>'
import collections
k=collections.Counter(s[0] for _,_,_,i in SEC for s in i if not isinstance(s,str)); DUP={a for a,b in k.items() if b>1}
CSS='''*{box-sizing:border-box;margin:0}body{font-family:"Liberation Sans",Arial;color:#111;-webkit-print-color-adjust:exact}
.page{display:flex;flex-direction:column;overflow:hidden;break-after:page}.page:last-child{break-after:auto}
header{display:flex;align-items:center}header img{height:var(--lo)}header div{margin-left:var(--p)}h1{font-size:var(--h1);color:#1F5FA8;line-height:1.1}header p{font-size:var(--sm);color:#444}
section{margin-top:var(--gs)}h2{color:#fff;font-size:var(--h2);padding:var(--hp) var(--p);border-radius:1mm}
.g{display:grid;grid-template-columns:repeat(5,1fr);grid-auto-rows:var(--ch);gap:var(--ga);margin-top:var(--ga)}
.cell{border:.35mm solid;border-radius:1mm;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:var(--ga)}
.cell svg{height:var(--sv);width:100%;flex:none}.cell b{font-size:var(--nm);line-height:1.1;margin-top:.5mm}.cell span{font-size:var(--sm2);line-height:1.1;color:#333;margin-top:.4mm}
.note{border:.35mm solid;border-radius:1mm;padding:var(--ga) var(--p);display:flex;flex-direction:column;justify-content:center;font-size:var(--nt);line-height:1.22}.note b{margin-bottom:.6mm}.note i{font-style:normal;font-weight:700}
footer{margin-top:auto;font-size:var(--sm2);color:#555}
.A3{width:297mm;height:420mm;padding:9mm 11mm 7mm;--lo:16mm;--h1:10.5mm;--h2:5mm;--hp:.9mm;--p:3mm;--gs:2.6mm;--ga:1.2mm;--ch:28mm;--sv:17.3mm;--nm:3.7mm;--sm:4.6mm;--sm2:3.2mm;--nt:3.6mm}
.A4{width:210mm;height:297mm;padding:8mm 10mm 6mm;--lo:13mm;--h1:8mm;--h2:4.2mm;--hp:.8mm;--p:2.4mm;--gs:2.6mm;--ga:1mm;--ch:38.4mm;--sv:21mm;--nm:3.25mm;--sm:3.6mm;--sm2:2.9mm;--nt:3.3mm}'''
def pdf(name,pages,fmt):
    html=f'<!doctype html><meta charset=utf-8><style>@page{{size:{fmt};margin:0}}{CSS}</style>'+''.join(pages)
    with sync_playwright() as p:
        b=p.chromium.launch(); g=b.new_page(); g.set_content(html); 
        print(name,g.evaluate('''[...document.querySelectorAll('.page')].map(p=>[p.scrollHeight-p.clientHeight,p.querySelector('footer').getBoundingClientRect().top-[...p.querySelectorAll('section')].pop().getBoundingClientRect().bottom])'''),
          g.evaluate('''[...document.querySelectorAll('.cell,.note')].filter(e=>e.scrollHeight>e.clientHeight+1).map(e=>e.innerText)'''))
        g.pdf(path=name,prefer_css_page_size=True,print_background=True); b.close()

WEB="""<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Les symboles frigorifiques · L’atelier Froid du Lycée Marc Seguin</title>
<meta name="description" content="Les symboles des schémas frigorifiques, avec leur nom et leur rôle. Affiche et fiche à imprimer.">
<link rel="icon" href="../assets/icone.png">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#f5f7fa;background:#0e1e2e;line-height:1.35}
.wrap{max-width:1200px;margin:0 auto;padding:18px 16px 40px}
a.retour{color:#f0aa6e;font-weight:600;text-decoration:none;display:inline-block;padding:6px 0}
h1{font-family:Bahnschrift,"Segoe UI",sans-serif;font-size:clamp(28px,6vw,46px);line-height:1.1;margin-top:10px}
.intro{color:#aabaca;font-size:17px;margin-top:8px}
.pdf{display:flex;flex-wrap:wrap;gap:12px;margin-top:18px}
.pdf a{background:#d67a3a;color:#fff;font-weight:700;text-decoration:none;border-radius:12px;padding:12px 18px}
.pdf a:focus-visible,a.retour:focus-visible{outline:3px solid #f0aa6e;outline-offset:3px}
section{margin-top:26px}
h2{color:#fff;font-size:20px;padding:8px 14px;border-radius:10px}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:10px}
.cell{background:#fff;color:#111;border-radius:12px;padding:12px 8px 14px;text-align:center}
.cell svg{display:block;width:100%;height:96px;margin-bottom:8px}
.cell b{display:block;font-size:16px;line-height:1.2}.cell span{display:block;color:#444;font-size:14px;line-height:1.25;margin-top:3px}
.note{color:#111;border-radius:12px;padding:14px 16px;grid-column:1/-1;font-size:16px}.note b,.note span{display:block}.note b{margin-bottom:4px}.note i{font-style:normal;font-weight:700}
footer{margin-top:34px;color:#aabaca;font-size:14px}
@media (min-width:1100px){.g{grid-template-columns:repeat(5,1fr)}.cell svg{height:120px}}
</style></head><body><div class="wrap">
<a class="retour" href="../#frigo">← Les systèmes frigorifiques</a>
<h1>Les symboles frigorifiques</h1>
<p class="intro">Pour dessiner et lire un schéma fluidique, d’après la norme NF EN 1861.</p>
<div class="pdf"><a href="fiche-A4.pdf">Fiche à imprimer (A4)</a><a href="affiche-A3.pdf">Affiche (A3)</a></div>
@@
<footer>L’atelier Froid · Lycée Marc Seguin</footer></div>
<script data-goatcounter="https://atelier-froid.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</body></html>
"""
def web():
    h=''
    for ti,co,bg,it in SEC:
        h+=f'<section><h2 style="background:{co}">{ti}</h2><div class="g">'
        for s in it:
            h+=f'<div class="note" style="background:{bg}">{NOTE[s]}</div>' if isinstance(s,str) else f'<div class="cell"><svg viewBox="0 0 120 80" aria-hidden="true"><g {S}>{s[2]}</g></svg><b>{s[0]}</b><span>{s[1]}</span></div>'
        h+='</div></section>\n'
    (SORTIE/'index.html').write_text(WEB.replace('@@',h),encoding='utf-8')
def vignette():
    noms=['Compresseur','Condenseur ou évaporateur à air','Filtre déshydrateur','Vanne 4 voies','Électrovanne','Détendeur thermostatique']
    d={}
    for _,_,_,it in SEC:
        for s in it:
            if not isinstance(s,str): d.setdefault(s[0],s[2])
    c=''.join(f'<svg viewBox="0 0 120 80"><g {S}>{d[n]}</g></svg>' for n in noms)
    html=f'<!doctype html><meta charset=utf-8><style>*{{margin:0;box-sizing:border-box}}body{{width:420px;height:420px;background:#fff;padding:12px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);gap:8px}}svg{{width:100%;height:100%;border:2px solid #d5dde5;border-radius:12px;padding:8px}}</style>{c}'
    with sync_playwright() as p:
        b=p.chromium.launch(); g=b.new_page(viewport={'width':420,'height':420}); g.set_content(html); g.screenshot(path=RACINE/'assets'/'vignettes'/'symboles-frigorifiques.png'); b.close()
if __name__=='__main__':
    SORTIE.mkdir(exist_ok=True)
    pdf(SORTIE/'affiche-A3.pdf',[page(SEC,'A3',False)],'A3')
    pdf(SORTIE/'fiche-A4.pdf',[page(SEC[:3],'A4',True,sub=' · 1/2'),page(SEC[3:],'A4',True,st='--ch:45.5mm;--sv:26mm;--nm:3.4mm;--sm2:3mm;--nt:3.9mm',sub=' · 2/2')],'A4')
    web(); vignette()
