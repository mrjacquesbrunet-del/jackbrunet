// ============================================================
//  Edge Function « rhema-audio » : tout le serveur de RHEMA Audio
//  (page jackbrunet.com/rhema-audio/).
//
//  - Paiement Stripe Checkout (Apple Pay, Google Pay, carte).
//  - Un code personnel par achat (RHEMA-XXXX-XXXX), 3 appareils max ;
//    codes « invité » sans limite (créés dans /admin/rhema-audio).
//  - E-mail d'accès envoyé par Brevo, avec le lien direct.
//  - Liens d'écoute temporaires vers les MP3 du stockage PRIVÉ :
//    jour-001.mp3 … jour-365.mp3, preface.mp3 et les mots du pasteur
//    mot-001.mp3, mot-007.mp3, mot-021.mp3, mot-040.mp3, mot-066.mp3,
//    mot-100.mp3, mot-183.mp3, mot-300.mp3, mot-365.mp3.
//  - Webhook Stripe (sécurité : le code est créé même si l'acheteur
//    ferme la page avant le retour sur le site) + remboursements.
//  - Connexion par e-mail (code à 6 chiffres envoyé par Brevo), Google ou
//    Apple : l'adresse prouvée donne le code d'achat qui lui est lié, ensuite
//    enregistré sur l'appareil (3 appareils max, comme avant). Les codes
//    RHEMA-XXXX-XXXX restent acceptés (cadeaux, invités).
//    Table rhema_audio_connexions requise (voir supabase/migration-rhema-audio-connexion.sql).
//  - Webhook Shopify (boutique.jackbrunet.com) : « Paiement de commande »
//    crée un code par exemplaire des produits RHEMA-AUDIO / RHEMA-PACK /
//    RHEMA-MAXI et l'envoie par e-mail ; « Création de remboursement »
//    désactive les codes remboursés. Même URL que la fonction.
//
//  Secrets Supabase requis (Edge Functions → Secrets) :
//    STRIPE_SECRET_KEY      (déjà en place pour les dons)
//    BREVO_API_KEY          (déjà en place)
//    RHEMA_WEBHOOK_SECRET   (whsec_… du webhook Stripe « rhema-audio »)
//    SHOPIFY_WEBHOOK_SECRET (clé de signature affichée sous la liste des
//                            webhooks : Shopify → Paramètres → Notifications)
//  Déploiement : nom « rhema-audio », « Verify JWT » DÉCOCHÉ.
// ============================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SITE = "https://jackbrunet.com";
const PAGE = `${SITE}/rhema-audio/`;
const FROM = { name: "Pasteur Jack Brunet", email: "contact@jackbrunet.com" };
const BUCKET = "rhema-audio";
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sans 0/O/1/I

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (d: unknown, status = 200) =>
  new Response(JSON.stringify(d), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

// ---------- outils

// Préface (piste n° 1000) et mots du pasteur (piste 1000 + jour) : en plus des 365 jours.
// L'appli ne les ouvre qu'une fois tous les jours précédents écoutés.
const MOTS = [1, 7, 21, 40, 66, 100, 183, 300, 365];
const pad3 = (n: number) => String(n).padStart(3, "0");
function cheminAudio(n: number, dispo: number): string | null {
  if (n === 1000) return "preface.mp3";
  if (n > 1000 && MOTS.includes(n - 1000) && n - 1000 <= Math.max(1, dispo)) return `mot-${pad3(n - 1000)}.mp3`;
  if (n >= 1 && n <= dispo) return `jour-${pad3(n)}.mp3`;
  return null;
}
// Quels fichiers bonus sont déjà déposés (pour afficher « bientôt disponible » sinon).
async function bonus(): Promise<number[]> {
  const { data } = await db.storage.from(BUCKET).list("", { limit: 1000 });
  const l: number[] = [];
  for (const f of data ?? []) {
    if (f.name === "preface.mp3") l.push(1000);
    const m = /^mot-(\d{3})\.mp3$/.exec(f.name);
    if (m && MOTS.includes(Number(m[1]))) l.push(1000 + Number(m[1]));
  }
  return l.sort((a, b) => a - b);
}
function nouveauCode(): string {
  const b = crypto.getRandomValues(new Uint8Array(8));
  const s = Array.from(b, (x) => ALPHA[x % ALPHA.length]).join("");
  return `RHEMA-${s.slice(0, 4)}-${s.slice(4)}`;
}
function normCode(v: unknown): string | null {
  let s = String(v ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (s.startsWith("RHEMA")) s = s.slice(5);
  return s.length === 8 ? `RHEMA-${s.slice(0, 4)}-${s.slice(4)}` : null;
}
const appareilValide = (v: unknown) => typeof v === "string" && /^[A-Za-z0-9-]{8,64}$/.test(v);
const emailValide = (v: unknown) => typeof v === "string" && /^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s]{2,}$/.test(v);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Reglages = { ventes_ouvertes: boolean; jours_disponibles: number; prix_audio_cents: number; prix_pack_cents: number };
async function reglages(): Promise<Reglages> {
  const { data } = await db.from("rhema_audio_reglages").select("*").eq("id", 1).maybeSingle();
  return {
    ventes_ouvertes: data?.ventes_ouvertes ?? false,
    jours_disponibles: data?.jours_disponibles ?? 1,
    prix_audio_cents: data?.prix_audio_cents ?? 1490,
    prix_pack_cents: data?.prix_pack_cents ?? 1790,
  };
}

async function stripe(chemin: string, params?: URLSearchParams) {
  const cle = Deno.env.get("STRIPE_SECRET_KEY");
  if (!cle) throw new Error("STRIPE_SECRET_KEY manquant");
  const r = await fetch(`https://api.stripe.com/v1/${chemin}`, {
    method: params ? "POST" : "GET",
    headers: { Authorization: `Bearer ${cle}`, ...(params ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body: params,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d?.error?.message ?? `Stripe ${r.status}`);
  return d;
}

// ---------- e-mail d'accès (Brevo)
async function envoyerMail(email: string, codes: { code: string; offre: string }[]) {
  const cle = Deno.env.get("BREVO_API_KEY");
  if (!cle || !codes.length) return false;
  const lien = `${PAGE}?code=${encodeURIComponent(codes[0].code)}`;
  const pack = codes.some((c) => c.offre === "pack");
  const liste = codes.map((c) => `<b style="letter-spacing:2px">${esc(c.code)}</b>`).join("<br>");
  const html =
    `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#111;background:#ffffff">` +
    `<p style="font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#777;margin:0 0 6px">RHEMA Audio</p>` +
    `<h1 style="font-size:24px;margin:0 0 14px">Ton accès RHEMA Audio est prêt</h1>` +
    `<p style="font-size:15px;line-height:1.6">Merci pour ton achat ! Tes 365 Rhéma t'attendent. Touche le bouton : ton premier Rhéma s'ouvre directement, sans compte et sans appli à installer.</p>` +
    `<p style="margin:26px 0"><a href="${esc(lien)}" style="background:#000;color:#f4f2ee;text-decoration:none;font-weight:bold;padding:15px 26px;border-radius:30px;display:inline-block">Écouter mon premier Rhéma</a></p>` +
    (codes.length > 1
      ? `<div style="border:1px solid #ddd;border-radius:14px;padding:14px 16px;font-size:14px;line-height:1.6">Tes ${codes.length} codes (un par exemplaire commandé) :<br>${liste}<br>` +
        `<span style="color:#666">Le bouton ci-dessus ouvre le premier. Pour offrir RHEMA, transmets simplement un autre code : la personne l'entre sur jackbrunet.com/rhema-audio (« J'ai déjà un code »). Chaque code fonctionne sur 3 appareils.</span></div>`
      : `<div style="border:1px solid #ddd;border-radius:14px;padding:14px 16px;font-size:14px;line-height:1.6">Ton code personnel :<br>${liste}<br>` +
        `<span style="color:#666">Il fonctionne sur 3 de tes appareils (téléphone, tablette, ordinateur). Garde-le précieusement, il est à toi seul.</span></div>`) +
    (pack ? `<p style="font-size:14px;line-height:1.6;margin-top:16px">Ton livre RHEMA en PDF est dans « Mon parcours », sur la page d'écoute.</p>` : "") +
    `<p style="font-size:13px;color:#777;margin-top:20px">Garde ce mail : le lien te ramène à tes Rhéma à tout moment. Une question, un témoignage ? Réponds simplement à ce mail.</p>` +
    `<p style="font-size:15px">Que Dieu te bénisse,<br>Pasteur Jack Brunet</p></div>`;
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": cle, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: FROM,
      replyTo: FROM,
      to: [{ email }],
      subject: "Ton accès RHEMA Audio est prêt",
      htmlContent: html,
      tags: ["rhema-audio"],
    }),
  });
  return r.ok;
}

// ---------- création du code à partir d'une session Stripe payée (idempotent)
// deno-lint-ignore no-explicit-any
async function accesDepuisSession(s: any): Promise<string | null> {
  if (s?.metadata?.source !== "rhema-audio" || s.payment_status !== "paid") return null;
  const deja = await db.from("rhema_audio_codes").select("code,email,offre,email_envoye").eq("stripe_session", s.id).maybeSingle();
  let ligne = deja.data;
  if (!ligne) {
    const email = String(s.customer_details?.email ?? s.customer_email ?? "").toLowerCase() || null;
    const offre = s.metadata?.offre === "pack" ? "pack" : "audio";
    for (let essai = 0; essai < 5 && !ligne; essai++) {
      const code = nouveauCode();
      const { error } = await db.from("rhema_audio_codes").insert({
        code, type: "achat", email, offre,
        montant_eur: Number(s.amount_total ?? 0) / 100,
        stripe_session: s.id,
        paiement: typeof s.payment_intent === "string" ? s.payment_intent : null,
        max_appareils: 3,
      });
      if (!error) ligne = { code, email, offre, email_envoye: false };
      else {
        // Course avec le webhook : la session a déjà son code.
        const re = await db.from("rhema_audio_codes").select("code,email,offre,email_envoye").eq("stripe_session", s.id).maybeSingle();
        if (re.data) ligne = re.data;
      }
    }
  }
  if (!ligne) throw new Error("création du code impossible");
  if (!ligne.email_envoye && ligne.email) {
    // On marque d'abord (évite un double envoi webhook + retour sur la page).
    const { data: pris } = await db.from("rhema_audio_codes").update({ email_envoye: true })
      .eq("code", ligne.code).eq("email_envoye", false).select("code");
    if (pris?.length && !(await envoyerMail(ligne.email, [{ code: ligne.code, offre: ligne.offre }]))) {
      await db.from("rhema_audio_codes").update({ email_envoye: false }).eq("code", ligne.code);
    }
  }
  return ligne.code;
}

// ---------- vérification d'un code + appareil
type Acces = { ok: true; code: string; type: string; offre: string; depuis: string; jours_disponibles: number } | { ok: false; erreur: string };
async function verifier(codeBrut: unknown, appareil: unknown, enregistrer: boolean): Promise<Acces> {
  const code = normCode(codeBrut);
  if (!code) return { ok: false, erreur: "format" };
  if (!appareilValide(appareil)) return { ok: false, erreur: "appareil" };
  const { data: c } = await db.from("rhema_audio_codes").select("*").eq("code", code).maybeSingle();
  if (!c) return { ok: false, erreur: "inconnu" };
  if (!c.actif) return { ok: false, erreur: "desactive" };
  if (c.rembourse) return { ok: false, erreur: "rembourse" };
  const liste: string[] = c.appareils ?? [];
  if (!liste.includes(appareil as string)) {
    if (!enregistrer) return { ok: false, erreur: "appareil-inconnu" };
    if (c.max_appareils != null && liste.length >= c.max_appareils) return { ok: false, erreur: "limite" };
    // Les codes invités ne gardent que les 500 derniers appareils (pas de limite d'usage).
    const nouvelle = [...liste, appareil as string].slice(-500);
    await db.from("rhema_audio_codes").update({ appareils: nouvelle, derniere_utilisation: new Date().toISOString() }).eq("code", code);
  } else {
    await db.from("rhema_audio_codes").update({ derniere_utilisation: new Date().toISOString() }).eq("code", code);
  }
  const r = await reglages();
  return { ok: true, code, type: c.type, offre: c.type === "invite" ? "pack" : c.offre, depuis: c.cree_le, jours_disponibles: r.jours_disponibles };
}

// ---------- connexion (e-mail + code à 6 chiffres, Google, Apple)
// Le code à 6 chiffres est créé ici et envoyé par Brevo (table rhema_audio_connexions,
// seulement son empreinte HMAC). Google et Apple passent par l'authentification Supabase.
const auth = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
async function empreinte(email: string, code: string): Promise<string> {
  const cle = await crypto.subtle.importKey("raw", enc.encode(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", cle, enc.encode(`rhema-connexion:${email}:${code}`)));
}
function codeSixChiffres(): string {
  const b = crypto.getRandomValues(new Uint32Array(1));
  return String(b[0] % 1000000).padStart(6, "0");
}
async function mailConnexion(email: string, code: string): Promise<boolean> {
  const cle = Deno.env.get("BREVO_API_KEY");
  if (!cle) return false;
  const html =
    `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#111;background:#ffffff">` +
    `<p style="font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#777;margin:0 0 6px">RHEMA Immersion</p>` +
    `<h1 style="font-size:24px;margin:0 0 14px">Ton code de connexion</h1>` +
    `<p style="font-size:15px;line-height:1.6">Entre ce code sur la page RHEMA pour retrouver tes 365 Rhéma :</p>` +
    `<p style="margin:22px 0;font-size:34px;font-weight:bold;letter-spacing:10px;color:#000">${code}</p>` +
    `<p style="font-size:14px;line-height:1.6;color:#555">Il est valable 10 minutes. Si tu n'as pas demandé ce code, ignore simplement ce message : personne ne peut se connecter sans lui.</p>` +
    `<p style="font-size:15px">Que Dieu te bénisse,<br>Pasteur Jack Brunet</p></div>`;
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": cle, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: FROM,
      replyTo: FROM,
      to: [{ email }],
      subject: `${code} · ton code de connexion RHEMA`,
      htmlContent: html,
      tags: ["rhema-connexion"],
    }),
  });
  return r.ok;
}
// Le code d'achat utilisé par une connexion. Un achat de plusieurs exemplaires a plusieurs codes
// (les autres sont à offrir) : d'abord celui déjà ouvert sur cet appareil, puis le pack (livre
// compris), puis un code déjà activé, puis le plus ancien. Jamais un code déjà plein.
async function codeDeLAdresse(email: string, appareil: unknown): Promise<string | null> {
  const { data } = await db.from("rhema_audio_codes").select("code,offre,appareils,max_appareils,cree_le")
    .eq("type", "achat").eq("actif", true).eq("rembourse", false).eq("email", email)
    .order("cree_le", { ascending: true }).limit(20);
  if (!data?.length) return null;
  const ici = data.find((c) => (c.appareils ?? []).includes(appareil as string));
  if (ici) return ici.code;
  const libres = data.filter((c) => c.max_appareils == null || (c.appareils ?? []).length < c.max_appareils);
  const choix = libres.length ? libres : data; // tous pleins : « limite » sera renvoyé
  const rang = (c: { offre: string; appareils: string[] | null }) => (c.offre === "pack" ? 0 : 2) + ((c.appareils ?? []).length ? 0 : 1);
  return [...choix].sort((x, y) => rang(x) - rang(y))[0].code;
}
async function accesParAdresse(email: string, appareil: unknown) {
  const code = await codeDeLAdresse(email, appareil);
  if (!code) return json({ erreur: "aucun-achat", email }, 404);
  const a = await verifier(code, appareil, true);
  return json(a.ok ? { ...a, email, bonus: await bonus() } : a, a.ok ? 200 : 403);
}

// ---------- signature du webhook Stripe
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
async function signatureValide(corps: string, entete: string, secret: string): Promise<boolean> {
  const morceaux = entete.split(",").map((p) => p.split("="));
  const t = morceaux.find(([k]) => k === "t")?.[1];
  const sigs = morceaux.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
  const cle = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const attendu = hex(await crypto.subtle.sign("HMAC", cle, enc.encode(`${t}.${corps}`)));
  return sigs.some((s) => s.length === attendu.length && [...s].every((c, i) => c === attendu[i]));
}

async function webhook(req: Request) {
  const secret = Deno.env.get("RHEMA_WEBHOOK_SECRET");
  if (!secret) return new Response("RHEMA_WEBHOOK_SECRET manquant", { status: 500 });
  const corps = await req.text();
  if (!(await signatureValide(corps, req.headers.get("stripe-signature") ?? "", secret))) {
    return new Response("signature invalide", { status: 400 });
  }
  // deno-lint-ignore no-explicit-any
  let ev: any;
  try { ev = JSON.parse(corps); } catch { return new Response("json invalide", { status: 400 }); }
  const o = ev?.data?.object ?? {};
  try {
    if (ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded") {
      await accesDepuisSession(o);
    } else if (ev.type === "charge.refunded" && o.refunded && o.payment_intent) {
      await db.from("rhema_audio_codes").update({ rembourse: true }).eq("paiement", o.payment_intent);
    }
    return new Response("ok");
  } catch (e) {
    return new Response(`erreur : ${(e as Error).message}`, { status: 500 }); // Stripe réessaiera
  }
}

// ---------- commandes de la boutique Shopify (boutique.jackbrunet.com)
// Un produit Shopify ouvre l'accès RHEMA Audio s'il porte l'un de ces SKU
// (Shopify → Produit → Inventaire → « SKU (unité de gestion des stocks) ») :
const SKU_SHOPIFY: Record<string, "audio" | "pack"> = {
  "RHEMA-AUDIO": "audio", // Livre audio seul
  "RHEMA-PACK": "pack",   // Pack numérique : livre audio + e-book (PDF dans « Mon parcours »)
  "RHEMA-MAXI": "pack",   // Maxi pack : livre papier (expédié par Shopify) + e-book + livre audio
};

async function hmacShopifyValide(corps: Uint8Array, entete: string, secret: string): Promise<boolean> {
  if (!entete) return false;
  const cle = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", cle, corps));
  const attendu = btoa(String.fromCharCode(...sig));
  return entete.length === attendu.length && [...entete].every((c, i) => c === attendu[i]);
}

// Commande payée : un code par exemplaire acheté (idempotent), puis un seul e-mail avec tous les codes.
// deno-lint-ignore no-explicit-any
async function commandeShopify(o: any) {
  const commande = String(o?.id ?? "");
  if (!/^\d+$/.test(commande)) return;
  const email = String(o.email ?? o.contact_email ?? o.customer?.email ?? "").trim().toLowerCase() || null;
  const paiement = `shopify:${commande}`;
  for (const l of o.line_items ?? []) {
    const offre = SKU_SHOPIFY[String(l?.sku ?? "").trim().toUpperCase()];
    if (!offre) continue;
    const n = Math.min(Math.max(1, Math.round(Number(l.quantity) || 1)), 20);
    for (let i = 1; i <= n; i++) {
      const ref = `${paiement}:${l.id}:${i}`;
      const deja = await db.from("rhema_audio_codes").select("code").eq("shopify_ref", ref).maybeSingle();
      if (deja.data) continue;
      for (let essai = 0; essai < 5; essai++) {
        const { error } = await db.from("rhema_audio_codes").insert({
          code: nouveauCode(), type: "achat", email, offre,
          nom: o.test ? "Boutique Shopify (test)" : "Boutique Shopify",
          montant_eur: Number(l.price ?? 0) || null,
          shopify_ref: ref, paiement, max_appareils: 3,
        });
        if (!error) break;
        // Course avec un renvoi de Shopify : cet exemplaire a déjà son code.
        const re = await db.from("rhema_audio_codes").select("code").eq("shopify_ref", ref).maybeSingle();
        if (re.data) break;
        if (essai === 4) throw new Error("création du code impossible");
      }
    }
  }
  if (!email) return;
  // On marque d'abord (évite un double envoi si Shopify renvoie la notification).
  const { data: pris } = await db.from("rhema_audio_codes").update({ email_envoye: true })
    .eq("paiement", paiement).eq("email_envoye", false).select("code,offre");
  if (pris?.length && !(await envoyerMail(email, pris))) {
    await db.from("rhema_audio_codes").update({ email_envoye: false }).in("code", pris.map((p) => p.code));
  }
}

// Remboursement : les codes des exemplaires remboursés sont désactivés.
// deno-lint-ignore no-explicit-any
async function remboursementShopify(r: any) {
  const commande = String(r?.order_id ?? "");
  if (!/^\d+$/.test(commande)) return;
  for (const rl of r.refund_line_items ?? []) {
    const ligne = String(rl?.line_item_id ?? rl?.line_item?.id ?? "");
    const n = Math.max(0, Math.round(Number(rl?.quantity) || 0));
    if (!/^\d+$/.test(ligne) || !n) continue;
    const { data } = await db.from("rhema_audio_codes").select("code")
      .like("shopify_ref", `shopify:${commande}:${ligne}:%`).eq("rembourse", false)
      .order("shopify_ref", { ascending: false }).limit(n);
    if (data?.length) await db.from("rhema_audio_codes").update({ rembourse: true }).in("code", data.map((d) => d.code));
  }
}

async function webhookShopify(req: Request) {
  const secret = Deno.env.get("SHOPIFY_WEBHOOK_SECRET");
  if (!secret) return new Response("SHOPIFY_WEBHOOK_SECRET manquant", { status: 500 });
  const brut = new Uint8Array(await req.arrayBuffer());
  if (!(await hmacShopifyValide(brut, req.headers.get("x-shopify-hmac-sha256") ?? "", secret))) {
    return new Response("signature invalide", { status: 401 });
  }
  // deno-lint-ignore no-explicit-any
  let o: any;
  try { o = JSON.parse(new TextDecoder().decode(brut)); } catch { return new Response("json invalide", { status: 400 }); }
  const sujet = req.headers.get("x-shopify-topic") ?? "";
  try {
    if (sujet === "orders/paid") await commandeShopify(o);
    else if (sujet === "refunds/create") await remboursementShopify(o);
    return new Response("ok");
  } catch (e) {
    return new Response(`erreur : ${(e as Error).message}`, { status: 500 }); // Shopify réessaiera
  }
}

// ---------- point d'entrée
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.headers.get("x-shopify-hmac-sha256")) return webhookShopify(req);
  if (req.headers.get("stripe-signature")) return webhook(req);
  if (req.method === "GET") {
    const r = await reglages();
    return json({ ok: true, stripe: Boolean(Deno.env.get("STRIPE_SECRET_KEY")), brevo: Boolean(Deno.env.get("BREVO_API_KEY")), webhook: Boolean(Deno.env.get("RHEMA_WEBHOOK_SECRET")), ...r });
  }

  // deno-lint-ignore no-explicit-any
  let b: any = {};
  try { b = await req.json(); } catch { return json({ erreur: "requête invalide" }, 400); }

  try {
    switch (b.action) {
      case "etat": {
        const r = await reglages();
        return json({ ventes_ouvertes: r.ventes_ouvertes, jours_disponibles: r.jours_disponibles, prix_audio: r.prix_audio_cents / 100, prix_pack: r.prix_pack_cents / 100 });
      }

      case "checkout": {
        const r = await reglages();
        if (!r.ventes_ouvertes) return json({ erreur: "ventes-fermees" }, 403);
        const offre = b.offre === "pack" ? "pack" : "audio";
        const p = new URLSearchParams();
        p.set("mode", "payment");
        p.set("line_items[0][quantity]", "1");
        p.set("line_items[0][price_data][currency]", "eur");
        p.set("line_items[0][price_data][unit_amount]", String(offre === "pack" ? r.prix_pack_cents : r.prix_audio_cents));
        p.set("line_items[0][price_data][product_data][name]", offre === "pack" ? "RHEMA Audio · Pack (365 Rhéma + livre PDF)" : "RHEMA Audio · 365 Rhéma");
        p.set("line_items[0][price_data][product_data][description]", "365 révélations bibliques à écouter chaque matin, par Jack Brunet. Accès à vie, sans abonnement.");
        p.set("submit_type", "pay");
        p.set("success_url", `${PAGE}?session={CHECKOUT_SESSION_ID}`);
        p.set("cancel_url", `${PAGE}?annule=1`);
        p.set("locale", "fr");
        p.set("metadata[source]", "rhema-audio");
        p.set("metadata[offre]", offre);
        p.set("payment_intent_data[metadata][source]", "rhema-audio");
        p.set("payment_intent_data[metadata][offre]", offre);
        p.set("custom_text[submit][message]", "Contenu numérique : en payant, tu demandes l'accès immédiat à RHEMA Audio et tu reconnais perdre ton droit de rétractation (art. L221-28 du Code de la consommation).");
        const s = await stripe("checkout/sessions", p);
        return json({ url: s.url });
      }

      case "session": {
        const id = String(b.session_id ?? "");
        if (!/^cs_[A-Za-z0-9_]{10,200}$/.test(id)) return json({ erreur: "session" }, 400);
        const s = await stripe(`checkout/sessions/${id}`);
        const code = await accesDepuisSession(s);
        if (!code) return json({ erreur: "non-paye" }, 402);
        const a = await verifier(code, b.appareil, true);
        return json(a.ok ? { ...a, email: s.customer_details?.email ?? null, bonus: await bonus() } : a, a.ok ? 200 : 403);
      }

      case "activer": {
        const a = await verifier(b.code, b.appareil, true);
        return json(a.ok ? { ...a, bonus: await bonus() } : a, a.ok ? 200 : 403);
      }

      case "audio": {
        const a = await verifier(b.code, b.appareil, false);
        if (!a.ok) return json(a, 403);
        const jour = Math.round(Number(b.jour));
        const chemin = cheminAudio(jour, a.jours_disponibles);
        if (!chemin) return json({ erreur: "jour-indisponible" }, 404);
        const { data, error } = await db.storage.from(BUCKET).createSignedUrl(chemin, 6 * 3600);
        if (error || !data?.signedUrl) return json({ erreur: "fichier-absent" }, 404);
        return json({ url: data.signedUrl, jour });
      }

      case "livre": {
        const a = await verifier(b.code, b.appareil, false);
        if (!a.ok) return json(a, 403);
        if (a.offre !== "pack") return json({ erreur: "offre" }, 403);
        const { data, error } = await db.storage.from(BUCKET).createSignedUrl("livre-rhema.pdf", 24 * 3600, { download: "RHEMA-Jack-Brunet.pdf" });
        if (error || !data?.signedUrl) return json({ erreur: "fichier-absent" }, 404);
        return json({ url: data.signedUrl });
      }

      case "connexion-code": {
        // Envoie un code à 6 chiffres (10 minutes, 5 essais). Au plus un envoi toutes les 30 s
        // et 5 par heure pour une même adresse.
        const email = String(b.email ?? "").trim().toLowerCase();
        if (!emailValide(email)) return json({ erreur: "email" }, 400);
        const maintenant = Date.now();
        const { data: avant } = await db.from("rhema_audio_connexions").select("*").eq("email", email).maybeSingle();
        let envois = 1;
        let fenetre = new Date(maintenant).toISOString();
        if (avant) {
          if (maintenant - Date.parse(avant.envoye_le) < 30_000) return json({ erreur: "attente" }, 429);
          if (maintenant - Date.parse(avant.fenetre_le) < 3600_000) {
            if (avant.envois >= 5) return json({ erreur: "trop-envois" }, 429);
            envois = avant.envois + 1;
            fenetre = avant.fenetre_le;
          }
        }
        const code = codeSixChiffres();
        const { error } = await db.from("rhema_audio_connexions").upsert({
          email, code_hash: await empreinte(email, code), essais: 0, envois, fenetre_le: fenetre,
          envoye_le: new Date(maintenant).toISOString(), expire_le: new Date(maintenant + 10 * 60_000).toISOString(),
        });
        if (error) return json({ erreur: "envoi" }, 500);
        if (!(await mailConnexion(email, code))) return json({ erreur: "envoi" }, 502);
        return json({ ok: true });
      }

      case "connexion-verifier": {
        const email = String(b.email ?? "").trim().toLowerCase();
        const saisi = String(b.jeton ?? "").replace(/\D/g, "");
        if (!emailValide(email) || saisi.length !== 6) return json({ erreur: "code-connexion" }, 400);
        const { data: c } = await db.from("rhema_audio_connexions").select("*").eq("email", email).maybeSingle();
        if (!c || Date.parse(c.expire_le) < Date.now()) return json({ erreur: "code-expire" }, 403);
        if (c.essais >= 5) return json({ erreur: "trop-essais" }, 403);
        const attendu = await empreinte(email, saisi);
        const egal = attendu.length === c.code_hash.length && [...attendu].reduce((d, x, i) => d | (x.charCodeAt(0) ^ c.code_hash.charCodeAt(i)), 0) === 0;
        if (!egal) {
          await db.from("rhema_audio_connexions").update({ essais: c.essais + 1 }).eq("email", email);
          return json({ erreur: c.essais + 1 >= 5 ? "trop-essais" : "code-connexion" }, 403);
        }
        // Code bon : il ne resservira pas (le compteur d'envois de l'heure est gardé).
        await db.from("rhema_audio_connexions").update({ code_hash: "", expire_le: new Date(0).toISOString() }).eq("email", email);
        return accesParAdresse(email, b.appareil);
      }

      case "connexion-jeton": {
        // Retour de « Continuer avec Google / Apple » : on ne croit que l'adresse prouvée par Google ou Apple
        // (jamais celle d'un compte créé avec un mot de passe, qui n'est pas forcément vérifiée).
        const jeton = String(b.jeton ?? "");
        if (jeton.length < 20 || jeton.length > 5000) return json({ erreur: "session" }, 400);
        const { data, error } = await auth().auth.getUser(jeton);
        if (error || !data?.user) return json({ erreur: "session" }, 403);
        const adresses = (data.user.identities ?? [])
          .filter((i) => i.provider === "google" || i.provider === "apple")
          .map((i) => String((i.identity_data as Record<string, unknown> | undefined)?.email ?? "").trim().toLowerCase())
          .filter((e) => emailValide(e));
        if (!adresses.length) return json({ erreur: "session" }, 403);
        for (const e of adresses) if (await codeDeLAdresse(e, b.appareil)) return accesParAdresse(e, b.appareil);
        return json({ erreur: "aucun-achat", email: adresses[0] }, 404);
      }

      case "retrouver": {
        // Réponse identique que l'e-mail existe ou non (rien n'est révélé).
        const email = String(b.email ?? "").trim().toLowerCase();
        if (!emailValide(email)) return json({ erreur: "email" }, 400);
        const { data } = await db.from("rhema_audio_codes").select("code,offre")
          .eq("type", "achat").eq("actif", true).eq("rembourse", false).eq("email", email).limit(5);
        if (data?.length) await envoyerMail(email, data);
        return json({ ok: true });
      }

      default:
        return json({ erreur: "action inconnue" }, 400);
    }
  } catch (e) {
    return json({ erreur: (e as Error).message }, 500);
  }
});
