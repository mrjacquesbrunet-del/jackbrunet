#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Pose l'habillage Un Seul Nom sur une video verticale (Reel, Short, TikTok).

    python3 generer-habillage.py limours la-video.mov

La video n'est ni recadree, ni redimensionnee, ni raccourcie : on lui
superpose une image transparente, et c'est tout. Le son est recopie tel
quel, sans reencodage.

CE QUI GUIDE LA MISE EN PAGE : LES ZONES QUE L'APPLICATION RECOUVRE.

Instagram pose ses propres boutons par-dessus le film. En bas, la
legende et la barre d'actions mangent environ 18 % de la hauteur ; en
haut, le nom du compte en prend 8 ; a droite, la colonne des coeurs et
des partages prend 15 % de la largeur. Un habillage dessine bord a bord
est donc un habillage dont on ne verra pas la moitie.

Tout le texte tient ici dans la zone sure, et le bloc du bas s'arrete
au-dessus de la legende. Les deux filets de couleur, eux, vont bien
d'un bord a l'autre : meme a moitie couverts, ils se lisent.
"""

import io
import pathlib
import subprocess
import sys
import tempfile

RACINE = pathlib.Path(__file__).resolve().parent
CHARTE = RACINE.parent / "charte"

sys.path.insert(0, str(CHARTE))
from navigateur import trouver_chrome  # noqa: E402

CHROME = trouver_chrome()

# ---------------------------------------------------------------------
# LES VILLES
# ---------------------------------------------------------------------
VILLES = {
    "limours": {
        "eyebrow":  "&Eacute;vang&eacute;lisation &amp; R&eacute;veil",
        "ville":    "Limours",
        "date":     "Samedi 2 janvier 2027",
        "lieu":     "16 bis rue du 8 Mai 1945 &middot; 91470 Limours",
        "heures":   "Portes 15h &middot; Conf&eacute;rence 16h",
        "appel":    "Entr&eacute;e libre &middot; unseulnom.org",
        "accent":   "#FF7FA2",
        "bandeau":  "linear-gradient(90deg, #134BA8 0%, #4A82F5 24%, #9B2480 62%, #E4235A 100%)",
        "pastille": "linear-gradient(100deg, #1546C8 0%, #9B2480 55%, #E4235A 100%)",
    },
}

HTML = """<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><style>
__FONTS__
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: transparent; }
body {
  width: __LARGE__px; height: __HAUT__px; position: relative;
  font-family: 'Inter', sans-serif; color: #fff;
  -webkit-font-smoothing: antialiased;
}

/* Les deux filets de la marque, d'un bord a l'autre. */
.filet { position: absolute; left: 0; right: 0; height: __FILET__px; background: __BANDEAU__; }
.filet.haut { top: 0; }
.filet.bas  { bottom: 0; }

/* LE VOILE DU BAS.
   Le texte se pose sur une epaule, un mur, un ciel — on ne sait pas.
   Un degrade qui monte du noir vers le transparent rend le bloc
   lisible quoi qu'il y ait dessous, sans donner l'impression d'une
   bande noire collee par-dessus. */
.voile {
  position: absolute; left: 0; right: 0; bottom: 0; height: __VOILE__px;
  background: linear-gradient(to top,
    rgba(8,2,8,.95) 0%, rgba(8,2,8,.88) 30%, rgba(8,2,8,.62) 58%, rgba(8,2,8,.18) 82%, rgba(8,2,8,0) 100%);
}
.voile-haut {
  position: absolute; left: 0; right: 0; top: 0; height: __VOILEHAUT__px;
  background: linear-gradient(to bottom,
    rgba(8,2,8,.82) 0%, rgba(8,2,8,.70) 42%, rgba(8,2,8,.34) 72%, rgba(8,2,8,0) 100%);
}

/* LE TITRE EN HAUT, LES RENSEIGNEMENTS EN BAS, ET LE VISAGE ENTRE LES
   DEUX.

   Tout tenait d'abord en un seul bloc, en bas. Meme descendu sous le
   menton, il empilait quatre lignes sur l'echarpe et pesait lourd,
   pendant que le haut du cadre — un mur de bois, rien d'autre —
   restait vide.

   Le nom de la ville remonte donc au-dessus de la tete, la ou il n'y a
   rien a cacher, et le bas ne garde que ce qu'on note : la date,
   l'adresse, l'adresse du site. Le visage respire au milieu, ce qui
   est la seule chose que cette video a vraiment a montrer. */
.haut { position: absolute; left: __MARGE__px; right: __MARGEDROITE__px; top: __HAUTMARQUE__px; }
.marque { display: flex; align-items: center; gap: __GAP__px; }
.marque .rond {
  width: __LOGO__px; height: __LOGO__px; flex: none;
  background: center / contain no-repeat url("__LOGO_URI__");
}
.marque .mot {
  font-family: 'Archivo', sans-serif; font-stretch: 118%; font-weight: 800;
  font-size: __MOT__px; letter-spacing: .26em; text-transform: uppercase;
  color: rgba(255,255,255,.94);
}

/* Le bloc du bas, cale au-dessus de la legende d'Instagram. */
.bloc { position: absolute; left: __MARGE__px; right: __MARGEDROITE__px; bottom: __BAS__px; }
.eyebrow {
  font-family: 'Archivo', sans-serif; font-weight: 800; font-size: __EYEBROW__px;
  letter-spacing: .2em; text-transform: uppercase; color: __ACCENT__;
  margin-top: __ESP0__px;
}
.ville {
  font-family: 'Archivo', sans-serif; font-stretch: 118%; font-weight: 900;
  font-size: __VILLE__px; line-height: .92; letter-spacing: -.01em;
  text-transform: uppercase; margin-top: __ESP1__px;
  text-shadow: 0 2px 18px rgba(0,0,0,.45);
}
.date {
  font-family: 'Archivo', sans-serif; font-weight: 800; font-size: __DATE__px;
  letter-spacing: .02em; text-transform: uppercase;
  text-shadow: 0 2px 14px rgba(0,0,0,.5);
}
.lieu {
  font-size: __LIEU__px; line-height: 1.45; color: rgba(255,255,255,.82);
  margin-top: __ESP3__px;
}
.lieu { text-shadow: 0 2px 12px rgba(0,0,0,.5); }
.pastille {
  display: inline-block; margin-top: __ESP4__px; padding: __PADY__px __PADX__px;
  border-radius: 999px; background: __PASTILLE__;
  font-family: 'Archivo', sans-serif; font-weight: 800; font-size: __APPEL__px;
  letter-spacing: .1em; text-transform: uppercase; color: #fff;
}
</style></head><body>
  <div class="voile-haut"></div>
  <div class="voile"></div>

  <div class="filet haut"></div>

  <div class="haut">
    <div class="marque">
      <div class="rond"></div>
      <div class="mot">Un Seul Nom</div>
    </div>
    <div class="eyebrow">__EYEBROW_T__</div>
    <div class="ville">__VILLE_T__</div>
  </div>

  <div class="bloc">
    <div class="date">__DATE_T__</div>
    <div class="lieu">__LIEU_T__</div>
    <div class="pastille">__APPEL_T__</div>
  </div>

  <div class="filet bas"></div>
</body></html>"""


def mesures(large, haut):
    """Tout est proportionnel a la hauteur.

    Un habillage dessine pour du 1080x1920 et applique a du 576x1024
    sort avec des textes deux fois trop gros. On part donc d'une unite
    — le millieme de la hauteur — et le meme fichier sert les deux.
    """
    u = haut / 1000.0
    return {
        "__LARGE__": large, "__HAUT__": haut,
        "__FILET__": round(5 * u, 1),
        "__VOILE__": round(330 * u),
        "__VOILEHAUT__": round(285 * u),
        "__MARGE__": round(42 * u),
        # La colonne de boutons d'Instagram mord sur la droite : le
        # texte s'arrete avant elle.
        "__MARGEDROITE__": round(128 * u),
        # Sous le bandeau « Reels » et le nom du compte.
        "__HAUTMARQUE__": round(76 * u),
        "__GAP__": round(14 * u),
        "__LOGO__": round(46 * u),
        "__MOT__": round(15 * u, 1),
        # ENTRE LE MENTON ET LA LEGENDE, ET C'EST ETROIT.
        #
        # Une premiere version calait le bloc a 205 millemes du bas pour
        # laisser toute sa place a la legende d'Instagram. Resultat :
        # « LIMOURS » s'ecrivait en travers de la bouche de la personne
        # qui parle. Un habillage qui masque le visage n'habille rien,
        # il abime.
        #
        # Le visage occupe le milieu du cadre, les epaules le bas. Le
        # bloc descend donc a 150 millemes et perd une ligne — les
        # horaires sont dans la legende, pas a l'image — pour tenir
        # entre le menton et ce que l'application recouvre.
        "__BAS__": round(132 * u),
        "__EYEBROW__": round(16 * u, 1),
        "__VILLE__": round(58 * u, 1),
        "__DATE__": round(22 * u, 1),
        "__LIEU__": round(17 * u, 1),
        "__APPEL__": round(13.5 * u, 1),
        "__ESP0__": round(26 * u, 1),
        "__ESP1__": round(8 * u, 1),
        "__ESP2__": round(14 * u, 1),
        "__ESP3__": round(12 * u, 1),
        "__ESP4__": round(16 * u, 1),
        "__PADY__": round(13 * u, 1),
        "__PADX__": round(20 * u, 1),
    }


def habillage(ville, large, haut, sortie):
    """L'image transparente, a la taille exacte de la video."""
    html = HTML
    pieces = dict(mesures(large, haut))
    pieces.update({
        "__FONTS__":   (CHARTE / "polices.css").read_text(encoding="utf-8"),
        "__LOGO_URI__": (CHARTE / "logo-blanc.txt").read_text(encoding="utf-8").strip(),
        "__BANDEAU__": ville["bandeau"],
        "__PASTILLE__": ville["pastille"],
        "__ACCENT__":  ville["accent"],
        "__EYEBROW_T__": ville["eyebrow"],
        "__VILLE_T__": ville["ville"],
        "__DATE_T__":  ville["date"],
        "__LIEU_T__":  ville["lieu"],
        "__HEURES_T__": ville["heures"],
        "__APPEL_T__": ville["appel"],
    })
    for cle, valeur in pieces.items():
        html = html.replace(cle, str(valeur))
    reste = [c for c in pieces if c in html]
    if reste:
        raise SystemExit("Reperes non remplaces : %s" % ", ".join(reste))

    travail = pathlib.Path(tempfile.mkdtemp(prefix="usn-habillage-"))
    source = travail / "habillage.html"
    source.write_text(html, encoding="utf-8")

    subprocess.run([CHROME, "--headless", "--no-sandbox", "--disable-gpu",
                    "--default-background-color=00000000",
                    "--hide-scrollbars",
                    "--window-size=%d,%d" % (large, haut),
                    "--screenshot=%s" % sortie,
                    source.as_uri()], check=True, capture_output=True)
    return sortie


def main():
    if len(sys.argv) < 3:
        raise SystemExit("usage : generer-habillage.py <ville> <video> [sortie.mp4]")
    cle = sys.argv[1].lower()
    if cle not in VILLES:
        raise SystemExit("ville inconnue : %s (au choix : %s)" % (cle, ", ".join(VILLES)))
    entree = pathlib.Path(sys.argv[2]).resolve()
    if not entree.exists():
        raise SystemExit("video introuvable : %s" % entree)
    sortie = pathlib.Path(sys.argv[3]) if len(sys.argv) > 3 else \
        RACINE / ("reel-%s.mp4" % cle)

    sonde = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0",
         "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", str(entree)],
        check=True, capture_output=True, text=True).stdout.strip()
    large, haut = (int(v) for v in sonde.split("x"))
    print("video : %dx%d" % (large, haut))

    travail = pathlib.Path(tempfile.mkdtemp(prefix="usn-reel-"))
    png = travail / "habillage.png"
    habillage(VILLES[cle], large, haut, png)
    print("habillage : %d octets" % png.stat().st_size)

    # LE SON EST RECOPIE, PAS REENCODE. Une parole face camera passee
    # deux fois dans un encodeur perd ses aigus pour rien : c'est
    # l'image seule qu'on retouche.
    subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(entree), "-i", str(png),
         "-filter_complex", "[0:v][1:v]overlay=0:0:format=auto[v]",
         "-map", "[v]", "-map", "0:a?",
         "-c:v", "libx264", "-preset", "slow", "-crf", "19",
         "-pix_fmt", "yuv420p", "-movflags", "+faststart",
         "-c:a", "copy", "-y", str(sortie)],
        check=True)

    print("%8d octets  %s" % (sortie.stat().st_size, sortie.name))
    # L'apercu, tire du resultat : c'est lui qu'on regarde, pas le PNG.
    apercu = sortie.with_suffix(".png")
    subprocess.run(["ffmpeg", "-v", "error", "-ss", "1", "-i", str(sortie),
                    "-frames:v", "1", "-y", str(apercu)], check=True)
    print("%8d octets  %s" % (apercu.stat().st_size, apercu.name))


if __name__ == "__main__":
    main()
