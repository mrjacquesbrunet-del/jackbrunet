# -*- coding: utf-8 -*-
"""Trouve le navigateur qui transforme le HTML en PDF.

POURQUOI CE FICHIER EXISTE.

Les quatre generateurs — la lettre, le billet, la banniere, le flyer —
portaient tous la meme ligne :

    CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"

Le 1er decembre, plus rien ne marchait. Le conteneur avait ete reconstruit
entre-temps et Chromium y etait passe en 1243, dans un dossier qui ne
s'appelle meme plus pareil : « chrome-linux64 » et non « chrome-linux ».
Quatre scripts morts d'un coup, avec une erreur qui ne dit rien de la
cause reelle :

    FileNotFoundError: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'

Un chemin qui contient un numero de version est une date de peremption
ecrite en dur. On cherche donc le navigateur au lieu de le supposer.
"""

import glob
import os
import re
import shutil

# Les deux dispositions rencontrees : « chrome-linux » jusqu'a la 1194,
# « chrome-linux64 » a partir de la 1243.
MOTIFS = (
    "/opt/pw-browsers/chromium-*/chrome-linux*/chrome",
    "/opt/pw-browsers/chromium_headless_shell-*/chrome-linux*/headless_shell",
)


def _numero(chemin):
    """Le numero de version contenu dans le chemin, 0 a defaut.

    Sert a prendre la version la PLUS RECENTE quand plusieurs cohabitent,
    ce qui arrive apres une mise a jour : l'ancienne reste sur le disque.
    Un tri alphabetique prendrait « chromium-999 » avant
    « chromium-1243 », d'ou la comparaison sur l'entier.
    """
    trouve = re.search(r"chromium[_a-z]*-(\d+)", chemin)
    return int(trouve.group(1)) if trouve else 0


def trouver_chrome():
    """Le chemin du navigateur, ou une erreur qui dit quoi faire."""
    impose = os.environ.get("USN_CHROME", "").strip()
    if impose:
        if not os.path.exists(impose):
            raise SystemExit(
                "USN_CHROME pointe sur un fichier qui n'existe pas :\n  %s" % impose)
        return impose

    candidats = []
    for motif in MOTIFS:
        candidats.extend(c for c in glob.glob(motif) if os.access(c, os.X_OK))
    if candidats:
        return sorted(candidats, key=_numero)[-1]

    for nom in ("chromium", "chromium-browser", "google-chrome", "google-chrome-stable"):
        chemin = shutil.which(nom)
        if chemin:
            return chemin

    raise SystemExit(
        "Aucun navigateur trouve pour produire le PDF.\n"
        "Cherche : %s\n"
        "Si Chromium est ailleurs, indique-le :\n"
        "  USN_CHROME=/chemin/vers/chrome python3 %s"
        % (", ".join(MOTIFS), "le-script.py"))


if __name__ == "__main__":
    print(trouver_chrome())
