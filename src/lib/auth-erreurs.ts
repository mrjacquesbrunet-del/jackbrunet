import { Capacitor } from "@capacitor/core";
import { derniereErreurServeurAuth, getSupabase } from "@/lib/supabase";

/**
 * Erreurs de connexion / inscription / mot de passe oublié :
 * - un message clair pour le membre, avec un petit code technique à la fin
 *   (il peut l'envoyer à Jack, qui sait tout de suite ce qui bloque) ;
 * - un journal côté Supabase (table auth_erreurs, lisible par l'admin) pour
 *   voir les vraies causes sans attendre les messages des membres.
 */

export type ActionAuth = "connexion" | "inscription" | "oubli" | "code" | "nouveau_mdp";

type ErreurAuth = { code?: string; status?: number; message?: string };

function lire(err: unknown): ErreurAuth {
  if (err && typeof err === "object") {
    const e = err as ErreurAuth;
    // Erreur serveur (5xx) : la bibliothèque a perdu le vrai message, on
    // reprend celui que Supabase a renvoyé (lu au passage dans lib/supabase).
    const srv = derniereErreurServeurAuth;
    if (srv && e.status && e.status >= 500 && Date.now() - srv.at < 60_000) {
      return { code: srv.code ?? e.code, status: e.status, message: srv.message ?? e.message };
    }
    return { code: e.code, status: e.status, message: e.message ?? String(err) };
  }
  return { message: String(err) };
}

/** Code court affiché au membre (« code : over_email_send_rate_limit »). */
export function codeErreurAuth(err: unknown): string {
  const e = lire(err);
  const m = (e.message ?? "").toLowerCase();
  if (/error sending .*email/.test(m)) return "envoi_email";
  if (/database error/.test(m)) return "base_inscription";
  if (e.code) return e.code;
  if (/network|fetch|load failed/.test(m) && !(e.status && e.status >= 500)) return "reseau";
  return (e.status ? `http_${e.status}` : "inconnu");
}

/** Envoi d'e-mail en échec côté serveur (SMTP, adresse non autorisée…). */
export function envoiEmailEnPanne(err: unknown): boolean {
  const e = lire(err);
  return /error sending|smtp|email_address_not_authorized|not authorized|mail/i.test(`${e.code} ${e.message}`);
}

/** Trop d'e-mails demandés (limite Supabase atteinte). */
export function limiteEmails(err: unknown): boolean {
  const e = lire(err);
  return /over_email_send_rate_limit|email rate limit|rate limit|too many|security purposes/i.test(
    `${e.code} ${e.message}`,
  );
}

/** Compte déjà existant pour cette adresse. */
export function compteExistant(err: unknown): boolean {
  const e = lire(err);
  return /user_already_exists|email_exists|already registered|already exists/i.test(`${e.code} ${e.message}`);
}

/** Inscription bloquée par la base (déclencheur de création du profil). */
export function erreurBaseInscription(err: unknown): boolean {
  const e = lire(err);
  return /database error/i.test(e.message ?? "");
}

/** Domaine de l'adresse seulement (jamais l'adresse entière). */
function domaine(email?: string): string | null {
  const d = (email ?? "").split("@")[1]?.trim().toLowerCase();
  return d ? d.slice(0, 80) : null;
}

/** Note l'erreur dans Supabase (best-effort, ne bloque jamais). */
export function journaliserErreurAuth(action: ActionAuth, err: unknown, email?: string) {
  try {
    const sb = getSupabase();
    if (!sb) return;
    const e = lire(err);
    // Pas de réseau : inutile d'essayer d'écrire.
    if (/network|fetch|load failed/i.test(e.message ?? "")) return;
    void sb
      .rpc("noter_erreur_auth", {
        p_action: action,
        p_code: codeErreurAuth(err).slice(0, 80),
        p_message: (e.message ?? "").slice(0, 300),
        p_domaine: domaine(email),
        p_plateforme: Capacitor.getPlatform(),
      })
      .then(
        () => undefined,
        () => undefined,
      );
  } catch {
    /* journal indisponible */
  }
}

/** Message pour un envoi de lien de connexion par e-mail qui a échoué. */
export function texteErreurEnvoiLien(err: unknown): string {
  const code = ` (code : ${codeErreurAuth(err)})`;
  const m = lire(err).message ?? "";
  if (/network|fetch|load failed/i.test(m)) return "Pas de connexion internet. Vérifie ton réseau et réessaie.";
  if (limiteEmails(err)) return "Trop d'e-mails ont été demandés. Patiente quelques minutes, puis réessaie." + code;
  if (envoiEmailEnPanne(err)) {
    return "L'envoi des e-mails est momentanément en panne de notre côté. On s'en occupe : réessaie dans quelques heures." + code;
  }
  return "Une erreur est survenue. Réessaie." + code;
}
