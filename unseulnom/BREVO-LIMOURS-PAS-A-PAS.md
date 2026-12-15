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

## Étape 2 — Le modèle de message dans Brevo

C'est ici que le code HTML est collé. **Une seule fois** : l'automatisation
et la campagne se serviront toutes les deux de ce modèle.

1. **Campagnes → Modèles** (parfois « Modèles d'e-mails »)
2. **Nouveau modèle**
3. Remplir l'en-tête :
   - **Nom du modèle** : `Confirmation · Limours 2027`
     *(ce nom ne sort pas de Brevo, il sert à le retrouver)*
   - **Objet de l'e-mail** : `Ta place est réservée — Un Seul Nom · Limours`
   - **Expéditeur** : votre expéditeur vérifié habituel, celui de Tarbes
4. À l'étape du contenu, choisir **« Importer du code HTML »** ou
   **« Coller le code HTML »** — surtout **pas** l'éditeur drag & drop
5. Ouvrir `confirmation-limours-a-coller.html` dans le Bloc-notes
   (Windows) ou TextEdit (Mac), **tout sélectionner** (`Ctrl+A` / `Cmd+A`),
   **copier**, **coller** dans Brevo
6. **Enregistrer**

**Vérifier tout de suite.** Brevo propose un aperçu : la bannière doit
s'afficher. Si elle est vide, c'est l'étape 1 qui coince.

> **Les trois champs que Brevo remplit tout seul** — ils sont déjà dans
> le code, il n'y a rien à faire :
>
> ```
> {{ contact.NOM }}      le nom de la personne
> {{ contact.PLACES }}   son nombre de places
> {{ unsubscribe }}      le lien de désinscription
> ```

---

## Étape 3 — L'automatisation

**Le plus simple : dupliquer celle de Tarbes.** Elle est déjà réglée, il
n'y a que trois choses à changer.

1. **Automatisations** → trouver celle de **Tarbes**
2. Le menu **⋮** à droite de son nom → **Dupliquer**
3. Ouvrir la copie et la renommer : `Confirmation · Limours 2027`
4. **Changer le point d'entrée** : cliquer sur le premier bloc
   (*« Un contact est ajouté à une liste »*) et remplacer la liste de
   Tarbes par **`Un Seul Nom - Limours 2027`**
5. **Changer l'e-mail** : cliquer sur le bloc *« Envoyer un e-mail »* et
   choisir le modèle **`Confirmation · Limours 2027`** de l'étape 2
6. Dans les **réglages** de l'automatisation, cocher
   **« Autoriser les contacts à entrer plusieurs fois »**
7. **Activer**

> **Le point 6 n'est pas un détail.** Sans lui, quelqu'un qui n'a jamais
> reçu sa confirmation et qui se réinscrit ne recevra **toujours** rien :
> le module le remet bien dans la liste, mais l'automatisation l'ignore
> parce qu'elle l'a déjà vu passer. **C'est précisément le trou
> d'Avignon.**

**Si vous ne trouvez pas « Dupliquer »**, créez-la de zéro :
*Créer une automatisation → Créer de zéro → point d'entrée « Un contact
est ajouté à une liste » → la liste de Limours → ajouter une action
« Envoyer un e-mail » → le modèle → Activer.*

### Vérifier qu'elle marche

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
4. **Contenu** : *Utiliser un modèle* → `Confirmation · Limours 2027`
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
