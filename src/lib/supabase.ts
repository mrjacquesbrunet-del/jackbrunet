"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Client Supabase (auth + base de données) pour l'espace communautaire.
 *
 * Les deux variables sont PUBLIQUES (l'« anon key » est conçue pour être
 * exposée ; la sécurité est assurée par les règles RLS côté base). Elles sont
 * injectées au build via NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY.
 *
 * Tant qu'elles ne sont pas configurées, `supabase` vaut null et l'espace
 * communautaire affiche un message « bientôt disponible » (le reste du site
 * fonctionne normalement).
 */
/** Nettoie l'URL du projet: enlève espaces/guillemets, ajoute https:// si
 * manquant, retire le slash final, et valide. Renvoie "" si invalide. */
function cleanUrl(raw?: string): string {
  let u = (raw?? "").trim().replace(/^["']+|["']+$/g, "").trim();
  if (!u) return "";
  // Valeur manifestement erronée (clé collée à la place de l'URL).
  if (/^(sb_|eyJ|sbp_)/i.test(u)) return "";
  if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
  u = u.replace(/\/+$/, "");
  try {
    const parsed = new URL(u);
    // Un vrai domaine a au moins un point (ex. xxx.supabase.co).
    if (!parsed.hostname.includes(".")) return "";
    return u;
  } catch {
    return "";
  }
}

const url = cleanUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
const anon = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?? "").trim();

export const isSupabaseConfigured = Boolean(url && anon);

let client: SupabaseClient | null = null;

/** Lien « mot de passe oublié » arrivé sur une autre page que le formulaire
 * (adresse de retour refusée par Supabase → page d'accueil) : on file vers
 * /reinitialiser-mot-de-passe avec les jetons, avant que le client ne les
 * consomme. Sinon la personne était connectée sans pouvoir changer son mot
 * de passe. */
function versReinitialisation(): boolean {
  try {
    const { pathname, search, hash } = window.location;
    if (pathname.startsWith("/reinitialiser-mot-de-passe")) return false;
    if (new URLSearchParams(hash.slice(1)).get("type") !== "recovery") return false;
    window.location.replace(`/reinitialiser-mot-de-passe/${search}${hash}`);
    return true;
  } catch {
    return false;
  }
}

/** Dernière erreur serveur (5xx) de l'authentification, telle que Supabase
 * l'a renvoyée. La bibliothèque la remplace par « {} » (erreur « réseau »),
 * alors qu'elle dit tout : « Error sending recovery email », « Database error
 * saving new user »… Lue par lib/auth-erreurs. */
export let derniereErreurServeurAuth: { code?: string; message?: string; at: number } | null = null;

const fetchAvecErreurs: typeof fetch = async (input, init) => {
  const res = await fetch(input, init);
  try {
    const adresse = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (res.status >= 500 && adresse.includes("/auth/v1/")) {
      const corps = await res.clone().json().catch(() => null);
      derniereErreurServeurAuth = {
        code: typeof corps?.error_code === "string" ? corps.error_code : typeof corps?.code === "string" ? corps.code : undefined,
        message: String(corps?.msg ?? corps?.message ?? corps?.error_description ?? corps?.error ?? `HTTP ${res.status}`).slice(0, 300),
        at: Date.now(),
      };
    }
  } catch {
    /* lecture best-effort */
  }
  return res;
};

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    const redirige = typeof window !== "undefined" && versReinitialisation();
    try {
      client = createClient(url, anon, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: !redirige,
        },
        global: { fetch: fetchAvecErreurs },
      });
    } catch {
      return null;
    }
  }
  return client;
}
