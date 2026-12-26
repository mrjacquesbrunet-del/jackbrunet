import type { Metadata } from "next";
import { ImmersionShowcase } from "@/components/boutique/ImmersionShowcase";

/**
 * Vitrine RHEMA Immersion (livre audio des 365 jours), avec le simulateur du
 * premier jour. Les achats se font sur la boutique Shopify (IMMERSION_SHOPIFY
 * dans src/config/stripe.ts).
 *
 * CACHÉE JUSQU'AU LANCEMENT : non indexée, sans lien dans le menu, le pied de
 * page ou la boutique. Le jour du lancement :
 *  1. retirer la ligne `robots` ci-dessous ;
 *  2. ajouter le lien /immersion/ (menu, pied de page, page /boutique…) ;
 *  3. vérifier les adresses des trois produits Shopify (IMMERSION_SHOPIFY,
 *     et SHOPIFY_AUDIO / SHOPIFY_PACK dans public/rhema-audio/index.html), et
 *     renseigner leurs identifiants de variante (paiement direct) ;
 *  4. ajouter de vrais témoignages dans src/config/immersion.ts si tu en as.
 */
export const metadata: Metadata = {
  title: "RHEMA Immersion — 365 révélations à écouter",
  description:
    "RHEMA Immersion, de Jack Brunet : les 365 révélations bibliques en audio immersif, quelques minutes chaque matin. Le premier jour est offert.",
  robots: { index: false, follow: false },
};

export default function ImmersionPage() {
  return <ImmersionShowcase />;
}
