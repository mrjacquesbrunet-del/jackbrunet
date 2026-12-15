# Brevo · Limours — toutes les étapes

**Compte Brevo : « Tout est Possible »**, pas « JackBRUNET ». C'est là que
la clé du site écrit, donc là que tout doit se faire.

Il y a **deux envois à mettre en place**, et ils ne font pas la même chose :

| | Pour qui | Combien de fois |
|---|---|---|
| **La campagne** (étape 4) | les ~60 personnes déjà inscrites | une seule fois, maintenant |
| **L'automatisation** (étape 3) | tous ceux qui réserveront après | une fois pour toutes |

> **Pourquoi les deux.** Une automatisation ne se déclenche que sur les
> **entrées** dans la liste. Les 60 déjà inscrits y sont déjà : le jour où
> vous l'activez, ils n'y « entrent » plus, et ils ne recevront rien.
> L'automatisation ne rattrape jamais le passé.

---

## Étape 1 — Les deux fichiers dans la médiathèque WordPress

À faire en premier : le courriel pointe dessus.

**WordPress → Médias → Ajouter**, les deux ensemble :

| Fichier | Où il est dans le dépôt |
|---|---|
| `banniere-mail-limours.jpg` | `unseulnom/visuels/` |
| `billet-un-seul-nom-limours.pdf` | `unseulnom/billet/` |

**Puis vérifier.** Cliquez sur chacun et lisez « URL du fichier ». Vous
devez voir :

```
https://unseulnom.org/wp-content/uploads/2026/12/banniere-mail-limours.jpg
https://unseulnom.org/wp-content/uploads/2026/12/billet-un-seul-nom-limours.pdf
```

> **Si ce n'est pas `2026/12`**, ou si WordPress a renommé un fichier
> (il retire parfois les tirets), **dites-le-moi** : ce sont ces deux
> adresses exactes qui sont écrites dans le courriel. Une adresse fausse
> = une bannière vide et un bouton mort.

---

## Étape 2 — L'automatisation, et le message dedans

**Pas besoin de passer par les « Modèles ».** L'e-mail se crée
directement dans l'automatisation, et c'est effectivement plus simple :
un seul écran au lieu de deux.

### Le plus rapide : dupliquer celle de Tarbes

Elle est déjà réglée — l'expéditeur, la mise en page, tout. Il n'y a que
trois choses à changer.

1. **Automatisations** → trouver celle de **Tarbes**
2. Le menu **⋮** à droite de son nom → **Dupliquer**
3. Ouvrir la copie, la renommer : `Confirmation · Limours 2027`
4. **Le point d'entrée** : cliquer sur le premier bloc
   (*« Un contact est ajouté à une liste »*) et remplacer la liste de
   Tarbes par **`Un Seul Nom - Limours 2027`**
5. **L'e-mail** : cliquer sur le bloc *« Envoyer un e-mail »* →
   **Modifier**. Vous tombez sur le message de Tarbes.
   - **Objet** : `Ta place est réservée — Un Seul Nom · Limours`
   - Puis le contenu : chercher **« Code HTML »**, **« Importer du
     code »** ou l'icône `</>` — **surtout pas** l'éditeur drag & drop
   - **Tout sélectionner** ce qui s'y trouve, **supprimer**, et coller
     `confirmation-limours-a-coller.html` à la place
   - **Enregistrer**
6. Dans les **réglages** de l'automatisation, cocher
   **« Autoriser les contacts à entrer plusieurs fois »**
7. **Activer**

> **Le point 6 n'est pas un détail.** Sans lui, quelqu'un qui n'a jamais
> reçu sa confirmation et qui se réinscrit ne recevra **toujours** rien :
> le module le remet bien dans la liste, mais l'automatisation l'ignore
> parce qu'elle l'a déjà vu passer. **C'est précisément le trou
> d'Avignon.**

### Si « Dupliquer » n'existe pas

*Créer une automatisation → Créer de zéro*, puis :

1. **Point d'entrée** : « Un contact est ajouté à une liste » →
   **`Un Seul Nom - Limours 2027`**
2. **Ajouter une action** : « Envoyer un e-mail » → **Créer un e-mail**
3. **Objet** : `Ta place est réservée — Un Seul Nom · Limours`.
   **Expéditeur** : le même que pour Tarbes, il doit être vérifié
4. À l'étape du contenu, choisir **« Code HTML »** / **« Importer du
   code »**, et coller `confirmation-limours-a-coller.html`
5. **Enregistrer**, cocher « Autoriser les contacts à entrer plusieurs
   fois », **Activer**

> **Les trois champs que Brevo remplit tout seul** — ils sont déjà dans
> le code, il n'y a rien à faire :
>
> ```
> {{ contact.NOM }}      le nom de la personne
> {{ contact.PLACES }}   son nombre de places
> {{ unsubscribe }}      le lien de désinscription
> ```

---

## Étape 3 — Vérifier

Réservez **1 place** sur `unseulnom.org/evenement/limours/` avec une
adresse neuve, par exemple `mr.jacquesbrunet+limours2@gmail.com`.

> Le `+limours2` est un vrai truc : Gmail le livre dans votre boîte
> habituelle, et Brevo le voit comme un inconnu. Vous testez le parcours
> complet sans brûler votre adresse principale.

Le billet doit arriver dans la minute. Supprimez ensuite cette
réservation de test depuis **Réservations**, pour ne pas fausser le
compte.

---

## Étape 4 — La campagne pour les ~60 qui attendent

**À faire seulement une fois l'étape 3 vérifiée.** Si le modèle a un
défaut, autant s'en apercevoir sur une adresse de test que sur soixante
personnes.

1. **Campagnes → E-mail → Créer une campagne**
2. **Objet** : `Ton billet pour Limours — samedi 2 janvier`

   > Pas « Ta place est réservée » : ils l'ont réservée il y a des jours
   > et n'ont rien reçu. Un objet qui annonce **le billet** répond à ce
   > qu'ils attendent, au lieu de leur apprendre une nouvelle qu'ils
   > connaissent déjà.
3. **Destinataires** : la liste **`Un Seul Nom - Limours 2027`**
4. **Contenu** : choisir **« Code HTML »** / **« Importer du code »** et
   coller `confirmation-limours-a-coller.html` — **le même fichier qu'à
   l'étape 2**

   > Oui, une seconde fois. Chez Brevo, l'e-mail d'une automatisation et
   > celui d'une campagne sont deux objets séparés : l'un ne peut pas
   > se servir de l'autre. Comme c'est le même fichier, c'est juste un
   > copier-coller de plus — rien à réécrire.
5. **Envoyer un test** à votre adresse. Ouvrez-le sur téléphone **et** sur
   ordinateur. Cliquez sur le bouton du billet : le PDF doit s'ouvrir.
6. **Envoyer**

---

## Si quelque chose ne part pas

Dans **WordPress → Réservations**, le panneau Brevo garde le résultat du
dernier envoi. Deux choses à y lire :

- **« Tester la connexion Brevo »** doit afficher **Tout est Possible**.
  Si un autre nom s'affiche, la clé pointe sur le mauvais compte.
- La ligne du **dernier envoi** : son code et son message.

| Ce qui s'affiche | Ce que ça veut dire |
|---|---|
| `401 Key not found` | la clé est fausse ou révoquée — souvent une clé **SMTP** collée à la place d'une clé **API** |
| `401 unrecognised IP address` | la clé est bonne, mais Brevo refuse l'adresse du serveur. À autoriser dans Brevo (Sécurité → Autoriser les IP). Le module affiche l'adresse à copier |
| `code 0` | le serveur du site ne sort pas sur internet |
| le nom du compte | tout va bien de ce côté : le problème est dans le modèle ou l'automatisation |
