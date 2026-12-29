"""Génère les QR codes du site dans qr/ : un pour l'accueil, un pour la rubrique des simulateurs, un par fiche de fiches.js.
Usage : py -3.14 outils/qr.py   (depuis n'importe quel dossier)"""
import json
from pathlib import Path
import qrcode
from PIL import Image, ImageDraw, ImageFont

RACINE = Path(__file__).resolve().parent.parent
src = (RACINE / "fiches.js").read_text(encoding="utf-8")
SITE = json.loads(src[src.index("{"): src.rindex("}") + 1])
F = "C:/Windows/Fonts/"
TITRE, PETIT = ImageFont.truetype(F + "segoeuib.ttf", 46), ImageFont.truetype(F + "segoeui.ttf", 30)


def etiquette(url, titre, sortie):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=20, border=2)
    q.add_data(url)
    code = q.make_image(fill_color="#0e1e2e", back_color="white").convert("RGB")
    W = code.width
    d = ImageDraw.Draw(code)
    lignes, cur = [], ""
    for mot in titre.split():
        essai = (cur + " " + mot).strip()
        if d.textlength(essai, font=TITRE) <= W - 40:
            cur = essai
        else:
            lignes.append(cur); cur = mot
    lignes.append(cur)
    im = Image.new("RGB", (W, W + 20 + 58 * len(lignes) + 60), "white")
    im.paste(code, (0, 0))
    d = ImageDraw.Draw(im)
    y = W + 4
    for l in lignes:
        d.text((W / 2, y), l, font=TITRE, fill="#0e1e2e", anchor="ma"); y += 58
    d.text((W / 2, y + 10), "L’atelier Froid · Lycée Marc Seguin", font=PETIT, fill="#d67a3a", anchor="ma")
    im.save(sortie)


(RACINE / "qr").mkdir(exist_ok=True)
etiquette(SITE["url"], "L’atelier Froid", RACINE / "qr" / "accueil.png")
etiquette(SITE["url"] + "#simulateur", "Tous les simulateurs", RACINE / "qr" / "simulateur.png")
for f in SITE["fiches"]:
    etiquette(SITE["url"] + f["id"] + "/", f["titre"], RACINE / "qr" / f"{f['id']}.png")
print("QR codes :", ", ".join(p.name for p in sorted((RACINE / "qr").glob("*.png"))))
