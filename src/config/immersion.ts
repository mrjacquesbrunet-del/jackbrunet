/**
 * Témoignages affichés sur la vitrine RHEMA Immersion (/immersion).
 *
 * VIDE PAR DÉFAUT : la section « Ils l'écoutent chaque matin » reste cachée
 * tant que la liste est vide. N'ajouter que de VRAIS témoignages, reçus avec
 * l'accord de la personne (e-mail, message, commentaire), par exemple :
 *
 *   { texte: "Ce que la personne a écrit, mot pour mot.", prenom: "Marie", contexte: "Écoute depuis 3 semaines" },
 *
 * `contexte` est facultatif (ville, depuis quand elle écoute…).
 */
export type TemoignageImmersion = { texte: string; prenom: string; contexte?: string };

export const TEMOIGNAGES_IMMERSION: TemoignageImmersion[] = [];

/* ------------------------------------------------------------------ */
/* Prix de RHEMA Immersion                                             */
/* ------------------------------------------------------------------ */

/**
 * Offre de lancement en cours.
 *
 * SUIVI DU LANCEMENT : à la fin de l'offre, passer LANCEMENT à `false`.
 * Toute la vitrine (/immersion) bascule alors sur les prix normaux, sans la
 * mention « prix de lancement ». Penser à faire de même :
 *   - dans le simulateur : LANCEMENT_BOUTIQUE dans public/rhema-audio/index.html ;
 *   - sur Shopify : le prix des produits et les descriptions des fiches.
 *
 * Règle d'affichage (droit français des réductions de prix) : le prix normal
 * n'a jamais été pratiqué, donc on ne le montre JAMAIS barré et on n'affiche
 * aucun pourcentage de remise. On l'annonce comme le prix à venir :
 * « Prix de lancement jusqu'au 7 janvier : 14,90 € · puis 19,90 € ».
 * La date de fin est réelle (FIN_LANCEMENT ci-dessous) : le compte à rebours
 * affiché sur la vitrine est donc honnête, et il disparaît de lui-même à
 * l'échéance. Le 8 janvier, passer LANCEMENT à `false` (et le prix Shopify à
 * 19,90 €) pour que les prix affichés basculent aussi.
 */
export const LANCEMENT = false;

/**
 * Ce qui est en ligne aujourd'hui, affiché sous le prix dans le bloc des offres.
 * Passer à `null` quand les 365 révélations sont toutes déposées.
 */
export const DISPONIBILITE: string | null =
  "Accès immédiat : tu commences dès aujourd'hui. Les 100 premières révélations sont déjà en ligne, les suivantes arrivent chaque semaine.";

/**
 * Fin de l'offre de lancement : le 7 janvier 2027 à 23 h 59 min 59 s, heure de
 * Paris (UTC+1 en hiver), soit le timestamp unix 1799362799.
 * Le compte à rebours de la vitrine et la mention « jusqu'au 7 janvier »
 * s'appuient dessus ; le simulateur Shopify utilise la même échéance.
 */
export const FIN_LANCEMENT = new Date("2027-01-07T23:59:59+01:00");

/** « 7 janvier » : la date de fin, en toutes lettres, heure de Paris. */
export const FIN_LANCEMENT_TEXTE = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  timeZone: "Europe/Paris",
}).format(FIN_LANCEMENT);

/**
 * Ouverture anticipée : on peut commencer dès l'achat. Jusqu'à cette date,
 * la vitrine propose aussi de commencer le 1er janvier, pour ouvrir l'année
 * avec Dieu (1er janvier 2027, 23 h 59, heure de Paris).
 */
export const FIN_INVITATION_1ER_JANVIER = new Date("2027-01-01T23:59:59+01:00");

/** Prix en euros. `null` : aucun prix affiché pour cette offre. */
export type PrixOffre = { lancement: number | null; normal: number | null };

export const PRIX_IMMERSION: Record<"livreAudio" | "packNumerique" | "maxiPack", PrixOffre> = {
  // Livre audio : 14,90 € pendant l'offre de lancement, puis 19,90 €.
  livreAudio: { lancement: 14.9, normal: 19.9 },
  // Packs : pas d'offre de lancement annoncée, même prix pendant et après.
  // (Pour leur en donner une un jour : baisser `lancement` sous `normal`.)
  // Pack numérique : livre audio + e-book.
  packNumerique: { lancement: 22.9, normal: 22.9 },
  // Maxi pack : livre papier + carnet de méditation + e-book + livre audio.
  maxiPack: { lancement: 54.9, normal: 54.9 },
};

/** Prix affiché aujourd'hui pour une offre. */
export function prixActuel(o: PrixOffre): number | null {
  return LANCEMENT ? o.lancement : o.normal;
}

/** Vrai si l'offre affiche un « prix de lancement » (prix normal plus élevé, annoncé ensuite). */
export function enLancement(o: PrixOffre): boolean {
  return LANCEMENT && o.lancement != null && o.normal != null && o.normal > o.lancement;
}

/** 14.9 -> « 14,90 € » (espace insécable : le « € » ne part jamais seul à la ligne). */
export function euros(v: number): string {
  return (Math.round(v * 100) / 100).toFixed(2).replace(".", ",") + "\u00a0€";
}

/**
 * Prix ramené à la journée, calculé sur 365 jours :
 * 14,90 € -> « à peine 4 centimes par jour » (4,08 c) ;
 * 22,90 € -> « moins de 7 centimes par jour » (6,27 c) ;
 * 19,90 € -> « moins de 6 centimes par jour » (5,45 c).
 */
export function parJour(prix: number): string {
  const c = (prix * 100) / 365;
  const entier = Math.floor(c);
  if (c - entier < 0.15) return `à peine ${entier} centime${entier > 1 ? "s" : ""} par jour`;
  return `moins de ${entier + 1} centimes par jour`;
}
