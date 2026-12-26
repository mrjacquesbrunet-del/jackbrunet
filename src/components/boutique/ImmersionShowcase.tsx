"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Capacitor } from "@capacitor/core";
import { AppGratuite } from "@/components/boutique/AppGratuite";
import { asset } from "@/lib/asset";
import { IMMERSION_SHOPIFY, lienImmersion } from "@/config/stripe";
import {
  DISPONIBILITE,
  FIN_INVITATION_1ER_JANVIER,
  FIN_LANCEMENT,
  FIN_LANCEMENT_TEXTE,
  PRIX_IMMERSION,
  TEMOIGNAGES_IMMERSION,
  enLancement,
  euros,
  parJour,
  prixActuel,
} from "@/config/immersion";

/**
 * Vitrine RHEMA Immersion, à l'identité du lecteur RHEMA Audio : noir pur,
 * blanc, et pour seul accent la lumière ivoire de l'orbe (halos doux, jamais
 * colorés). Pas de vert « lime » du site dans le corps de la page ; l'en-tête
 * et le pied de page restent ceux du site (l'en-tête passe en clair tant
 * qu'on est en haut de page, cf. globals.css « page-immersion »).
 * Au centre, le simulateur : le vrai lecteur du jour 1
 * (public/rhema-audio/index.html) dans un cadre de téléphone sur ordinateur et
 * tablette, en plein écran sur téléphone.
 * Les achats passent par la boutique Shopify (trois produits).
 * Argumentaire : uniquement des faits vrais (pas de faux avis, de chiffres
 * inventés ni de fausse urgence).
 */

/** Le lecteur, en mode « boutique » : ses boutons d'achat mènent aux fiches Shopify. */
const LECTEUR = "/rhema-audio/index.html";
const SIMULATEUR = `${LECTEUR}?embed=1&boutique=1`;
const PLEIN_ECRAN = `${LECTEUR}?boutique=1`;
/** L'essai en plein écran (téléphone) : « #essai » fait pulser le bouton d'entrée du lecteur. */
const ESSAI_PLEIN_ECRAN = `${LECTEUR}?boutique=1#essai`;
/** Ce que le lecteur mémorise quand l'essai a vraiment démarré (« commence ») ou s'est terminé (« fini »). */
const CLE_ESSAI = "rhema.essai";
const SOUS_TITRE_ESSAI = "Le jour 1 offert · 5 min · sans inscription";

/**
 * Prix affichés : tout vient de src/config/immersion.ts (offre de lancement,
 * prix normaux). Ce sont aussi ceux des fiches Shopify : à garder identiques.
 */
const P_AUDIO = prixActuel(PRIX_IMMERSION.livreAudio);
const P_PACK = prixActuel(PRIX_IMMERSION.packNumerique);
const P_MAXI = prixActuel(PRIX_IMMERSION.maxiPack);
const PRIX_AUDIO = P_AUDIO != null ? euros(P_AUDIO) : null;
const PRIX_PACK = P_PACK != null ? euros(P_PACK) : null;
const PRIX_MAXI = P_MAXI != null ? euros(P_MAXI) : null;
const PRIX_AUDIO_X2 = P_AUDIO != null ? euros(P_AUDIO * 2) : null;
const PRIX_PACK_X2 = P_PACK != null ? euros(P_PACK * 2) : null;
/** Le plus petit prix affiché, pour « Commander · dès … ». */
const PRIX_DES = (() => {
  const l = [P_AUDIO, P_PACK, P_MAXI].filter((v): v is number => v != null);
  return l.length ? euros(Math.min(...l)) : null;
})();
const COMMANDER = PRIX_DES ? `Commander · dès ${PRIX_DES}` : "Commander";
/** Prix du livre audio ramené à la journée (« à peine 4 centimes par jour » à 14,90 €). */
const PAR_JOUR = P_AUDIO != null ? parJour(P_AUDIO) : null;
/**
 * Offre de lancement : on annonce le prix à venir, sans jamais le barrer ni
 * afficher de remise en % (il n'a jamais été pratiqué). null hors lancement.
 */
const LANCEMENT_AUDIO = enLancement(PRIX_IMMERSION.livreAudio);
const PRIX_APRES = LANCEMENT_AUDIO ? euros(PRIX_IMMERSION.livreAudio.normal as number) : null;
const MENTION_LANCEMENT = PRIX_APRES
  ? `Prix de lancement jusqu'au ${FIN_LANCEMENT_TEXTE} : ${PRIX_AUDIO} · puis ${PRIX_APRES}`
  : null;
/** « Prix de lancement jusqu'au 7 janvier » (null hors lancement). */
const LANCEMENT_JUSQUAU = LANCEMENT_AUDIO ? `Prix de lancement jusqu'au ${FIN_LANCEMENT_TEXTE}` : null;
/**
 * Ouverture anticipée : on commence dès l'achat, les jours suivants
 * s'ajoutent chaque semaine (365 jours au plus tard fin janvier 2027, cf. CGV).
 */
const CONTACT = "contact@jackbrunet.com";

/** Boutons de la page, à la manière du lecteur : pilule blanche, ou contour blanc. */
const BTN_PLEIN =
  "inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-black transition-all duration-300 hover:scale-[1.03] hover:bg-[#f4f2ee] active:scale-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-black";
const BTN_CONTOUR =
  "inline-flex items-center justify-center gap-2 rounded-full border border-white/70 px-6 py-3 text-sm font-semibold text-white transition-all duration-300 hover:border-white hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80";
/** Deuxième ligne des titres : la lumière ivoire de l'orbe, sans couleur. */
const IVOIRE = "bg-gradient-to-r from-white via-[#f4efe6] to-[#bdb5a6] bg-clip-text text-transparent";
/** Lueur de l'orbe, en fond. */
const LUEUR = "radial-gradient(circle, rgba(255,248,236,0.09), rgba(255,244,228,0.03) 45%, transparent 70%)";

/* ------------------------------------------------------------------ */
/* Petits éléments communs                                             */
/* ------------------------------------------------------------------ */
function FadeUp({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Étiquette de section en capitales espacées, comme dans le lecteur. */
function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="pl-[0.42em] text-[11px] font-semibold uppercase tracking-[0.42em] text-cream/65">
      {children}
    </p>
  );
}

/** Halo ivoire décoratif (position et taille passées en classes). */
function Lueur({ className }: { className: string }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute rounded-full ${className}`}
      style={{ background: LUEUR }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Fin du prix de lancement : compte à rebours honnête (date réelle)   */
/* ------------------------------------------------------------------ */
/**
 * Heure actuelle, côté navigateur seulement : null au premier rendu (page
 * statique, pas d'écart d'hydratation), puis rafraîchie toutes les 30 s.
 */
function useMaintenant(): number | null {
  const [t, setT] = useState<number | null>(null);
  useEffect(() => {
    setT(Date.now());
    const id = window.setInterval(() => setT(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return t;
}

/** Temps restant avant la fin du prix de lancement (ms), ou null s'il n'y a rien à afficher. */
function useResteLancement(): number | null {
  const t = useMaintenant();
  if (!LANCEMENT_AUDIO || t == null) return null;
  const reste = FIN_LANCEMENT.getTime() - t;
  return reste > 0 ? reste : null;
}

const deux = (n: number) => String(n).padStart(2, "0");

/** 11 j 05 h 32 min ; sous un jour : 05 h 32 min ; sous une heure : 32 min. */
function dureeTexte(ms: number, minutes = true): string {
  const totalMin = Math.max(1, Math.ceil(ms / 60_000));
  const j = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  if (j > 0) return minutes ? `${j} j ${deux(h)} h ${deux(m)} min` : `${j} j ${deux(h)} h`;
  if (h > 0) return `${deux(h)} h ${deux(m)} min`;
  return `${m} min`;
}

/**
 * « Fin du prix de lancement dans 11 j 05 h 32 min ». Rien tant que la page
 * n'est pas montée, après l'échéance, ou hors lancement. Aucune animation.
 */
function CompteARebours({ className = "" }: { className?: string }) {
  const reste = useResteLancement();
  if (reste == null) return null;
  return (
    <p role="timer" className={`flex items-center justify-center gap-1.5 text-xs font-semibold text-cream/80 ${className}`}>
      <Icon name="clock" className="h-3.5 w-3.5 shrink-0 text-white" />
      <span>
        Fin du prix de lancement dans <span className="tabular-nums text-white">{dureeTexte(reste)}</span>
      </span>
    </p>
  );
}

/** « …ou le 1er janvier, pour ouvrir l'année avec Dieu. » : visible jusqu'au 1er janvier inclus. */
function Invitation1erJanvier({ className = "" }: { className?: string }) {
  const t = useMaintenant();
  if (t == null || t > FIN_INVITATION_1ER_JANVIER.getTime()) return null;
  return <p className={className}>Ou commence le 1er janvier, pour ouvrir l&apos;année avec Dieu.</p>;
}

/** Icônes en trait (charte du site : pas d'emojis). */
type IconName =
  | "play"
  | "clock"
  | "check"
  | "headphones"
  | "mic"
  | "book"
  | "library"
  | "resume"
  | "offline"
  | "devices"
  | "mail"
  | "key"
  | "chevron"
  | "arrow"
  | "expand"
  | "shield"
  | "lock"
  | "infinity"
  | "gift"
  | "bolt";

function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const p = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  const paths: Record<IconName, React.ReactNode> = {
    play: <path d="M8 5.5v13l10.5-6.5z" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </>
    ),
    check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    headphones: (
      <>
        <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
        <rect x="3.5" y="14" width="4" height="6" rx="1.5" />
        <rect x="16.5" y="14" width="4" height="6" rx="1.5" />
      </>
    ),
    mic: (
      <>
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
      </>
    ),
    book: (
      <>
        <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z" />
        <path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z" />
      </>
    ),
    library: (
      <>
        <rect x="4" y="4" width="6" height="6" rx="1.5" />
        <rect x="14" y="4" width="6" height="6" rx="1.5" />
        <rect x="4" y="14" width="6" height="6" rx="1.5" />
        <rect x="14" y="14" width="6" height="6" rx="1.5" />
      </>
    ),
    resume: (
      <>
        <path d="M4 12a8 8 0 1 0 2.3-5.6" />
        <path d="M4 4.5v4h4" />
        <path d="M11 9.5v5l4-2.5z" />
      </>
    ),
    offline: (
      <>
        <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5" />
        <path d="M5 19.5h14" />
      </>
    ),
    devices: (
      <>
        <rect x="3" y="5" width="13" height="10" rx="1.5" />
        <path d="M7 19h5" />
        <rect x="17" y="9" width="4.5" height="10" rx="1.2" />
      </>
    ),
    mail: (
      <>
        <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
        <path d="M4 7l8 6 8-6" />
      </>
    ),
    key: (
      <>
        <circle cx="8" cy="15" r="4" />
        <path d="M11 12l9-9M17 6l3 3M15 8l2 2" />
      </>
    ),
    chevron: <path d="M6 9l6 6 6-6" />,
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
    shield: (
      <>
        <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z" />
        <path d="M8.8 12.2l2.2 2.2 4.2-4.4" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="11" width="14" height="9" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </>
    ),
    infinity: (
      <path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.3-5.5 4z" />
    ),
    gift: (
      <>
        <rect x="4" y="9" width="16" height="11" rx="1.5" />
        <path d="M3 9h18M12 9v11" />
        <path d="M12 9c-1.5-3.5-5.5-4-5.5-1.5S10 9 12 9zm0 0c1.5-3.5 5.5-4 5.5-1.5S14 9 12 9z" />
      </>
    ),
    bolt: <path d="M13 3L5 13.5h6L10 21l8-10.5h-6z" />,
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} {...p}>
      {paths[name]}
    </svg>
  );
}

/** Orbe de lumière, l'identité visuelle du lecteur (version CSS, sans son). */
function Orb({ size = 220 }: { size?: number }) {
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }} aria-hidden>
      <motion.div
        className="absolute inset-[-45%] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255,248,236,0.22), rgba(255,244,228,0.06) 45%, transparent 70%)",
        }}
        animate={{ scale: [1, 1.08, 1], opacity: [0.85, 1, 0.85] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />
      {[0, 1, 2].map((k) => (
        <motion.div
          key={k}
          className="absolute rounded-full border border-white/10"
          style={{ inset: `${-18 - k * 16}%` }}
          animate={{ rotate: k % 2 ? -360 : 360 }}
          transition={{ duration: 80 + k * 30, repeat: Infinity, ease: "linear" }}
        />
      ))}
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{
          background:
            "radial-gradient(circle at 38% 34%, #ffffff 0%, rgba(248,243,234,0.95) 42%, rgba(205,198,186,0.55) 100%)",
          boxShadow: "0 0 80px rgba(255,248,236,0.35)",
        }}
        animate={{ scale: [1, 1.035, 1] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

/** Le lockup typographique RHEMA, comme dans le lecteur (police du site, espacée). */
function Lockup({ className = "" }: { className?: string }) {
  const police = { fontFamily: "var(--font-sans), system-ui, sans-serif" };
  return (
    <svg
      viewBox="0 0 400 120"
      role="img"
      aria-label="RHEMA, 365 révélations bibliques, Immersion"
      className={className}
    >
      <text
        x="0"
        y="58"
        textLength="400"
        lengthAdjust="spacing"
        style={police}
        fontWeight="800"
        fontSize="66"
        fill="currentColor"
      >
        RHEMA
      </text>
      <text
        x="1"
        y="89"
        textLength="398"
        lengthAdjust="spacing"
        style={police}
        fontWeight="500"
        fontSize="25"
        fill="currentColor"
        opacity=".86"
      >
        365 REVELATIONS BIBLIQUES
      </text>
      <g fill="currentColor">
        <rect x="2" y="110.6" width="112" height=".9" opacity=".55" />
        <rect x="286" y="110.6" width="112" height=".9" opacity=".55" />
        <text
          x="132"
          y="116"
          textLength="136"
          lengthAdjust="spacing"
          style={police}
          fontWeight="600"
          fontSize="14"
        >
          IMMERSION
        </text>
      </g>
    </svg>
  );
}

/** Vrai dans l'application RHEMA (iPhone, Android) : l'achat n'y est pas proposé. */
function useNatif() {
  const [natif, setNatif] = useState(false);
  useEffect(() => {
    try {
      setNatif(Capacitor.isNativePlatform());
    } catch {
      /* web */
    }
  }, []);
  return natif;
}

/* ------------------------------------------------------------------ */
/* L'essai d'abord : qui écoute le jour 1 a envie de la suite.         */
/* ------------------------------------------------------------------ */
type Essai = {
  /** L'essai a démarré (ou s'est terminé) sur cet appareil. */
  essaye: boolean;
  /** Écran assez large pour le simulateur dans la page (sinon : plein écran). */
  large: boolean | null;
  /** Lance l'essai dans le simulateur de la page ; false = suivre le lien plein écran. */
  tester: () => boolean;
};
const EssaiCtx = createContext<Essai>({ essaye: false, large: null, tester: () => false });

function lireEssai() {
  try {
    return !!localStorage.getItem(CLE_ESSAI);
  } catch {
    return false;
  }
}

function useEssaiFournisseur(): Essai {
  const [essaye, setEssaye] = useState(false);
  const [large, setLarge] = useState<boolean | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const maj = () => setLarge(mq.matches);
    maj();
    mq.addEventListener("change", maj);
    return () => mq.removeEventListener("change", maj);
  }, []);

  // Le lecteur (même origine) écrit rhema.essai et prévient la page encadrante ;
  // au retour de l'essai plein écran (téléphone), on relit simplement le stockage.
  useEffect(() => {
    const relire = () => {
      if (lireEssai()) setEssaye(true);
    };
    const message = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const d = e.data as { rhema?: string } | null;
      if (d && d.rhema === "essai") setEssaye(true);
    };
    relire();
    window.addEventListener("message", message);
    window.addEventListener("storage", relire);
    window.addEventListener("pageshow", relire);
    document.addEventListener("visibilitychange", relire);
    return () => {
      window.removeEventListener("message", message);
      window.removeEventListener("storage", relire);
      window.removeEventListener("pageshow", relire);
      document.removeEventListener("visibilitychange", relire);
    };
  }, []);

  const tester = useCallback(() => {
    const cadre = document.getElementById("simulateur") as HTMLIFrameElement | null;
    if (!large || !cadre) return false;
    cadre.scrollIntoView({ behavior: "smooth", block: "center" });
    try {
      const doc = cadre.contentDocument;
      const win = cadre.contentWindow as (Window & { show?: (s: string) => void }) | null;
      const bouton = doc?.getElementById("enterBtn");
      const premier = doc?.getElementById("eFirst");
      const entree = doc?.getElementById("entree");
      if (doc && bouton && premier && entree && !entree.hidden && !premier.hidden) {
        // Dans le geste de l'utilisateur : le son peut démarrer tout de suite.
        bouton.click();
        window.setTimeout(() => {
          const intro = doc.getElementById("ext") as HTMLAudioElement | null;
          if (intro && intro.paused) {
            // Le navigateur a refusé le son sans toucher le cadre : on revient à
            // l'entrée et le bouton du lecteur appelle le prochain toucher.
            win?.show?.("entree");
            bouton.classList.add("appel");
            bouton.focus({ preventScroll: true });
          }
        }, 900);
      } else {
        cadre.focus();
      }
    } catch {
      cadre.focus();
    }
    return true;
  }, [large]);

  return { essaye, large, tester };
}

/** Le bouton principal de la page : « Tester Immersion ». */
function BoutonTester({
  grand = false,
  sousTitre = true,
  className = "",
}: {
  grand?: boolean;
  sousTitre?: boolean;
  className?: string;
}) {
  const { tester } = useContext(EssaiCtx);
  return (
    <div className={`flex flex-col items-center ${className}`}>
      <a
        href={asset(ESSAI_PLEIN_ECRAN)}
        onClick={(e) => {
          if (tester()) e.preventDefault();
        }}
        data-tester
        className={`${BTN_PLEIN} ${grand ? "px-8 py-4 text-base" : ""}`}
      >
        <Icon name="play" className={grand ? "h-5 w-5" : "h-4 w-4"} />
        Tester Immersion
      </a>
      {sousTitre ? <p className="mt-2.5 text-xs text-cream/70">{SOUS_TITRE_ESSAI}</p> : null}
    </div>
  );
}

/** Ligne de confiance : uniquement des faits vrais aujourd'hui. */
const CONFIANCE: { icon: IconName; texte: string }[] = [
  { icon: "bolt", texte: "Accès immédiat par e-mail" },
  { icon: "infinity", texte: "Sans abonnement" },
  { icon: "lock", texte: "Paiement sécurisé" },
  { icon: "shield", texte: "Satisfait ou remboursé 14 jours" },
];

function Confiance({ className = "" }: { className?: string }) {
  return (
    <ul
      className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold text-cream/70 ${className}`}
    >
      {CONFIANCE.map((c) => (
        <li key={c.texte} className="flex items-center gap-1.5">
          <Icon name={c.icon} className="h-4 w-4 shrink-0 text-white" />
          {c.texte}
        </li>
      ))}
    </ul>
  );
}

/**
 * Relance en fin de section : avant l'essai, « Tester Immersion » d'abord et
 * la commande en second ; après l'essai, l'inverse.
 */
function Relance() {
  const { essaye } = useContext(EssaiCtx);
  const commander = (
    <a href="#offres" className={essaye ? BTN_PLEIN : BTN_CONTOUR}>
      {COMMANDER}
      <Icon name="arrow" className="h-4 w-4" />
    </a>
  );
  return (
    <FadeUp className="mt-14 flex flex-col items-center text-center">
      {essaye ? (
        <>
          {commander}
          <p className="mt-2.5 text-xs text-cream/70">
            {[LANCEMENT_JUSQUAU, PAR_JOUR, "satisfait ou remboursé 14 jours"]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <CompteARebours className="mt-2" />
        </>
      ) : (
        <>
          <p className="mb-4 pl-[0.32em] text-[11px] font-semibold uppercase tracking-[0.32em] text-white">
            Écoute avant de décider
          </p>
          <div className="flex flex-wrap items-start justify-center gap-3">
            <BoutonTester />
            {commander}
          </div>
        </>
      )}
    </FadeUp>
  );
}

export function ImmersionShowcase() {
  const essai = useEssaiFournisseur();

  // Fond noir derrière toute la page, et en-tête clair tant qu'on est en haut
  // (même seuil que l'en-tête du site : 12 px). Classes propres à cette page.
  useEffect(() => {
    const h = document.documentElement;
    h.classList.add("page-immersion");
    const maj = () => h.classList.toggle("immersion-haut", window.scrollY <= 12);
    maj();
    window.addEventListener("scroll", maj, { passive: true });
    return () => {
      window.removeEventListener("scroll", maj);
      h.classList.remove("page-immersion", "immersion-haut");
    };
  }, []);

  return (
    <EssaiCtx.Provider value={essai}>
      {/* pb-24 -mb-24 : peint en noir l'espace au-dessus du pied de page. */}
      <div className="dark-ctx -mb-24 bg-black pb-24 text-cream">
        <Hero />
        <CinqTemps />
        <Chiffres />
        <Contenu />
        <Auteur />
        <Temoignages />
        <Offres />
        <Cadeau />
        <Questions />
        <Final />
        <BarreMobile />
      </div>
    </EssaiCtx.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* 1. Héros : l'essai est la vedette (le simulateur est dans le héros)  */
/* ------------------------------------------------------------------ */
function Hero() {
  const { large } = useContext(EssaiCtx);
  return (
    <section
      id="essai"
      className="relative overflow-hidden px-6 pb-16 pt-[calc(6rem+env(safe-area-inset-top))] md:flex md:min-h-[100svh] md:items-center md:pb-10 md:pt-[calc(5.5rem+env(safe-area-inset-top))]"
    >
      <Lueur className="left-1/2 top-[45%] h-[1000px] w-[1000px] -translate-x-1/2 -translate-y-1/2 md:left-[70%]" />
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 md:grid-cols-[1fr_auto] md:gap-10 lg:gap-16">
        <div className="text-center md:text-left">
          {/* Nom du produit : « RHEMA Immersion », IMMERSION centré juste sous RHEMA.
              (le pl-[…] compense l'espacement après la dernière lettre pour un centrage exact) */}
          <div className="inline-flex flex-col items-center" aria-label="RHEMA Immersion">
            <p className="pl-[0.62em] text-base font-extrabold uppercase leading-none tracking-[0.62em] text-white sm:text-lg">
              RHEMA
            </p>
            <p className="mt-2 pl-[0.5em] text-[11px] font-semibold uppercase leading-none tracking-[0.5em] text-cream/75">
              Immersion
            </p>
          </div>
          <h1 className="mt-7 font-display text-5xl font-extrabold leading-[1.02] text-white lg:text-6xl">
            Une révélation.
            <br />
            <span className={IVOIRE}>À écouter chaque matin.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-base text-cream/75 sm:text-lg md:mx-0">
            Les 365 révélations bibliques de RHEMA, en audio immersif : la Parole, une
            méditation, une prière. Quelques minutes avec Dieu, chaque matin, pendant un an.
          </p>
          <p className="mt-4 pl-[0.22em] text-[11px] font-semibold uppercase tracking-[0.22em] text-cream/70 sm:pl-[0.32em] sm:tracking-[0.32em] md:pl-0">
            Jack Brunet · Préface de Josy W.Brunet
          </p>

          <BoutonTester grand className="mt-8 md:items-start" />
          <p className="mt-4 text-sm text-cream/70">
            Déjà convaincu ?{" "}
            <a href="#offres" className="font-semibold text-white underline underline-offset-4">
              {COMMANDER}
            </a>
            {LANCEMENT_AUDIO ? (
              <span className="whitespace-nowrap"> · prix de lancement jusqu&apos;au {FIN_LANCEMENT_TEXTE}</span>
            ) : null}
          </p>
          <CompteARebours className="mt-2 md:justify-start" />
          <Confiance className="mt-6 md:justify-start" />
        </div>

        {/* Ordinateur et tablette : le vrai lecteur, dans le premier écran. */}
        <div className="hidden md:block">
          <CadreTelephone charger={large === true} />
        </div>
        {/* Téléphone : pas de téléphone dans le téléphone, l'essai s'ouvre en plein écran. */}
        <div className="flex justify-center md:hidden">
          <EssaiMobile />
        </div>
      </div>
    </section>
  );
}

/** Ordinateur et tablette : le lecteur, interactif, dans un cadre de téléphone. */
function CadreTelephone({ charger }: { charger: boolean }) {
  return (
    <div className="relative">
      <Lueur className="-inset-24" />
      <div
        className="relative h-[min(600px,calc(100svh_-_8.5rem))] rounded-[3rem] border border-white/20 bg-black p-2.5 shadow-[0_40px_90px_rgba(0,0,0,0.9),0_0_80px_rgba(255,248,236,0.08)] lg:h-[min(720px,calc(100svh_-_8rem))]"
        style={{ aspectRatio: "9 / 18.6" }}
      >
        {charger ? (
          <iframe
            id="simulateur"
            src={asset(SIMULATEUR)}
            title="Simulateur RHEMA Immersion : le jour 1 offert"
            allow="autoplay; fullscreen; clipboard-write; web-share"
            allowFullScreen
            className="h-full w-full rounded-[2.4rem] bg-black"
          />
        ) : (
          <div className="h-full w-full rounded-[2.4rem] bg-black" />
        )}
      </div>
      <p className="mt-4 flex items-center justify-center gap-3 text-xs text-cream/65">
        C&apos;est le vrai lecteur : touche, écoute, explore.
        <a
          href={asset(PLEIN_ECRAN)}
          className="inline-flex items-center gap-1.5 font-semibold text-cream/80 underline-offset-4 hover:text-white hover:underline"
        >
          <Icon name="expand" className="h-3.5 w-3.5" />
          Plein écran
        </a>
      </p>
    </div>
  );
}

/** Téléphone : une grande carte qui ouvre l'essai en plein écran. */
function EssaiMobile() {
  return (
    <a
      href={asset(ESSAI_PLEIN_ECRAN)}
      className="group relative block w-full max-w-sm overflow-hidden rounded-4xl border border-white/15 bg-black px-6 pb-8 pt-12 text-center"
    >
      <Lueur className="left-1/2 top-24 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2" />
      <Orb size={120} />
      <Lockup className="relative mx-auto mt-12 w-56 text-white" />
      <span className="relative mt-6 block text-xs text-cream/70">
        Jour 1 · « La voix que tu choisis » · Jean 11:43
      </span>
      <span className={`${BTN_PLEIN} relative mt-5 flex w-full py-4 text-base`}>
        <Icon name="play" className="h-5 w-5" />
        Tester Immersion
      </span>
      <span className="relative mt-3 block text-xs text-cream/70">
        S&apos;ouvre en plein écran · mets tes écouteurs
      </span>
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Chaque matin, cinq temps                                         */
/* ------------------------------------------------------------------ */
const TEMPS = [
  { n: "01", titre: "La Parole", texte: "Le verset du jour, lu et affiché à l'écran." },
  {
    n: "02",
    titre: "La Méditation",
    texte: "La révélation, racontée par Jack et portée par la musique.",
  },
  {
    n: "03",
    titre: "Incarne la révélation",
    texte: "Pour la vivre concrètement dans ta journée.",
  },
  {
    n: "04",
    titre: "Questions",
    texte: "Un temps pour t'arrêter, et écrire ta réponse si tu veux.",
  },
  { n: "05", titre: "La Prière", texte: "Une prière pour conclure, jusqu'à l'amen." },
];

function CinqTemps() {
  return (
    <section className="border-t border-white/[0.07] px-6 py-24 sm:py-28">
      <FadeUp className="mx-auto max-w-2xl text-center">
        <Eyebrow>Un rendez-vous</Eyebrow>
        <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-white sm:text-5xl">
          Chaque matin,
          <br />
          <span className={IVOIRE}>cinq temps.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-cream/75">
          Pas un podcast de plus : une expérience guidée, qui fait passer la Parole de
          l&apos;oreille jusqu&apos;au cœur, puis du cœur jusqu&apos;à la vie.
        </p>
      </FadeUp>
      <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-5">
        {TEMPS.map((t, i) => (
          <motion.div
            key={t.n}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-30px" }}
            transition={{ duration: 0.5, delay: i * 0.1, ease: "easeOut" }}
            className={i === 4 ? "col-span-2 sm:col-span-1" : undefined}
          >
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-[0.25em] text-cream/70">{t.n}</span>
              <span aria-hidden className="h-px flex-1 bg-white/20" />
            </div>
            <p className="mt-1 font-display text-base font-extrabold leading-tight text-white">
              {t.titre}
            </p>
            <p className="mt-1 text-xs leading-snug text-cream/70">{t.texte}</p>
          </motion.div>
        ))}
      </div>
      <Relance />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Chiffres                                                         */
/* ------------------------------------------------------------------ */
const CHIFFRES = [
  { big: "365", small: "révélations bibliques" },
  { big: "5 min", small: "chaque matin" },
  { big: "9", small: "messages de Jack aux étapes clés" },
  { big: "1", small: "seul paiement, accès à vie" },
];

function Chiffres() {
  return (
    <section className="border-y border-white/[0.07] bg-black px-6 py-14">
      <div className="mx-auto grid max-w-3xl grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
        {CHIFFRES.map((s, i) => (
          <FadeUp key={s.small} delay={i * 0.1} className="text-center">
            <p className="font-display text-4xl font-extrabold text-white sm:text-5xl">{s.big}</p>
            <p className="mt-1.5 text-xs text-cream/70">{s.small}</p>
          </FadeUp>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Ce que tu reçois                                                 */
/* ------------------------------------------------------------------ */
const CONTENU: { icon: IconName; titre: string; texte: string }[] = [
  {
    icon: "book",
    titre: "La préface",
    texte: "Écrite par Josy W.Brunet, à écouter avant ton premier jour.",
  },
  {
    icon: "mic",
    titre: "Les mots du pasteur",
    texte:
      "Aux jours 1, 7, 21, 40, 66, 100, 183, 300 et 365, un message personnel de Jack t'attend.",
  },
  {
    icon: "library",
    titre: "Ta bibliothèque",
    texte: "Les épisodes rangés par mois, la recherche par titre ou verset, tes favoris.",
  },
  {
    icon: "resume",
    titre: "La reprise",
    texte: "Tu reprends exactement là où tu t'étais arrêté.",
  },
  {
    icon: "offline",
    titre: "Hors connexion",
    texte: "Télécharge tes épisodes pour les écouter sans réseau.",
  },
  {
    icon: "devices",
    titre: "Partout",
    texte:
      "Dans ton navigateur, sur téléphone, tablette ou ordinateur, et dans l'appli RHEMA.",
  },
];

const EPISODES = [
  { n: 1, titre: "La voix que tu choisis", ref: "Jean 11:43" },
  { n: 2, titre: "Disponible, pas parfait", ref: "1 Samuel 16:7" },
  { n: 12, titre: "La tempête", ref: "Marc 4:39" },
  { n: 22, titre: "Jésus comprend ta douleur", ref: "Hébreux 4:15" },
  { n: 83, titre: "Et à Pierre", ref: "Marc 16:7" },
  { n: 97, titre: "Le silence n'est pas l'absence", ref: "1 Rois 19:12" },
  { n: 100, titre: "Le lion avant Goliath", ref: "1 Samuel 17:37" },
];

function Contenu() {
  return (
    <section className="px-6 py-24 sm:py-28">
      <FadeUp className="mx-auto max-w-2xl text-center">
        <Eyebrow>Ce que tu reçois</Eyebrow>
        <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-white sm:text-5xl">
          Pensé pour t&apos;accompagner
          <br />
          <span className={IVOIRE}>toute une année.</span>
        </h2>
      </FadeUp>
      <div className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CONTENU.map((c, i) => (
          <FadeUp key={c.titre} delay={(i % 3) * 0.08}>
            <div className="h-full rounded-3xl border border-white/10 bg-white/[0.03] p-6">
              <Icon name={c.icon} className="h-6 w-6 text-white" />
              <p className="mt-4 font-display text-lg font-extrabold leading-tight text-white">
                {c.titre}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-cream/70">{c.texte}</p>
            </div>
          </FadeUp>
        ))}
      </div>

      <FadeUp className="mx-auto mt-16 max-w-3xl">
        <p className="pl-[0.32em] text-center text-[11px] font-semibold uppercase tracking-[0.32em] text-cream/70">
          Au fil de l&apos;année
        </p>
        <ol className="mt-5 divide-y divide-white/[0.07] rounded-3xl border border-white/10 bg-[#0a0a0a]">
          {EPISODES.map((e) => (
            <li key={e.n} className="flex items-center gap-4 px-5 py-3.5">
              <span className="w-9 shrink-0 font-display text-lg font-extrabold text-white/85 tabular-nums">
                {String(e.n).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-white">{e.titre}</span>
                <span className="block text-xs text-cream/65">{e.ref}</span>
              </span>
              {e.n === 1 ? (
                <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-black">
                  Offert
                </span>
              ) : null}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-center text-xs text-cream/65">… et 358 autres révélations.</p>
      </FadeUp>
      <Relance />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 5. D'où vient RHEMA : l'auteur et le livre (faits du site uniquement) */
/* ------------------------------------------------------------------ */
const FAITS = [
  "Pasteur dans une église à Pau, consacré en 2021",
  "Plus de mille vidéos, qui ont touché plus de 100 millions de personnes",
  "RHEMA, le livre : 740 pages, sortie le 17 octobre 2026",
];

function Auteur() {
  return (
    <section className="relative overflow-hidden border-t border-white/[0.07] px-6 py-24 sm:py-28">
      <Lueur className="-left-40 top-10 h-[520px] w-[520px]" />
      <FadeUp className="relative mx-auto grid max-w-4xl items-center gap-12 sm:grid-cols-[auto_1fr]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset("/img/rhema-cover.webp")}
          alt="Couverture du livre RHEMA de Jack Brunet"
          className="mx-auto w-48 rounded-md shadow-[0_30px_70px_rgba(0,0,0,0.9),0_0_60px_rgba(255,248,236,0.08)] sm:w-56"
          loading="lazy"
        />
        <div className="text-center sm:text-left">
          <Eyebrow>D&apos;où vient RHEMA</Eyebrow>
          <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">
            Un livre,
            <br />
            <span className={IVOIRE}>devenu un rendez-vous.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-cream/75 sm:mx-0">
            RHEMA Immersion, ce sont les 365 révélations du livre RHEMA de Jack Brunet, à
            écouter. Le livre s&apos;ouvre sur une préface de Josy W.Brunet, que tu
            retrouves en audio avant ton premier jour.
          </p>
          <p className="mt-7 pl-[0.42em] text-[11px] font-semibold uppercase tracking-[0.42em] text-white sm:pl-0">
            Jack Brunet
          </p>
          <ul className="mx-auto mt-3 max-w-md space-y-2 text-left text-sm text-cream/80 sm:mx-0">
            {FAITS.map((f) => (
              <li key={f} className="flex items-start gap-3">
                <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                {f}
              </li>
            ))}
          </ul>
          <a
            href={asset("/boutique/")}
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white underline underline-offset-4 hover:text-cream"
          >
            Découvrir le livre RHEMA
            <Icon name="arrow" className="h-4 w-4" />
          </a>
        </div>
      </FadeUp>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 6. Témoignages : cachés tant que src/config/immersion.ts est vide   */
/* ------------------------------------------------------------------ */
function Temoignages() {
  if (TEMOIGNAGES_IMMERSION.length === 0) return null;
  return (
    <section id="temoignages" className="border-t border-white/[0.07] px-6 py-24">
      <FadeUp className="mx-auto max-w-2xl text-center">
        <Eyebrow>Ils l&apos;écoutent chaque matin</Eyebrow>
      </FadeUp>
      <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-2">
        {TEMOIGNAGES_IMMERSION.map((t, i) => (
          <FadeUp key={`${t.prenom}-${i}`} delay={(i % 2) * 0.08}>
            <figure className="h-full rounded-3xl border border-white/10 bg-white/[0.03] p-6">
              <blockquote className="text-[15px] leading-relaxed text-cream/85">
                « {t.texte} »
              </blockquote>
              <figcaption className="mt-4 text-sm font-bold text-white">
                {t.prenom}
                {t.contexte ? (
                  <span className="font-normal text-cream/70"> · {t.contexte}</span>
                ) : null}
              </figcaption>
            </figure>
          </FadeUp>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 7. Les offres, sur la boutique                                      */
/* ------------------------------------------------------------------ */
/** Ligne d'offre : vers la boutique, dans le même onglet (moins de friction). */
function OfferRow({
  href,
  highlight = false,
  children,
}: {
  href: string | null;
  highlight?: boolean;
  children: React.ReactNode;
}) {
  const base = highlight
    ? "relative flex items-center justify-between gap-3 rounded-xl border border-white/70 bg-white/[0.07] px-4 py-3.5"
    : "relative flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/[0.03] px-4 py-3";
  if (!href) return <div className={base}>{children}</div>;
  return (
    <a
      href={href}
      data-offre
      className={`${base} transition-all hover:border-white hover:bg-white/[0.1] active:scale-[0.99]`}
    >
      {children}
    </a>
  );
}

function Prix({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex shrink-0 items-center gap-2">
      <span className="font-display text-lg font-extrabold leading-tight text-white">
        {children}
      </span>
      <Icon name="arrow" className="h-4 w-4 text-cream/65" />
    </span>
  );
}

function Offres() {
  const natif = useNatif();
  const { essaye, tester } = useContext(EssaiCtx);
  const O = IMMERSION_SHOPIFY;
  return (
    <section id="offres" className="scroll-mt-20 px-6 pb-10 pt-4">
      <div className="relative mx-auto max-w-2xl overflow-hidden rounded-4xl border border-white/15 bg-[#0a0a0a] p-7 sm:p-10">
        <Lueur className="-right-40 -top-48 h-[460px] w-[460px]" />
        <div className="relative text-center">
          <Eyebrow>Débloque les 365 jours</Eyebrow>
          <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">
            Un seul paiement.
            <br />
            <span className={IVOIRE}>Accès à vie.</span>
          </h2>
          {LANCEMENT_AUDIO ? (
            <p className="mt-5">
              <span className="inline-block rounded-full border border-white/40 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-white">
                Offre de lancement
              </span>
            </p>
          ) : null}
          {PRIX_AUDIO && PAR_JOUR ? (
            <p className="mx-auto mt-4 max-w-md text-sm font-semibold text-white">
              {PRIX_AUDIO} pour 365 jours : {PAR_JOUR}.
            </p>
          ) : null}
          {MENTION_LANCEMENT ? (
            <p className="mx-auto mt-1 max-w-md text-sm text-cream/75">{MENTION_LANCEMENT}</p>
          ) : null}
          <CompteARebours className="mt-2" />
          {DISPONIBILITE ? (
            <div className="mx-auto mt-4 max-w-md rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-cream/80">
              <p className="flex items-start justify-center gap-2 text-left sm:items-center">
                <Icon name="play" className="mt-0.5 h-4 w-4 shrink-0 text-white sm:mt-0" />
                <span>{DISPONIBILITE}</span>
              </p>
              <Invitation1erJanvier className="mt-1 text-xs text-cream/70" />
            </div>
          ) : null}
          <p className="mx-auto mt-3 max-w-md text-sm text-cream/70">
            Choisis ton offre : tu finalises ta commande en toute sécurité sur la
            boutique RHEMA.
          </p>
          {essaye ? null : (
            <p className="mx-auto mt-3 max-w-md text-sm text-cream/70">
              Pas encore écouté ?{" "}
              <a
                href={asset(ESSAI_PLEIN_ECRAN)}
                onClick={(e) => {
                  if (tester()) e.preventDefault();
                }}
                className="font-semibold text-white underline underline-offset-4"
              >
                Teste d&apos;abord le jour 1, offert
              </a>
            </p>
          )}
        </div>

        {natif ? (
          <p className="relative mt-8 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-center text-sm text-cream/75">
            L&apos;achat dans l&apos;appli arrive très bientôt.
          </p>
        ) : (
          <div className="relative mt-8 space-y-3">
            <OfferRow href={lienImmersion(O.livreAudio)}>
              <div className="flex items-center gap-3">
                <Icon name="headphones" className="h-6 w-6 shrink-0 text-white/85" />
                <div>
                  <p className="text-sm font-bold text-white">Le livre audio</p>
                  <p className="text-[11px] text-cream/70">
                    Les 365 jours en audio immersif, la préface et les mots du pasteur
                  </p>
                  {PRIX_APRES ? (
                    <p className="mt-0.5 text-[11px] font-semibold text-white/85">
                      Prix de lancement jusqu&apos;au {FIN_LANCEMENT_TEXTE} · puis {PRIX_APRES}
                    </p>
                  ) : null}
                </div>
              </div>
              <Prix>{PRIX_AUDIO}</Prix>
            </OfferRow>

            <OfferRow href={lienImmersion(O.packNumerique)} highlight>
              <span className="absolute -top-2.5 left-3 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-black">
                Recommandé
              </span>
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={asset("/rhema-audio/couverture.webp")}
                  alt=""
                  className="h-11 w-auto shrink-0 rounded-sm"
                  loading="lazy"
                />
                <div>
                  <p className="text-sm font-bold text-white">Le pack numérique</p>
                  <p className="text-[11px] text-cream/70">
                    Le livre audio + l&apos;e-book RHEMA (PDF)
                    {enLancement(PRIX_IMMERSION.packNumerique)
                      ? ` · puis ${euros(PRIX_IMMERSION.packNumerique.normal as number)}`
                      : null}
                  </p>
                </div>
              </div>
              <Prix>{PRIX_PACK}</Prix>
            </OfferRow>

            <OfferRow href={lienImmersion(O.maxiPack)}>
              <span className="absolute -top-2.5 left-3 rounded-full border border-white/40 bg-black px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-cream">
                L&apos;expérience complète
              </span>
              <div className="flex items-center gap-3">
                {/* Le livre papier, et le carnet de méditation devant lui */}
                <span className="relative block h-12 w-[52px] shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset("/rhema-audio/livre-rhema.webp")}
                    alt=""
                    className="absolute left-0 top-0 h-12 w-auto"
                    loading="lazy"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset("/img/carnet-mini.webp")}
                    alt=""
                    className="absolute bottom-0 right-0 h-10 w-auto drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]"
                    loading="lazy"
                  />
                </span>
                <div>
                  <p className="text-sm font-bold text-white">Le maxi pack</p>
                  <p className="text-[11px] text-cream/70">
                    Le livre papier + le carnet de méditation + l&apos;e-book + le livre audio
                  </p>
                </div>
              </div>
              <Prix>{PRIX_MAXI}</Prix>
            </OfferRow>
          </div>
        )}

        <Confiance className="relative mt-7" />

        <div className="relative mt-5 space-y-2 text-center text-xs text-cream/70">
          <p className="flex items-center justify-center gap-2">
            <Icon name="mail" className="h-4 w-4 shrink-0 text-white" />
            Ton code d&apos;accès personnel arrive par e-mail après ta commande.
          </p>
          <p>
            Jusqu&apos;à 3 appareils avec ton code · le livre et le carnet du maxi pack
            sont expédiés à part
          </p>
          <p>
            <a
              href={asset(LECTEUR)}
              className="inline-flex items-center gap-1.5 font-semibold text-cream/85 underline underline-offset-4 hover:text-white"
            >
              <Icon name="key" className="h-3.5 w-3.5" />
              J&apos;ai déjà un code
            </a>
          </p>
        </div>

        <div className="immersion-app relative mt-4">
          <AppGratuite ou />
        </div>
      </div>

      {/* La garantie, juste sous les offres. */}
      <FadeUp className="mx-auto mt-5 max-w-2xl">
        <div className="flex items-start gap-4 rounded-3xl border border-white/15 bg-white/[0.03] p-5 sm:p-6">
          <Icon name="shield" className="h-8 w-8 shrink-0 text-white" />
          <div>
            <p className="font-display text-lg font-extrabold leading-tight text-white">
              Satisfait ou remboursé, 14 jours
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-cream/75">
              Écoute pendant 14 jours. Si RHEMA ne te fait pas de bien, écris à{" "}
              <a href={`mailto:${CONTACT}`} className="text-white underline underline-offset-4">
                {CONTACT}
              </a>{" "}
              : on te rembourse, sans justification.
            </p>
          </div>
        </div>
      </FadeUp>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 8. À offrir : un code par exemplaire, tous dans l'e-mail de l'acheteur */
/* ------------------------------------------------------------------ */
function Cadeau() {
  const natif = useNatif();
  const O = IMMERSION_SHOPIFY;
  const deuxAudio = lienImmersion(O.livreAudio, 2);
  const deuxPacks = lienImmersion(O.packNumerique, 2);
  return (
    <section className="px-6 pb-20 pt-6">
      <FadeUp className="mx-auto flex max-w-2xl flex-col items-center gap-5 rounded-3xl border border-white/10 p-6 text-center sm:flex-row sm:items-start sm:text-left">
        <Icon name="gift" className="h-10 w-10 shrink-0 text-white" />
        <div className="flex-1">
          <p className="font-display text-xl font-extrabold leading-tight text-white">
            Un cadeau qui dure toute l&apos;année
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-cream/75">
            Un pour toi, un pour quelqu&apos;un que tu aimes : commande 2 exemplaires, tu
            reçois 2 codes dans ton e-mail. Tu n&apos;as plus qu&apos;à en transmettre un.
          </p>
          {natif ? null : (
            <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
              {deuxAudio && PRIX_AUDIO_X2 ? (
                <a href={deuxAudio} data-offre className={`${BTN_CONTOUR} px-4 py-2 text-xs`}>
                  2 livres audio · {PRIX_AUDIO_X2}
                </a>
              ) : null}
              {deuxPacks && PRIX_PACK_X2 ? (
                <a href={deuxPacks} data-offre className={`${BTN_CONTOUR} px-4 py-2 text-xs`}>
                  2 packs numériques · {PRIX_PACK_X2}
                </a>
              ) : null}
            </div>
          )}
        </div>
      </FadeUp>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 9. Questions fréquentes (vérifiées sur le fonctionnement du lecteur) */
/* ------------------------------------------------------------------ */
const FAQ: { q: string; r: React.ReactNode }[] = [
  {
    q: "Et si je rate un jour ?",
    r: "Rien n'est perdu. Le lecteur te propose toujours le prochain jour que tu n'as pas encore écouté, et chaque jour reste dans ta bibliothèque, à réécouter quand tu veux. Tu avances à ton rythme.",
  },
  {
    q: "Les 365 jours sont-ils déjà tous disponibles ?",
    r: "Tu peux commencer dès aujourd'hui : les 100 premiers jours sont déjà en ligne, et les suivants s'ajoutent chaque semaine, toujours bien en avance sur ton parcours. Les 365 jours seront tous disponibles d'ici fin janvier 2027.",
  },
  {
    q: "Combien de temps chaque matin ?",
    r: "Environ 4 à 5 minutes, jamais plus de 6. Si tu dois t'arrêter en route, le lecteur garde ta place : tu reprends exactement là où tu en étais.",
  },
  {
    q: "Je ne suis pas à l'aise avec la technologie.",
    r: (
      <>
        Tout est fait pour être simple. Dans l&apos;e-mail reçu après ta commande, touche
        le bouton « Écouter mon premier Rhéma » : tout s&apos;ouvre directement, sans compte
        à créer et sans appli à installer. Ensuite, un seul bouton : lecture. Un souci ?
        Écris à{" "}
        <a href={`mailto:${CONTACT}`} className="underline underline-offset-4">
          {CONTACT}
        </a>
        , on t&apos;aide.
      </>
    ),
  },
  {
    q: "Puis-je l'offrir ?",
    r: "Oui. Commande autant d'exemplaires que de personnes à qui l'offrir : tu reçois un code par exemplaire dans ton e-mail. Tu transmets un code à chaque personne, elle l'entre sur la page d'écoute avec « J'ai un code ».",
  },
  {
    q: "Et si ça ne me convient pas ?",
    r: (
      <>
        Tu es couvert par la garantie « Satisfait ou remboursé » : pendant 14 jours après
        ton achat, écris à{" "}
        <a href={`mailto:${CONTACT}`} className="underline underline-offset-4">
          {CONTACT}
        </a>{" "}
        et on te rembourse, sans justification. Ton code d&apos;accès est alors désactivé.
        Pour le livre papier et le carnet du maxi pack, les conditions de retour
        habituelles de la boutique s&apos;appliquent (détails dans les{" "}
        <a href={asset("/cgv/")} className="underline underline-offset-4">
          conditions générales de vente
        </a>
        ).
      </>
    ),
  },
  {
    q: "Comment je reçois mon accès ?",
    r: "Dès ta commande validée sur la boutique, tu reçois un e-mail avec ton code d'accès personnel et un bouton : touche-le, et ton accès s'ouvre. Tu peux commencer tout de suite.",
  },
  {
    q: "Faut-il installer une application ?",
    r: "Non. RHEMA Immersion s'écoute dans ton navigateur, sur téléphone, tablette ou ordinateur. Tu peux aussi l'ouvrir dans l'application RHEMA avec ton code.",
  },
  {
    q: "C'est un abonnement ?",
    r: "Non : un seul paiement, et l'accès est à toi pour toujours.",
  },
  {
    q: "Sur combien d'appareils ?",
    r: (
      <>
        Ton code s&apos;active sur 3 appareils au maximum. Besoin d&apos;en libérer un ?
        Écris à{" "}
        <a href={`mailto:${CONTACT}`} className="underline underline-offset-4">
          {CONTACT}
        </a>
        .
      </>
    ),
  },
  {
    q: "J'ai perdu mon code.",
    r: (
      <>
        Sur la{" "}
        <a href={asset(LECTEUR)} className="underline underline-offset-4">
          page RHEMA Audio
        </a>
        , touche « J&apos;ai un code », puis « Code perdu ? » : indique l&apos;e-mail de ta
        commande et ton code t&apos;est renvoyé.
      </>
    ),
  },
  {
    q: "Et le livre papier, le carnet ?",
    r: (
      <>
        Le maxi pack réunit le livre papier RHEMA, le carnet de méditation RHEMA,
        l&apos;e-book et le livre audio. Le livre et le carnet sont expédiés par la
        boutique, à l&apos;adresse de ta commande ; ton accès au livre audio et à
        l&apos;e-book arrive tout de suite par e-mail. Le livre et le carnet sont
        présentés{" "}
        <a href={asset("/boutique/")} className="underline underline-offset-4">
          sur la page du livre
        </a>
        .
      </>
    ),
  },
];

function Questions() {
  return (
    <section className="border-t border-white/[0.07] px-6 py-20 sm:py-24">
      <FadeUp className="mx-auto max-w-2xl">
        <div className="text-center">
          <Eyebrow>Questions</Eyebrow>
          <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">
            Tout ce qu&apos;il faut savoir.
          </h2>
        </div>
        <div className="mt-10 divide-y divide-white/[0.08] rounded-3xl border border-white/10 bg-white/[0.02]">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4 sm:px-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-white sm:text-base [&::-webkit-details-marker]:hidden">
                {f.q}
                <Icon
                  name="chevron"
                  className="h-5 w-5 shrink-0 text-cream/65 transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-cream/75">{f.r}</p>
            </details>
          ))}
        </div>
      </FadeUp>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 10. Dernier appel                                                   */
/* ------------------------------------------------------------------ */
function Final() {
  const { essaye } = useContext(EssaiCtx);
  return (
    <section
      id="fin"
      className="relative overflow-hidden border-t border-white/[0.07] px-6 py-24 text-center sm:py-28"
    >
      <Lueur className="left-1/2 top-1/2 h-[700px] w-[700px] -translate-x-1/2 -translate-y-1/2" />
      <FadeUp className="relative mx-auto max-w-2xl">
        <Eyebrow>Ton rendez-vous</Eyebrow>
        <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-white sm:text-5xl">
          Demain matin,
          <br />
          <span className={IVOIRE}>cinq minutes avec Dieu.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-md text-cream/75">
          Commence par le jour 1, offert. Puis laisse la Parole t&apos;accompagner, un
          matin après l&apos;autre, toute l&apos;année.
        </p>
        <div className="mt-8 flex flex-wrap items-start justify-center gap-3">
          {essaye ? (
            <a href="#offres" className={BTN_PLEIN}>
              {COMMANDER}
              <Icon name="arrow" className="h-4 w-4" />
            </a>
          ) : (
            <>
              <BoutonTester />
              <a href="#offres" className={BTN_CONTOUR}>
                {COMMANDER}
              </a>
            </>
          )}
        </div>
        <Confiance className="mt-8" />
      </FadeUp>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Barre collante, sur téléphone                                       */
/* ------------------------------------------------------------------ */
/**
 * Apparaît une fois le héros passé ; se cache tant que les offres sont à
 * l'écran, et à partir du dernier appel (qui a ses propres boutons).
 * Avant l'essai : « Tester Immersion ». Après : « Commander · dès 14,90 € » (prix de la config).
 */
function BarreMobile() {
  const natif = useNatif();
  const { essaye } = useContext(EssaiCtx);
  const reste = useResteLancement();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let rafId = 0;
    const calc = () => {
      rafId = 0;
      const vh = window.innerHeight;
      const hero = document.getElementById("essai")?.getBoundingClientRect();
      const apresHero = !!hero && hero.bottom < vh * 0.25;
      const offres = document.getElementById("offres")?.getBoundingClientRect();
      const fin = document.getElementById("fin")?.getBoundingClientRect();
      const offresVisibles = !!offres && offres.top < vh && offres.bottom > 0;
      const finAtteinte = !!fin && fin.top < vh;
      setVisible(apresHero && !offresVisibles && !finAtteinte);
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(calc);
    };
    calc();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);
  if (natif) return null;
  const lien = visible ? 0 : -1;
  return (
    <div
      data-barre-achat
      data-visible={visible ? "1" : "0"}
      data-essaye={essaye ? "1" : "0"}
      aria-hidden={!visible}
      className={`fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] transition-all duration-300 md:hidden ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"
      }`}
    >
      <div className="mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-white/15 bg-black/90 py-2.5 pl-4 pr-2.5 shadow-[0_10px_40px_rgba(0,0,0,0.7)] backdrop-blur-xl">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold leading-tight text-white">RHEMA Immersion</p>
          {essaye ? (
            <p className="mt-0.5 truncate text-xs text-cream/75">
              {reste != null
                ? `Prix de lancement · fin dans ${dureeTexte(reste, false)}`
                : LANCEMENT_AUDIO
                  ? "Prix de lancement · accès à vie"
                  : "Accès à vie · sans abonnement"}
            </p>
          ) : (
            <a href="#offres" tabIndex={lien} className="mt-0.5 block truncate text-xs text-cream/75 underline underline-offset-2">
              {COMMANDER}
            </a>
          )}
        </div>
        {essaye ? (
          <a
            href="#offres"
            tabIndex={lien}
            className="shrink-0 whitespace-nowrap rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-black transition-transform active:scale-95"
          >
            {COMMANDER}
          </a>
        ) : (
          <a
            href={asset(ESSAI_PLEIN_ECRAN)}
            tabIndex={lien}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 py-2.5 text-sm font-bold text-black transition-transform active:scale-95"
          >
            <Icon name="play" className="h-4 w-4" />
            Tester Immersion
          </a>
        )}
      </div>
    </div>
  );
}
