"use client";

import { useEffect, useState } from "react";
import {
  signInEmailPassword,
  signUpEmailPassword,
  sendPasswordReset,
  normaliserEmail,
  verifierCodeReinitialisation,
  updatePassword,
  serviceIndisponible,
  motDePasseRefuse,
  CLE_ERREUR_REINIT,
  MSG_SERVICE_INDISPONIBLE,
} from "@/lib/community";
import { submitToBrevo } from "@/lib/brevo";
import { newsletterEndpointForSource } from "@/config/brevo";
import { SocialAuthButtons } from "@/components/community/SocialAuthButtons";
import { openNotifRoute } from "@/lib/notif-route";
import { siteConfig } from "@/config/site";
import {
  codeErreurAuth,
  compteExistant,
  envoiEmailEnPanne,
  erreurBaseInscription,
  journaliserErreurAuth,
  limiteEmails,
} from "@/lib/auth-erreurs";

/** Message + code technique (que le membre peut transmettre à Jack). */
function avecCode(texte: string, err: unknown): string {
  return `${texte} (code : ${codeErreurAuth(err)})`;
}

const MSG_EMAILS_EN_PANNE =
  "L'envoi des e-mails est momentanément en panne de notre côté. On s'en occupe : réessaie dans quelques heures, ou écris-nous.";

/**
 * Connexion / inscription par e-mail + mot de passe, 100 % dans l'application
 * (aucun navigateur), conforme aux règles App Store 4.0 / 4.8.
 * Utilisé dans l'app native ; sur le web on garde aussi Google/Apple.
 */
export function EmailPasswordAuth({
  onSuccess,
  initialMode = "signin",
  tone = "light",
}: {
  onSuccess?: () => void;
  initialMode?: "signin" | "signup";
  tone?: "light" | "dark";
}) {
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const dark = tone === "dark";
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [voir, setVoir] = useState(false);
  const [aConfirmer, setAConfirmer] = useState(false);
  // Réinitialisation dans l'app : code reçu par e-mail + nouveau mot de passe.
  const [code, setCode] = useState("");
  const [nouveau, setNouveau] = useState("");
    const [renvoiDans, setRenvoiDans] = useState(0);

  useEffect(() => {
    if (renvoiDans <= 0) return;
    const t = setTimeout(() => setRenvoiDans((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [renvoiDans]);

  async function handleForgot() {
    setError("");
    const adresse = normaliserEmail(email);
    setEmail(adresse);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresse)) {
      setError("Entre d'abord ton adresse e-mail, puis touche « Mot de passe oublié ».");
      return;
    }
    setBusy(true);
    try {
      // Supabase ne dit jamais si l'adresse existe : une erreur ici est un vrai
      // problème d'envoi, qu'on affiche (avant, on annonçait un e-mail qui
      // ne partait pas).
      await sendPasswordReset(adresse);
      setResetSent(true);
      setRenvoiDans(60);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      journaliserErreurAuth("oubli", err, adresse);
      if (serviceIndisponible(msg)) {
        setError(MSG_SERVICE_INDISPONIBLE);
      } else if (limiteEmails(err)) {
        setError(avecCode("Trop d'e-mails ont été demandés. Patiente quelques minutes, puis réessaie.", err));
      } else if (/network|fetch/i.test(msg)) {
        setError("Pas de connexion internet. Vérifie ton réseau et réessaie.");
      } else if (envoiEmailEnPanne(err)) {
        setError(avecCode(MSG_EMAILS_EN_PANNE, err));
      } else {
        setError(avecCode("L'e-mail n'a pas pu être envoyé pour le moment. Réessaie dans quelques minutes.", err));
      }
    } finally {
      setBusy(false);
    }
  }

  async function validerCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const c = code.replace(/\s+/g, "");
    if (!/^\d{6,10}$/.test(c)) {
      setError("Entre le code à chiffres reçu par e-mail.");
      return;
    }
    if (nouveau.length < 6) {
      setError("Le mot de passe doit faire au moins 6 caractères.");
      return;
    }
    setBusy(true);
    let codeAccepte = false;
    try {
      await verifierCodeReinitialisation(email, c);
      codeAccepte = true;
      await updatePassword(nouveau);
      onSuccess?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      journaliserErreurAuth(codeAccepte ? "nouveau_mdp" : "code", err, email);
      let texte = avecCode("Une erreur est survenue. Réessaie.", err);
      if (serviceIndisponible(msg)) texte = MSG_SERVICE_INDISPONIBLE;
      else if (motDePasseRefuse(msg)) texte = motDePasseRefuse(msg)!;
      else if (!codeAccepte && /expired|invalid|otp|token/i.test(msg)) {
        texte = "Code incorrect ou expiré. Vérifie-le, ou demande un nouvel e-mail.";
      } else if (/network|fetch/i.test(msg)) texte = "Pas de connexion internet. Vérifie ton réseau et réessaie.";
      setError(texte);
      // Le code est accepté : la personne est connectée et l'écran de
      // connexion se ferme. Le code ne sert qu'une fois, donc on l'emmène sur
      // « Nouveau mot de passe » (session déjà ouverte) avec la raison du refus.
      if (codeAccepte) {
        try {
          sessionStorage.setItem(CLE_ERREUR_REINIT, texte);
        } catch {
          /* stockage indisponible */
        }
        openNotifRoute("/reinitialiser-mot-de-passe/");
      }
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "signup" &&!firstName.trim()) {
      setError("Indique ton prénom.");
      return;
    }
    const adresse = normaliserEmail(email);
    if (adresse !== email) setEmail(adresse);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresse)) {
      setError("Entre une adresse e-mail valide.");
      return;
    }
    if (password.length < 6) {
      setError("Le mot de passe doit faire au moins 6 caractères.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (mode === "signup") {
        const res = await signUpEmailPassword(adresse, password, firstName.trim());
        // Récupération du contact dans Brevo (liste « membres »): e-mail + prénom.
        // no-cors, best-effort: n'empêche jamais l'inscription.
        try {
          const endpoint = newsletterEndpointForSource("app-membre");
          if (endpoint) {
            await submitToBrevo(endpoint, { EMAIL: adresse, PRENOM: firstName.trim() });
          }
        } catch {
          /* la collecte Brevo n'est pas bloquante */
        }
        // Confirmation d'e-mail activée côté Supabase : pas encore de session.
        if (!res.session) {
          setAConfirmer(true);
          return;
        }
      } else {
        await signInEmailPassword(adresse, password);
      }
      onSuccess?.();
    } catch (err) {
      const msg = err instanceof Error? err.message: String(err);
      journaliserErreurAuth(mode === "signup" ? "inscription" : "connexion", err, adresse);
      if (serviceIndisponible(msg)) {
        setError(MSG_SERVICE_INDISPONIBLE);
      } else if (compteExistant(err)) {
        // On bascule sur la connexion : l'adresse est gardée, il reste le mot
        // de passe (ou « Mot de passe oublié »).
        setMode("signin");
        setPassword("");
        setError(
          "Tu as déjà un compte avec cet e-mail. Connecte-toi avec ton mot de passe, ou touche « Mot de passe oublié ». Si tu t'étais inscrit(e) avec Apple ou Google, utilise le bouton correspondant.",
        );
      } else if (/invalid login credentials/i.test(msg)) {
        setError(
          "E-mail ou mot de passe incorrect. Si tu t'étais inscrit(e) avec Apple, Google ou un lien reçu par e-mail, tu n'as pas encore de mot de passe : utilise les boutons du haut, ou « Mot de passe oublié » pour en créer un.",
        );
      } else if (/not confirmed/i.test(msg)) {
        setError("Confirme d'abord ton adresse : ouvre le lien reçu par e-mail (pense aux indésirables).");
      } else if (limiteEmails(err)) {
        setError(avecCode("Trop de tentatives d'affilée. Patiente quelques minutes, puis réessaie.", err));
      } else if (motDePasseRefuse(msg)) {
        setError(motDePasseRefuse(msg)!);
      } else if (/password should|weak password/i.test(msg)) {
        setError("Ce mot de passe est trop simple. Choisis-en un plus long, avec des chiffres.");
      } else if (/network|fetch/i.test(msg)) {
        setError("Pas de connexion internet. Vérifie ton réseau et réessaie.");
      } else if (mode === "signup" && envoiEmailEnPanne(err) && !erreurBaseInscription(err)) {
        setError(avecCode(MSG_EMAILS_EN_PANNE, err));
      } else if (erreurBaseInscription(err)) {
        setError(avecCode("La création du compte a échoué de notre côté. On s'en occupe : réessaie un peu plus tard.", err));
      } else {
        setError(avecCode("Une erreur est survenue. Réessaie.", err));
      }
    } finally {
      setBusy(false);
    }
  }

  const oeil = (
    <button
      type="button"
      onClick={() => setVoir(!voir)}
      aria-label={voir ? "Masquer le mot de passe" : "Afficher le mot de passe"}
      className={`absolute inset-y-0 right-0 grid w-12 place-items-center ${dark ? "text-cream/70" : "text-night-900/55"}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth={1.9}>
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="3" />
        {voir ? null : <path d="M4 4l16 16" strokeLinecap="round" />}
      </svg>
    </button>
  );

  if (aConfirmer) {
    return (
      <div className={`rounded-2xl border p-5 text-center text-sm ${dark ? "border-dawn-400/30 bg-dawn-400/10 text-cream" : "border-spirit-600/30 bg-spirit-500/10 text-night-900"}`}>
        <p className="font-bold">Plus qu'une étape</p>
        <p className="mt-1.5">
          Un e-mail de confirmation vient d'être envoyé à <strong>{email}</strong>. Ouvre-le et touche le lien,
          puis reviens ici pour te connecter. Pense à regarder dans les indésirables.
        </p>
        <button
          type="button"
          onClick={() => {
            setAConfirmer(false);
            setMode("signin");
          }}
          className="btn-primary mt-4 w-full justify-center"
        >
          Me connecter
        </button>
      </div>
    );
  }

  if (resetSent) {
    const sous = dark ? "text-cream/65" : "text-night-900/60";
    return (
      <form onSubmit={validerCode} className="space-y-3">
        <div className={`rounded-2xl border p-4 text-sm ${dark ? "border-dawn-400/30 bg-dawn-400/10 text-cream" : "border-spirit-600/30 bg-spirit-500/10 text-night-900"}`}>
          <p className="font-bold">E-mail envoyé</p>
          <p className="mt-1">{`Si un compte existe avec ${email}, tu viens de recevoir un e-mail (pense aux indésirables). Entre ici le code qu'il contient et choisis ton nouveau mot de passe, ou touche simplement le lien de l'e-mail.`}</p>
        </div>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Code reçu par e-mail"
          className="field w-full text-center tracking-[0.3em] placeholder:tracking-normal"
        />
        <div className="relative">
          <input
            type={voir ? "text" : "password"}
            autoComplete="new-password"
            value={nouveau}
            onChange={(e) => setNouveau(e.target.value)}
            placeholder="Nouveau mot de passe"
            className="field w-full pr-12"
          />
          {oeil}
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full justify-center">
          {busy ? "…" : "Changer mon mot de passe"}
        </button>
        {error ? <p className="field-error text-center">{error}</p> : null}
        <details className={`rounded-2xl px-1 text-xs ${sous}`}>
          <summary className="cursor-pointer py-1 text-center font-semibold underline underline-offset-2">
            Je ne reçois pas l&apos;e-mail
          </summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Attends 2 minutes, puis regarde dans les indésirables (spam) et l&apos;onglet Promotions.</li>
            <li>Vérifie l&apos;adresse : {email}</li>
            <li>
              Si tu t&apos;étais inscrit(e) avec Apple ou Google, ton compte n&apos;a pas de mot de passe : reviens en
              arrière et utilise le bouton Apple ou Google.
            </li>
            <li>
              Toujours rien ? Écris-nous à{" "}
              <a href={`mailto:${siteConfig.contactEmail}`} className="underline underline-offset-2">
                {siteConfig.contactEmail}
              </a>
              , on t&apos;aide.
            </li>
          </ul>
        </details>
        <div className={`flex items-center justify-between gap-3 pt-1 text-sm ${sous}`}>
          <button
            type="button"
            onClick={() => {
              setResetSent(false);
              setError("");
              setCode("");
            }}
            className="underline underline-offset-2"
          >
            Retour à la connexion
          </button>
          <button
            type="button"
            onClick={handleForgot}
            disabled={busy || renvoiDans > 0}
            className="underline underline-offset-2 disabled:no-underline disabled:opacity-60"
          >
            {renvoiDans > 0 ? `Renvoyer l'e-mail (${renvoiDans} s)` : "Renvoyer l'e-mail"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <SocialAuthButtons tone={tone} onSuccess={onSuccess} />
      {mode === "signup"? (
        <input
          type="text"
          autoComplete="given-name"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          placeholder="Ton prénom"
          className="field w-full"
        />
      ): null}
      <input
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Ton adresse e-mail"
        className="field w-full"
      />
      <div className="relative">
        <input
          type={voir ? "text" : "password"}
          autoComplete={mode === "signup"? "new-password": "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={mode === "signup" ? "Choisis un mot de passe (6 caractères min.)" : "Ton mot de passe"}
          className="field w-full pr-12"
        />
        {oeil}
      </div>
      <button type="submit" disabled={busy} className="btn-primary w-full justify-center">
        {busy? "…": mode === "signup"? "Créer mon compte": "Se connecter"}
      </button>
      {mode === "signup" ? (
        <p className={`text-center text-xs ${dark ? "text-cream/50" : "text-night-900/50"}`}>
          En créant un compte, tu acceptes notre{" "}
          <a
            href="https://jackbrunet.com/confidentialite"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            politique de confidentialité
          </a>
          .
        </p>
      ) : null}
      {error? <p className="field-error text-center">{error}</p>: null}

      {/* Mot de passe oublié — uniquement à la connexion */}
      {mode === "signin"? (
        resetSent? null : (
          <div className="text-center">
            <button
              type="button"
              onClick={handleForgot}
              disabled={busy}
              className={`text-sm underline underline-offset-2 ${
                dark? "text-cream/70 hover:text-cream": "text-night-900/55 hover:text-night-900"
              }`}
            >
              Mot de passe oublié ?
            </button>
          </div>
        )
      ): null}

      {/* Bascule connexion/inscription, rendue bien visible (bouton encadré) */}
      <div className="pt-1 text-center">
        <p className={`text-sm ${dark? "text-cream/60": "text-night-900/55"}`}>
          {mode === "signin"? "Pas encore de compte ?": "Tu as déjà un compte ?"}
        </p>
        <button
          type="button"
          onClick={() => {
            setMode((m) => (m === "signin"? "signup": "signin"));
            setError("");
          }}
          className={`mt-2 inline-flex w-full items-center justify-center rounded-full border px-5 py-2.5 text-sm font-bold transition-colors ${
            dark
? "border-dawn-400/60 text-dawn-300 hover:bg-dawn-400/10"
: "border-spirit-600/40 text-spirit-700 hover:bg-spirit-500/10"
          }`}
        >
          {mode === "signin"? "Créer un compte gratuit": "Me connecter"}
        </button>
      </div>
    </form>
  );
}
