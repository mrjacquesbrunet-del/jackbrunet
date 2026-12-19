# Le courriel de confirmation

Un par ville, à importer dans Brevo, dans l'automatisation déclenchée
par *« un contact est ajouté à la liste »* :

| Ville | Fichier prêt à coller |
|---|---|
| Tarbes | `confirmation-tarbes-a-coller.html` |
| Limours | `confirmation-limours-a-coller.html` |

Et **après** l'événement, un courriel de remerciement, envoyé en
**campagne** à la liste de la ville :

| Ville | Fichier prêt à coller |
|---|---|
| Tarbes | `merci-tarbes-a-coller.html` |

> **Ce n'est pas un mot de politesse, c'est un compte rendu.** Il dit ce
> qui s'est passé, il rend grâce à Dieu, il reprend auprès des nouveaux
> croyants la promesse faite aux pasteurs — repartir avec ceux qui les
> ont invités, dans leur église locale — et il ouvre une porte de
> secours pour ceux que personne n'a recontactés. Puis seulement, il
> annonce la ville suivante.
>
> **Aucun chiffre n'y est inventé.** Le texte dit « de nombreuses
> personnes ». Les gens qui reçoivent ce message étaient dans la salle :
> un nombre faux s'y verrait tout de suite.

Chacun porte la charte de son affiche : bleu-blanc-rouge pour Tarbes,
bleu profond → prune → magenta pour Limours. Un courriel qui arrive
dans une autre gamme que l'affiche n'a pas l'air de parler du même
événement.

> **Le bandeau de pied est en trois aplats, pas en dégradé.** Aucune
> messagerie ne rend un dégradé CSS de façon fiable : Outlook l'ignore,
> Gmail le retire. Trois couleurs prélevées sur le dégradé donnent la
> même lecture et s'affichent partout.

> **Une automatisation ne part que sur les entrées à venir.** Les gens
> déjà dans la liste le jour où on l'active ne recevront rien : ils n'y
> « entrent » plus. Pour eux, il faut une **campagne** envoyée une fois
> à la liste. Deux gestes, pas un.

## Avant de le coller : deux adresses à remplacer

Les deux fichiers doivent d'abord être dans la médiathèque de WordPress
(**Médias → Ajouter**), puis on copie leur adresse
(**le fichier → « Copier l'URL dans le presse-papiers »**).

| Repère dans le fichier | Combien de fois | Ce qu'on met à la place |
|---|---|---|
| `__ADRESSE_DE_LA_BANNIERE__` | 1 | l'adresse de `banniere-mail-tarbes.jpg` |
| `__ADRESSE_DU_BILLET__` | 2 | l'adresse de `billet-un-seul-nom-tarbes.pdf` |

> **Les deux fois pour le billet, c'est voulu** : le gros bouton, et le
> lien discret du pied de page.

## Pourquoi un lien et pas une pièce jointe

272 ko × 400 inscrits, c'est 109 Mo qui sortent du compte Brevo pour un
seul événement. Et une pièce jointe **augmente le score de spam** de
n'importe quel message — or la délivrabilité est exactement le point
faible, celui qui a coûté les 850 absents d'Avignon.

Un bouton ne pèse rien, et le destinataire a la même chose au bout du
doigt.

## Les champs que Brevo remplit

Le module dépose ces attributs sur le contact à chaque réservation :

```
{{ contact.NOM }}      le nom
{{ contact.PLACES }}   le nombre de places
{{ contact.VILLE }}    « Tarbes 2026 »
```

## Le réglage à ne pas rater

Dans l'automatisation, activez **« Autoriser les contacts à entrer
plusieurs fois dans ce scénario »**.

Sans cela, quelqu'un qui n'a jamais reçu sa confirmation et qui se
réinscrit ne recevrait **toujours** rien : le module le remet bien dans
la liste, mais l'automatisation l'ignorerait. C'est précisément le trou
d'Avignon.

## Pourquoi c'est écrit en tableaux

C'est laid à lire, et c'est la seule façon qu'un courriel s'affiche
pareil dans Gmail, Outlook et sur un téléphone. Le bouton lui-même est
un tableau : Outlook ne sait pas arrondir un lien autrement.

## Les aperçus

`mail-ordi.png` et `mail-tel.png` montrent le rendu à 700 et 400 pixels
de large. Ils sont régénérés par le script du dossier `visuels`.
