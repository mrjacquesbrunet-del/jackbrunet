#!/usr/bin/env python3
"""Genere le billet universel de l'evenement (A5 portrait).

    python3.13 generer-billet.py

Produit le PDF et ses deux apercus PNG dans ce dossier.

UN BILLET UNIVERSEL. Le meme pour tout le monde : il vaut invitation, pas
titre nominatif. C'est ce qui permet de le joindre tel quel au courriel de
confirmation, de l'imprimer par paquets pour les eglises, et de le faire
suivre. L'entree est libre ; c'est la reservation en ligne qui compte les
places, pas ce papier.

LE STYLE SUIT LA FICHE DE LA VILLE. L'affiche occupe tout le haut du
billet, exactement comme en tete de la page de l'evenement : celui qui
recoit le billet reconnait du premier coup d'oeil ce qu'il a deja vu sur
le site et sur les reseaux.
"""

import base64
import io
import pathlib
import subprocess
import sys
import tempfile

import qrcode
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent
# Les polices et le logo vivent DANS LE DEPOT : un dossier de travail
# temporaire se fait nettoyer, et le script ne sait alors plus produire
# un billet.
CHARTE = RACINE.parent / "charte"
IMAGES = RACINE.parent / "images"
# Le navigateur est CHERCHE, pas suppose. Un chemin qui contient un
# numero de version est une date de peremption ecrite en dur : le
# 1er decembre, le conteneur reconstruit est passe en Chromium 1243,
# dans un dossier qui ne s'appelle meme plus pareil, et les quatre
# generateurs sont morts le meme jour. Voir charte/navigateur.py.
sys.path.insert(0, str(CHARTE))
from navigateur import trouver_chrome  # noqa: E402

CHROME = trouver_chrome()

# ---------------------------------------------------------------------
# LA VILLE
#
# Seul bloc a changer d'une edition a l'autre.
# ---------------------------------------------------------------------
# Une entree par edition. Le billet ne change pas d'une ville a
# l'autre : ce sont les memes cases, la meme structure. Seules changent
# les informations et LA CHARTE — un billet qui n'est pas aux couleurs
# de l'affiche n'a pas l'air d'appartenir au meme evenement.
VILLES = {
    "tarbes": {
        "nom":         "Tarbes",
        "sortie":      "billet-un-seul-nom-tarbes",
        "affiche":     "affichetarbeslarge.webp",
        "date":        "Samedi 12 d\u00e9cembre 2026",
        "ouverture":   "15h00",
        "conference":  "16h00",
        "lieu":        "Ch\u00e2teau d'Orleix",
        "adresse":     "13 bis rue des Platanes, 65800 Orleix",
        "predication": "Jack Brunet &middot; Chriss Campion",
        "louange":     "Briman Heugebaert &middot; Juan Antonio",
        "phrase":      '''  <div class="phrase">
    <div class="q">Viens tel que tu es,<br>repars transform&eacute; par<br><b>un seul nom&nbsp;: J&eacute;sus-Christ.</b></div>
    <div class="n">Une apr&egrave;s-midi d'&eacute;vang&eacute;lisation et de gu&eacute;rison, ouverte &agrave; tous.</div>
  </div>''',
        "lien_qr":     "https://unseulnom.org/evenement/tarbes/",
        "encre":       "#0C0B0A",
        "bleu":        "#1B2FC4",
        "rouge":       "#E4262B",
        "bandeau":     "linear-gradient(90deg, #1B2FC4 0 33.34%, #fff 33.34% 66.66%, #E4262B 66.66%)",
    },
    "limours": {
        "nom":         "Limours",
        "sortie":      "billet-un-seul-nom-limours",
        "affiche":     "affichelimourslarge.webp",
        "date":        "Samedi 2 janvier 2027",
        "ouverture":   "15h00",
        "conference":  "16h00",
        "lieu":        "16 bis rue du 8 Mai 1945",
        "adresse":     "91470 Limours &middot; Essonne",
        "predication": "Chriss Campion &middot; No&eacute; Mallet",
        "louange":     "Lino&iuml; Chabot &middot; Chorale de Limours",
        "phrase":      "",
        "lien_qr":     "https://unseulnom.org/evenement/limours/",
        "encre":       "#190419",
        "bleu":        "#1546C8",
        "rouge":       "#E4235A",
        "bandeau":     "linear-gradient(90deg, #134BA8 0%, #4A82F5 24%, #9B2480 62%, #E4235A 100%)",
    },
}



def qr_base64(lien):
    code = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M,
                         box_size=10, border=0)
    code.add_data(lien)
    code.make(fit=True)
    fichier = pathlib.Path(tempfile.mkdtemp(prefix="usn-qr-")) / "qr.png"
    code.make_image(fill_color="#0C0B0A", back_color="white").save(fichier)
    return base64.b64encode(fichier.read_bytes()).decode()


# Le billet part en piece jointe a CHAQUE inscription. Son poids compte
# donc autant que son allure : une piece jointe lourde met plus de temps
# a partir, se fait recaler par certaines boites, et pese sur une
# delivrabilite deja fragile.
#
# L'affiche faisait 2,6 Mo des 2,8 Mo du fichier. Le navigateur
# l'embarquait telle quelle, sans perte, dans sa definition d'origine :
# 1600 pixels pour une bande de 148 millimetres, dont il ne gardait
# qu'un tiers en hauteur.
#
# Elle est donc decoupee et reduite ICI, a ce que le billet affiche
# vraiment, puis enregistree en JPEG. Le navigateur reprend alors le
# JPEG tel quel.
DPI_AFFICHE = 200     # suffisant a l'ecran, honnete sur une imprimante
QUALITE_JPEG = 86


def affiche_uri(nom, largeur_mm, hauteur_mm, cadrage=0.42):
    """L'affiche, recadree et reduite a ce que le billet en montre."""
    image = Image.open(IMAGES / nom).convert("RGB")
    large = round(largeur_mm / 25.4 * DPI_AFFICHE)
    haut = round(hauteur_mm / 25.4 * DPI_AFFICHE)

    # Le meme recadrage que « object-fit: cover » : on garde toute la
    # largeur et on coupe en hauteur, autour du point de cadrage.
    hauteur_source = round(image.width * hauteur_mm / largeur_mm)
    if hauteur_source < image.height:
        depart = round((image.height - hauteur_source) * cadrage)
        image = image.crop((0, depart, image.width, depart + hauteur_source))

    image = image.resize((large, haut), Image.LANCZOS)
    tampon = io.BytesIO()
    image.save(tampon, format="JPEG", quality=QUALITE_JPEG, optimize=True, progressive=True)
    return "data:image/jpeg;base64,%s" % base64.b64encode(tampon.getvalue()).decode()


HTML = """<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>Billet</title><style>
__FONTS__
@page { size: A5 portrait; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
:root {
  --bleu: __BLEU__; --rouge: __ROUGE__; --encre: __ENCRE__;
  --papier: #F4F5F9; --trait: #E2E4EE; --gris: #55565E;
  --titre: 'Archivo', sans-serif; --texte: 'Inter', sans-serif;
}
body {
  width: 148mm; height: 210mm; font-family: var(--texte); color: var(--encre);
  background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact;
  display: flex; flex-direction: column;
}
.drapeau { height: 4.5mm; flex: none; background: __BANDEAU__; }

/* ---- L'AFFICHE, EN TETE, COMME SUR LA PAGE DE L'EVENEMENT ----
   Elle garde toute sa largeur et n'est recadree que du haut et du bas :
   l'affiche porte des visages et des noms qui touchent les bords
   lateraux, les rogner en couperait des morceaux.

   Rien n'est ecrit par-dessus. Une premiere version y posait « UN SEUL
   NOM / TARBES » en grand : l'affiche le dit deja, en plus beau, et les
   deux se repetaient. */
.affiche { flex: none; background: var(--encre); height: 57mm; }
.affiche img { display: block; width: 100%; height: 100%; }
/* ---- la date ---- */
.date {
  flex: none; background: var(--papier); border-bottom: 1px solid var(--trait);
  padding: 4.5mm 9mm; text-align: center;
}
.date .d {
  font-family: var(--titre); font-stretch: 125%; font-weight: 800;
  font-size: 15pt; text-transform: uppercase;
}
.date .p { font-size: 8.6pt; color: var(--gris); margin-top: .8mm; }

/* ---- le corps ---- */
/* LE CONTENU FLOTTE AU MILIEU DE CE QUI RESTE.

   C'est la phrase de cloture qui tenait la colonne : elle portait
   « margin-top: auto » et poussait tout le bloc vers le haut. Sans
   elle, a Limours, les renseignements restaient colles sous la date
   et laissaient quarante millimetres de vide au-dessus du talon — un
   trou qui a l'air d'un oubli, pas d'une respiration.

   Centrer la colonne repartit l'air des deux cotes. Le billet qui
   garde sa phrase ne bouge pas d'un millimetre : il n'a pas d'espace
   libre a repartir. */
.corps { flex: 1; padding: 5.5mm 9mm 0; display: flex; flex-direction: column; justify-content: center; }
.rangee { display: flex; gap: 3mm; flex: none; }
.case { flex: 1; border: 1px solid var(--trait); border-radius: 2.5mm; padding: 3mm 2mm; text-align: center; }
.case .k { font-size: 6pt; letter-spacing: .18em; text-transform: uppercase; color: var(--bleu); font-weight: 800; }
.case .v { font-family: var(--titre); font-stretch: 110%; font-weight: 800; font-size: 12pt; margin-top: 1.2mm; }

.lieu { margin-top: 4.5mm; border-left: 2.5px solid var(--rouge); padding-left: 3.5mm; flex: none; }
.lieu .k { font-size: 6pt; letter-spacing: .18em; text-transform: uppercase; color: var(--bleu); font-weight: 800; }
.lieu .v { font-weight: 700; font-size: 11pt; margin-top: .8mm; }
.lieu .a { font-size: 9pt; color: var(--gris); }

.ligne { display: flex; align-items: baseline; gap: 3mm; margin-top: 3mm; flex: none; }
.ligne .k {
  font-size: 6pt; letter-spacing: .16em; text-transform: uppercase;
  color: var(--bleu); font-weight: 800; width: 22mm; flex: none;
}
.ligne .v { font-size: 9.6pt; }

.libre { margin-top: 4.5mm; flex: none; }
.libre span {
  display: inline-block; background: var(--rouge); color: #fff; font-weight: 800;
  font-size: 7.4pt; letter-spacing: .14em; text-transform: uppercase;
  padding: 1.4mm 3.2mm; border-radius: 99px;
}

.phrase { margin-top: auto; padding: 5mm 2mm 5mm; text-align: center; flex: none; }
.phrase .q {
  font-family: var(--titre); font-stretch: 115%; font-weight: 800;
  font-size: 12pt; line-height: 1.18; text-transform: uppercase;
}
.phrase .q b { color: var(--bleu); font-weight: 800; }
.phrase .n { font-size: 8.2pt; color: var(--gris); margin-top: 2mm; }

/* ---- le talon ---- */
.talon {
  flex: none; border-top: 1.2px dashed #B9BDCE;
  padding: 4.5mm 9mm 5mm; display: flex; align-items: center; gap: 4.5mm;
}
.talon img { width: 20mm; height: 20mm; flex: none; }
.talon .t {
  font-family: var(--titre); font-stretch: 115%; font-weight: 800;
  font-size: 11pt; text-transform: uppercase;
}
.talon .s { font-size: 8.2pt; color: var(--gris); margin-top: 1mm; line-height: 1.45; }
.talon .s b { color: var(--encre); font-weight: 700; }
</style></head><body>

<div class="drapeau"></div>

<div class="affiche">
  <img src="__AFFICHE__" alt="Un Seul Nom __VILLE__">
</div>

<div class="date">
  <div class="d">__DATE__</div>
  <div class="p">Une apr&egrave;s-midi ouverte &agrave; tous</div>
</div>

<div class="corps">
  <div class="rangee">
    <div class="case"><div class="k">Ouverture</div><div class="v">__OUVERTURE__</div></div>
    <div class="case"><div class="k">Conf&eacute;rence</div><div class="v">__CONFERENCE__</div></div>
    <div class="case"><div class="k">Entr&eacute;e</div><div class="v">Libre</div></div>
  </div>

  <div class="lieu">
    <div class="k">Lieu</div>
    <div class="v">__LIEU__</div>
    <div class="a">__ADRESSE__</div>
  </div>

  <div class="ligne"><div class="k">Pr&eacute;dication</div><div class="v">__PREDICATION__</div></div>
  <div class="ligne"><div class="k">Louange</div><div class="v">__LOUANGE__</div></div>

  <div class="libre"><span>Entr&eacute;e libre &middot; Invite autour de toi</span></div>

__PHRASE__
</div>

<div class="talon">
  <img src="data:image/png;base64,__QR__" alt="unseulnom.org">
  <div>
    <div class="t">Ton invitation</div>
    <div class="s">Pr&eacute;sente ce billet &agrave; l'entr&eacute;e, sur ton t&eacute;l&eacute;phone ou imprim&eacute;.<br>
      Scanne le code pour <b>r&eacute;server ta place</b> sur <b>unseulnom.org</b></div>
  </div>
</div>

<div class="drapeau"></div>
</body></html>"""


def main():
    voulues = [a.lower() for a in sys.argv[1:]] or list(VILLES)
    inconnues = [v for v in voulues if v not in VILLES]
    if inconnues:
        raise SystemExit("ville inconnue : %s (au choix : %s)"
                         % (", ".join(inconnues), ", ".join(VILLES)))
    for cle in voulues:
        produire(VILLES[cle])


def produire(VILLE):
    html = HTML
    remplacements = {
        "__FONTS__":       (CHARTE / "polices.css").read_text(encoding="utf-8"),
        "__AFFICHE__":     affiche_uri(VILLE["affiche"], 148, 57),
        "__QR__":          qr_base64(VILLE["lien_qr"]),
        "__VILLE__":       VILLE["nom"],
        "__DATE__":        VILLE["date"],
        "__OUVERTURE__":   VILLE["ouverture"],
        "__CONFERENCE__":  VILLE["conference"],
        "__LIEU__":        VILLE["lieu"],
        "__ADRESSE__":     VILLE["adresse"],
        "__PREDICATION__": VILLE["predication"],
        "__LOUANGE__":     VILLE["louange"],
        "__ENCRE__":       VILLE["encre"],
        "__BLEU__":        VILLE["bleu"],
        "__ROUGE__":       VILLE["rouge"],
        "__BANDEAU__":     VILLE["bandeau"],
        "__PHRASE__":      VILLE["phrase"],
    }
    for cle, valeur in remplacements.items():
        html = html.replace(cle, valeur)

    reste = [c for c in remplacements if c in html]
    if reste:
        raise SystemExit("Reperes non remplaces : %s" % ", ".join(reste))

    travail = pathlib.Path(tempfile.mkdtemp(prefix="usn-billet-"))
    source = travail / "billet.html"
    source.write_text(html, encoding="utf-8")

    pdf = RACINE / (VILLE["sortie"] + ".pdf")
    subprocess.run([CHROME, "--headless", "--no-sandbox", "--disable-gpu",
                    "--no-pdf-header-footer", "--print-to-pdf=%s" % pdf,
                    source.as_uri()], check=True, capture_output=True)

    # Un billet tient sur une page. S'il deborde, mieux vaut s'en
    # apercevoir ici que devant l'imprimante.
    info = subprocess.run(["pdfinfo", str(pdf)], check=True,
                          capture_output=True, text=True).stdout
    pages = int(next(l for l in info.splitlines()
                     if l.startswith("Pages:")).split()[1])
    if pages != 1:
        raise SystemExit("Le billet fait %d pages. Reduisez le contenu." % pages)

    # Les deux apercus sont tires du PDF lui-meme : ils montrent
    # exactement ce qui sortira de l'imprimante.
    sorties = []
    for suffixe, resolution in (("", 300), ("-web", 150)):
        png = RACINE / (VILLE["sortie"] + suffixe + ".png")
        subprocess.run(["pdftoppm", "-png", "-r", str(resolution), "-singlefile",
                        str(pdf), str(png.with_suffix(""))],
                       check=True, capture_output=True)
        sorties.append(png)

    for f in [pdf] + sorties:
        print("%8d octets  %s" % (f.stat().st_size, f.name))


if __name__ == "__main__":
    main()
