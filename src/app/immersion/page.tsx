import type { Metadata } from "next";
import { ImmersionShowcase } from "@/components/boutique/ImmersionShowcase";

/**
 * Vitrine RHEMA Immersion (livre audio des 365 jours), avec le simulateur du
 * premier jour. Les achats se font sur la boutique Shopify (IMMERSION_SHOPIFY
 * dans src/config/stripe.ts).
 *
 * PUBLIQUE depuis l'ouverture anticipée des ventes (27 décembre 2026) :
 * indexée, avec des liens depuis la page du livre (/boutique) et le pied de
 * page. Les adresses des trois produits Shopify sont dans IMMERSION_SHOPIFY
 * (et SHOPIFY_AUDIO / SHOPIFY_PACK dans public/rhema-audio/index.html) ; leurs
 * identifiants de variante (paiement direct) restent facultatifs. Ajouter de
 * vrais témoignages dans src/config/immersion.ts dès qu'il y en a.
 */
export const metadata: Metadata = {
  title: "RHEMA Immersion — 365 révélations à écouter",
  description:
    "RHEMA Immersion, de Jack Brunet : les 365 révélations bibliques en audio immersif, quelques minutes chaque matin. Le premier jour est offert.",
};

export default function ImmersionPage() {
  return <ImmersionShowcase />;
}
