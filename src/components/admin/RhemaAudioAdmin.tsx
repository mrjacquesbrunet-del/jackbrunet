"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/community/useAuth";
import { isAdminEmail } from "@/lib/community";
import { getSupabase } from "@/lib/supabase";

/**
 * Console RHEMA Audio (/admin/rhema-audio) : ouverture des ventes, prix,
 * nombre de jours en ligne, et tous les codes d'accès (achats Stripe et
 * codes invités pour les donateurs et les amis testeurs).
 * Données : tables rhema_audio_codes et rhema_audio_reglages (RLS admin).
 */

type Code = {
  code: string;
  type: "achat" | "invite";
  email: string | null;
  nom: string | null;
  offre: "audio" | "pack";
  montant_eur: number | null;
  appareils: string[];
  max_appareils: number | null;
  actif: boolean;
  rembourse: boolean;
  cree_le: string;
  derniere_utilisation: string | null;
};
type Reglages = {
  ventes_ouvertes: boolean;
  jours_disponibles: number;
  prix_audio_cents: number;
  prix_pack_cents: number;
};

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function nouveauCode(prefixe?: string) {
  const b = crypto.getRandomValues(new Uint8Array(8));
  const s = Array.from(b, (x) => ALPHA[x % ALPHA.length]).join("");
  return prefixe ? `RHEMA-${prefixe}-${s.slice(0, 4)}` : `RHEMA-${s.slice(0, 4)}-${s.slice(4)}`;
}

const champ =
  "w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-[15px] text-cream placeholder:text-cream/35 focus:border-dawn-400/70 focus:outline-none";
const etiquette = "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-cream/50";
const carte = "rounded-3xl border border-white/[0.08] bg-white/[0.035] p-5";
const btnPrincipal =
  "inline-flex items-center justify-center gap-2 rounded-full bg-dawn-400 px-5 py-2.5 text-sm font-extrabold text-night-950 transition-opacity disabled:opacity-40";
const btnSecondaire =
  "inline-flex items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-cream/85 hover:bg-white/[0.06] disabled:opacity-40";

const eur = (c: number) => (c / 100).toFixed(2).replace(".", ",") + " €";
const date = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "jamais";

export function RhemaAudioAdmin() {
  const { ready, email } = useAuth();
  const admin = isAdminEmail(email);
  const [codes, setCodes] = useState<Code[] | null>(null);
  const [reg, setReg] = useState<Reglages | null>(null);
  const [prixA, setPrixA] = useState("14,90");
  const [prixP, setPrixP] = useState("17,90");
  const [jours, setJours] = useState("1");
  const [filtre, setFiltre] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [nomInvite, setNomInvite] = useState("");
  const [mailPerso, setMailPerso] = useState("");

  const informer = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(""), 4500);
  };

  const charger = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    const [c, r] = await Promise.all([
      sb.from("rhema_audio_codes").select("*").order("cree_le", { ascending: false }).limit(2000),
      sb.from("rhema_audio_reglages").select("*").eq("id", 1).maybeSingle(),
    ]);
    if (c.error) {
      setCodes([]);
      informer("Lecture impossible. As-tu lancé le SQL migration-rhema-audio.sql ?");
      return;
    }
    setCodes((c.data ?? []) as Code[]);
    if (r.data) {
      const d = r.data as Reglages;
      setReg(d);
      setPrixA((d.prix_audio_cents / 100).toFixed(2).replace(".", ","));
      setPrixP((d.prix_pack_cents / 100).toFixed(2).replace(".", ","));
      setJours(String(d.jours_disponibles));
    }
  }, []);

  useEffect(() => {
    if (admin) charger();
  }, [admin, charger]);

  async function majReglages(patch: Partial<Reglages>, ok: string) {
    setBusy(true);
    const { error } = (await getSupabase()
      ?.from("rhema_audio_reglages")
      .update({ ...patch, modifie_le: new Date().toISOString() })
      .eq("id", 1)) ?? { error: true };
    setBusy(false);
    if (error) return informer("Échec de l'enregistrement.");
    setReg((r) => (r ? { ...r, ...patch } : r));
    informer(ok);
  }

  async function enregistrerPrixEtJours() {
    const a = Math.round(Number(prixA.replace(",", ".")) * 100);
    const p = Math.round(Number(prixP.replace(",", ".")) * 100);
    const j = Math.round(Number(jours));
    if (!(a >= 100 && p >= 100)) return informer("Les prix doivent être d'au moins 1 €.");
    if (!(j >= 1 && j <= 365)) return informer("Le nombre de jours va de 1 à 365.");
    await majReglages({ prix_audio_cents: a, prix_pack_cents: p, jours_disponibles: j }, "Enregistré. C'est déjà en ligne.");
  }

  async function majCode(code: string, patch: Partial<Code>, ok: string) {
    const { error } = (await getSupabase()?.from("rhema_audio_codes").update(patch).eq("code", code)) ?? { error: true };
    if (error) return informer("Échec de la modification.");
    setCodes((l) => l?.map((c) => (c.code === code ? { ...c, ...patch } : c)) ?? l);
    informer(ok);
  }

  async function creer(type: "invite" | "achat") {
    const ligne: Record<string, unknown> & { code: string; email?: string } =
      type === "invite"
        ? { code: nouveauCode("AMIS"), type, nom: nomInvite.trim() || "Invités", offre: "pack", max_appareils: null }
        : { code: nouveauCode(), type, email: mailPerso.trim().toLowerCase(), nom: "Offert", offre: "pack", max_appareils: 3, montant_eur: 0 };
    if (type === "achat" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ligne.email ?? "")) return informer("Entre l'e-mail de la personne.");
    setBusy(true);
    const { error } = (await getSupabase()?.from("rhema_audio_codes").insert(ligne)) ?? { error: true };
    setBusy(false);
    if (error) return informer("Création impossible, réessaie.");
    setNomInvite("");
    setMailPerso("");
    informer(`Code créé : ${ligne.code}`);
    charger();
  }

  const copier = async (t: string) => {
    try {
      await navigator.clipboard.writeText(t);
      informer("Copié.");
    } catch {
      informer(t);
    }
  };

  const liste = useMemo(() => {
    const f = filtre.trim().toLowerCase();
    return (codes ?? []).filter((c) => !f || [c.code, c.email, c.nom].some((v) => (v ?? "").toLowerCase().includes(f)));
  }, [codes, filtre]);

  const stats = useMemo(() => {
    const achats = (codes ?? []).filter((c) => c.type === "achat" && (c.montant_eur ?? 0) > 0 && !c.rembourse);
    return { ventes: achats.length, total: achats.reduce((s, c) => s + Number(c.montant_eur ?? 0), 0) };
  }, [codes]);

  if (!ready) return <section className="container-x py-24 text-center text-cream/50">Chargement…</section>;
  if (!admin) {
    return (
      <section className="container-x py-24 text-center">
        <p className="font-display text-2xl font-extrabold">Page introuvable</p>
        <Link href="/" className="btn-primary mt-6 inline-flex">
          Retour à l&apos;accueil
        </Link>
      </section>
    );
  }

  return (
    <div className="keep-dark min-h-[100svh] bg-night-950 text-cream">
      <section className="sous-barre-app container-x max-w-3xl pb-28 pt-24 sm:pt-28">
        <Link href="/admin/" className="mb-5 inline-flex text-sm font-semibold text-cream/60 hover:text-cream">
          ‹ Espace admin
        </Link>
        <h1 className="font-display text-3xl font-extrabold">RHEMA Audio</h1>
        <p className="mt-1 text-sm text-cream/60">
          Page d&apos;écoute :{" "}
          <a href="https://jackbrunet.com/rhema-audio/" target="_blank" rel="noopener noreferrer" className="underline">
            jackbrunet.com/rhema-audio
          </a>{" "}
          · {stats.ventes} vente{stats.ventes > 1 ? "s" : ""} · {stats.total.toFixed(2).replace(".", ",")} €
        </p>
        {msg && <p className="mt-4 rounded-2xl border border-dawn-400/30 bg-dawn-400/10 px-4 py-2.5 text-sm text-dawn-200">{msg}</p>}

        {/* Ventes et réglages */}
        <div className={`${carte} mt-6`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-lg font-bold">Ventes {reg?.ventes_ouvertes ? "ouvertes" : "fermées"}</p>
              <p className="text-sm text-cream/55">
                {reg?.ventes_ouvertes
                  ? "Le paiement Stripe est actif sur la page."
                  : "Le bouton de paiement affiche « Bientôt disponible ». Les codes marchent toujours."}
              </p>
            </div>
            <button
              type="button"
              disabled={busy || !reg}
              className={reg?.ventes_ouvertes ? btnSecondaire : btnPrincipal}
              onClick={() =>
                majReglages(
                  { ventes_ouvertes: !reg?.ventes_ouvertes },
                  reg?.ventes_ouvertes ? "Ventes fermées." : "Ventes ouvertes : le paiement est actif.",
                )
              }
            >
              {reg?.ventes_ouvertes ? "Fermer les ventes" : "Ouvrir les ventes"}
            </button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <label>
              <span className={etiquette}>Prix livre audio (€)</span>
              <input className={champ} inputMode="decimal" value={prixA} onChange={(e) => setPrixA(e.target.value)} />
            </label>
            <label>
              <span className={etiquette}>Prix pack (€)</span>
              <input className={champ} inputMode="decimal" value={prixP} onChange={(e) => setPrixP(e.target.value)} />
            </label>
            <label>
              <span className={etiquette}>Jours en ligne</span>
              <input className={champ} inputMode="numeric" value={jours} onChange={(e) => setJours(e.target.value)} />
            </label>
          </div>
          <p className="mt-2 text-xs text-cream/45">
            « Jours en ligne » : les jours déjà déposés dans le stockage (jour-001.mp3, jour-002.mp3…). Passe à 365 quand
            tout est déposé.
          </p>
          <button type="button" className={`${btnPrincipal} mt-4`} disabled={busy} onClick={enregistrerPrixEtJours}>
            Enregistrer
          </button>
        </div>

        {/* Créer des codes */}
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className={carte}>
            <p className="font-display text-lg font-bold">Code invité</p>
            <p className="mt-1 text-sm text-cream/55">Sans limite d&apos;appareils : donateurs, amis testeurs, partenaires.</p>
            <input className={`${champ} mt-3`} placeholder="Nom (ex. Donateurs 2026)" value={nomInvite} onChange={(e) => setNomInvite(e.target.value)} />
            <button type="button" className={`${btnPrincipal} mt-3`} disabled={busy} onClick={() => creer("invite")}>
              Créer un code invité
            </button>
          </div>
          <div className={carte}>
            <p className="font-display text-lg font-bold">Offrir un accès</p>
            <p className="mt-1 text-sm text-cream/55">Un code personnel (3 appareils), pour une personne précise.</p>
            <input className={`${champ} mt-3`} type="email" placeholder="E-mail de la personne" value={mailPerso} onChange={(e) => setMailPerso(e.target.value)} />
            <button type="button" className={`${btnPrincipal} mt-3`} disabled={busy} onClick={() => creer("achat")}>
              Créer son code
            </button>
          </div>
        </div>

        {/* Liste des codes */}
        <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Codes ({codes?.length ?? "…"})</h2>
          <input className={`${champ} max-w-xs`} placeholder="Chercher un code, un e-mail…" value={filtre} onChange={(e) => setFiltre(e.target.value)} />
        </div>
        <ul className="mt-4 grid gap-3">
          {codes === null && <li className="text-sm text-cream/50">Chargement…</li>}
          {codes && liste.length === 0 && <li className="text-sm text-cream/50">Aucun code pour l&apos;instant.</li>}
          {liste.map((c) => (
            <li key={c.code} className={`${carte} ${!c.actif || c.rembourse ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <button type="button" onClick={() => copier(c.code)} className="font-mono text-[15px] font-bold tracking-wider hover:underline" title="Copier le code">
                    {c.code}
                  </button>
                  <p className="mt-0.5 truncate text-sm text-cream/60">
                    {c.type === "invite" ? `Invité · ${c.nom ?? ""}` : c.email ?? "sans e-mail"}
                    {c.type === "achat" && (c.montant_eur ?? 0) > 0 && ` · ${eur(Math.round(Number(c.montant_eur) * 100))}`}
                    {c.offre === "pack" && " · pack"}
                  </p>
                  <p className="mt-0.5 text-xs text-cream/45">
                    {c.appareils.length} appareil{c.appareils.length > 1 ? "s" : ""}
                    {c.max_appareils == null ? " · illimité" : ` sur ${c.max_appareils}`} · créé le {date(c.cree_le)} · dernière écoute{" "}
                    {date(c.derniere_utilisation)}
                    {c.rembourse && " · remboursé"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {c.appareils.length > 0 && (
                    <button type="button" className={btnSecondaire} onClick={() => majCode(c.code, { appareils: [] }, "Appareils libérés : le code peut être réactivé.")}>
                      Libérer les appareils
                    </button>
                  )}
                  <button
                    type="button"
                    className={btnSecondaire}
                    onClick={() => majCode(c.code, { actif: !c.actif }, c.actif ? "Code désactivé." : "Code réactivé.")}
                  >
                    {c.actif ? "Désactiver" : "Réactiver"}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
