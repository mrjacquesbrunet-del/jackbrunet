"""Allège les photos trop lourdes et écrit width/height sur chaque <img>.
À lancer après villes.py et metiers.py : python3 outils/images.py"""
import re
from pathlib import Path
from PIL import Image

racine = Path(__file__).resolve().parent.parent
garder = {'accueil-facade.jpg'}
for f in sorted((racine / 'assets/img').glob('*.jpg')):
    if f.name in garder or f.stat().st_size < 150_000:
        continue
    im = Image.open(f).convert('RGB')
    im.thumbnail((1200, 1200))
    im.save(f, quality=78, optimize=True, progressive=True)


def dim(m):
    tag = m.group(0)
    if ' width=' in tag:
        return tag
    src = re.search(r'src="([^"]+)"', tag)
    f = racine / src.group(1) if src else None
    if not f or not f.is_file():
        return tag
    w, h = Image.open(f).size
    return tag[:-1] + f' width="{w}" height="{h}">'


for p in racine.glob('*.html'):
    t = p.read_text(encoding='utf8')
    n = re.sub(r'<img [^>]*>', dim, t)
    if n != t:
        p.write_text(n, encoding='utf8')
