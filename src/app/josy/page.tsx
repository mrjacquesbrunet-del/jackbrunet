import type { Metadata } from "next";

/**
 * Adresse courte imprimée sur le flyer de remerciement (QR code) :
 * jackbrunet.com/josy → la page des livres de Josy W.Brunet sur la boutique.
 * Le site est exporté en statique : la redirection se fait côté navigateur.
 * Si l'adresse de la boutique change un jour, il suffit de modifier DESTINATION.
 */
const DESTINATION = "https://boutique.jackbrunet.com/collections/livres-josy";

export const metadata: Metadata = {
  title: "Les livres de Josy W.Brunet",
  description: "Les livres de Josy W.Brunet, sur la boutique de Jack Brunet.",
  robots: { index: false },
  other: { refresh: `0; url=${DESTINATION}` },
};

export default function JosyPage() {
  return (
    <section className="container-x py-24 text-center">
      <script dangerouslySetInnerHTML={{ __html: `location.replace(${JSON.stringify(DESTINATION)})` }} />
      <h1 className="font-display text-3xl font-extrabold">Les livres de Josy W.Brunet</h1>
      <p className="mt-4 text-night-900/70">Tu vas être redirigé(e) vers la boutique.</p>
      <a href={DESTINATION} className="btn-primary mt-6 inline-flex">
        Voir les livres de Josy
      </a>
    </section>
  );
}
