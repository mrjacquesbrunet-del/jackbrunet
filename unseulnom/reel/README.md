# L'habillage des Reels

```
python3 generer-habillage.py limours ma-video.mov
```

Produit `reel-limours.mp4` et une image d'aperçu, dans ce dossier.

**La vidéo n'est ni recadrée, ni redimensionnée, ni raccourcie.** On lui
superpose une image transparente, et c'est tout. Le son est **recopié
tel quel**, sans réencodage : une parole face caméra passée deux fois
dans un encodeur perd ses aigus pour rien.

## Le titre en haut, les renseignements en bas

Tout tenait d'abord en un seul bloc, en bas. Résultat : **« LIMOURS »
s'écrivait en travers de la bouche de la personne qui parle.** Un
habillage qui masque le visage n'habille rien, il abîme.

Même descendu sous le menton, le bloc empilait quatre lignes sur
l'écharpe et pesait lourd, pendant que le haut du cadre — un mur de
bois, rien d'autre — restait vide.

Le nom de la ville est donc **au-dessus de la tête**, là où il n'y a
rien à cacher. Le bas ne garde que ce qu'on note : la date, l'adresse,
le site. **Le visage respire au milieu**, ce qui est la seule chose que
ce genre de vidéo a vraiment à montrer.

## Les zones que l'application recouvre

Instagram pose ses propres boutons par-dessus le film : la légende et la
barre d'actions mangent environ 18 % de la hauteur en bas, le nom du
compte 8 % en haut, et la colonne des cœurs 15 % de la largeur à droite.
**Un habillage dessiné bord à bord est un habillage dont on ne verra pas
la moitié.** Tout le texte tient dans la zone sûre.

Les deux filets de couleur, eux, vont bien d'un bord à l'autre : même à
moitié couverts, ils se lisent.

## Pourquoi tout est proportionnel

Les tailles sont exprimées en millièmes de la hauteur, pas en pixels. Un
habillage dessiné pour du 1080 × 1920 et appliqué à du 576 × 1024 sort
avec des textes deux fois trop gros. Le même fichier sert les deux.

## Ajouter une ville

Une entrée dans `VILLES`, en haut du script : les textes, la couleur
d'accent, le dégradé du bandeau et celui de la pastille.
