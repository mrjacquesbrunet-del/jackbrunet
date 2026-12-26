/**
 * Liens de paiement Stripe (Payment Links).
 *
 * Comment obtenir un lien: Stripe → Paiements → Liens de paiement → Nouveau
 * → copier l'URL `https://buy.stripe.com/...`.
 *
 * `null` = lien pas encore créé: le bouton correspondant s'affiche désactivé.
 */
export const STRIPE_LINKS = {
  /** Don unique, montant libre. */
  donOnce: "https://buy.stripe.com/14A5kEaUqfVU5MtgaQa3u00" as string | null,
  /** Achat du livre RHEMA (activé à l'ouverture des ventes). */
  book: null as string | null,
  /** Don dédié à la mission Madagascar (objectif 15 000 €). */
  missionMadagascar: "https://donate.stripe.com/28EfZi5A6bFEeiZaQwa3u04" as string | null,
};

/**
 * Boutique Shopify RHEMA : les pages produits définitives. `null` = pas
 * encore créée (la ligne d'offre reste non cliquable).
 */
export const SHOP_LINKS = {
  livre:
    "https://boutique.jackbrunet.com/products/rhema-365-revelations-bibliques-livre" as
      | string
      | null,
  carnet:
    "https://boutique.jackbrunet.com/products/carnet-de-meditation-rhema" as string | null,
  pack: "https://boutique.jackbrunet.com/products/pack-rhema-livre-carnet" as string | null,
  ebook:
    "https://boutique.jackbrunet.com/products/rhema-e-book-365-revelations-bibliques" as
      | string
      | null,
};

/**
 * RHEMA Immersion (livre audio des 365 jours), vendu uniquement par la
 * boutique Shopify, en trois produits.
 *
 * - `produit` : la fiche produit (identifiants d'URL créés dans Shopify :
 *   rhema-immersion-livre-audio, -pack-numerique, -maxi-pack ; garder
 *   SHOPIFY_AUDIO et SHOPIFY_PACK identiques, en haut du script de
 *   public/rhema-audio/index.html).
 * - `variante` (facultatif) : l'identifiant de variante Shopify. Une fois
 *   renseigné, le bouton mène DIRECTEMENT au paiement (lien panier
 *   « /cart/<variante>:1 ») au lieu de la fiche produit.
 *   Où le trouver : ouvre la fiche produit de la boutique dans le navigateur et
 *   ajoute « .js » à la fin de l'adresse
 *   (ex. https://boutique.jackbrunet.com/products/rhema-immersion-livre-audio.js) :
 *   le nombre qui suit "variants":[{"id": est la variante. Ou, dans l'admin
 *   Shopify : Produits → le produit → la variante → le dernier nombre de
 *   l'adresse (…/variants/<variante>).
 */
type OffreShopify = { produit: string | null; variante: string | null };

export const IMMERSION_SHOPIFY: Record<"livreAudio" | "packNumerique" | "maxiPack", OffreShopify> = {
  /** Livre audio seul (prix : PRIX_IMMERSION dans src/config/immersion.ts). */
  livreAudio: {
    produit: "https://boutique.jackbrunet.com/products/rhema-immersion-livre-audio",
    variante: null,
  },
  /** Pack numérique : livre audio + e-book. */
  packNumerique: {
    produit: "https://boutique.jackbrunet.com/products/rhema-immersion-pack-numerique",
    variante: null,
  },
  /** Maxi pack : livre papier + carnet de méditation + e-book + livre audio. */
  maxiPack: {
    produit: "https://boutique.jackbrunet.com/products/rhema-immersion-maxi-pack",
    variante: null,
  },
};

const BOUTIQUE_SHOPIFY = "https://boutique.jackbrunet.com";

/**
 * Lien d'achat d'une offre Immersion : le paiement direct (lien panier, avec la
 * quantité : 2 pour offrir) si la variante est connue, sinon la fiche produit,
 * où l'on choisit la quantité.
 */
export function lienImmersion(o: OffreShopify, quantite = 1): string | null {
  if (o.variante && /^\d+$/.test(o.variante)) {
    return `${BOUTIQUE_SHOPIFY}/cart/${o.variante}:${quantite}`;
  }
  return o.produit;
}

/**
 * Lien du bouton « Commander maintenant » de la page /boutique : le PACK
 * (livre + carnet offert, 29,90 €), sinon le livre. Tant que tout est null, la
 * page affiche la liste d'attente (email + ebook offert).
 */
export const RHEMA_PREORDER_URL: string | null = SHOP_LINKS.pack ?? SHOP_LINKS.livre;

/**
 * Liens de paiement mensuels, un par palier (la clé = le nom du palier dans
 * content/support-tiers.json). `null` = lien pas encore créé.
 */
export const STRIPE_MONTHLY: Record<string, string | null> = {
  Ami: "https://buy.stripe.com/3cI7sMe6CfVU4Ip6Aga3u01",
  Partenaire: "https://donate.stripe.com/bJe7sMe6CgZY0s9f6Ma3u02",
  Bâtisseur: "https://donate.stripe.com/cNi5kEgeK8tseiZ3o4a3u03",
};
