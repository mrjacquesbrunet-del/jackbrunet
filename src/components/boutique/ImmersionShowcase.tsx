"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Capacitor } from "@capacitor/core";
import { AppGratuite } from "@/components/boutique/AppGratuite";
import { asset } from "@/lib/asset";
import { SHOP_LINKS } from "@/config/stripe";

/**
 * Vitrine RHEMA Immersion, même langage que la page du livre (/boutique) :
 * fond nuit, typographie géante, accents « aube ». Au centre, le simulateur :
 * le vrai lecteur du jour 1 (public/rhema-audio/index.html) dans un cadre de
 * téléphone sur ordinateur et tablette, en plein écran sur téléphone.
 * Les achats passent par la boutique Shopify (trois produits).
 */

/** Le lecteur, en mode « boutique » : ses boutons d'achat mènent aux fiches Shopify. */
const LECTEUR = "/rhema-audio/index.html";
const SIMULATEUR = `${LECTEUR}?embed=1&boutique=1`;
const PLEIN_ECRAN = `${LECTEUR}?boutique=1`;

/** Prix affichés (ceux des fiches Shopify : à garder identiques). */
const PRIX_AUDIO = "14,90 €";
const PRIX_PACK = "17,90 €";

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

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-dawn-300">{children}</p>
  );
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
  | "expand";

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

/** Le lockup typographique RHEMA, comme dans le lecteur. */
function Lockup({ className = "" }: { className?: string }) {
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
        fontFamily="Montserrat, sans-serif"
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
        fontFamily="Montserrat, sans-serif"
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
          fontFamily="Montserrat, sans-serif"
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
/* Page                                                                */
/* ------------------------------------------------------------------ */
export function ImmersionShowcase() {
  return (
    // pb-24 -mb-24 : peint en sombre l'espace au-dessus du pied de page.
    <div className="dark-ctx -mb-24 bg-night-950 pb-24 text-cream">
      <Hero />
      <Simulateur />
      <CinqTemps />
      <Chiffres />
      <Contenu />
      <Offres />
      <Questions />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1. Héros                                                            */
/* ------------------------------------------------------------------ */
function Hero() {
  return (
    <section className="relative flex min-h-[100svh] flex-col items-center overflow-hidden px-6 pt-[calc(6rem+env(safe-area-inset-top))] text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.35em] text-cream/50">
        RHEMA · Immersion
      </p>
      <h1 className="mt-5 font-display text-5xl font-extrabold leading-[1.02] sm:text-7xl">
        Une révélation.
        <br />
        <span className="text-gradient">À écouter chaque matin.</span>
      </h1>
      <p className="mt-5 max-w-lg text-base text-cream/65 sm:text-lg">
        Les 365 révélations bibliques de RHEMA, en audio immersif : la Parole, une
        méditation, une prière. Quelques minutes avec Dieu, chaque matin, pendant un an.
      </p>
      <p className="mt-2 text-xs font-semibold uppercase tracking-[0.22em] text-cream/40">
        Par Jack Brunet · Préface de Josy W.Brunet
      </p>
      <p className="mt-3 text-sm font-semibold text-cream/45">
        dès <span className="text-cream">{PRIX_AUDIO}</span> · accès à vie ·{" "}
        <span className="text-dawn-300">le premier jour offert</span>
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <a href="#essai" className="btn-primary">
          <Icon name="play" className="h-4 w-4" />
          Vivre le premier jour, offert
        </a>
        <a href="#offres" className="btn-ghost">
          Voir les offres
        </a>
      </div>

      <div className="relative mt-16 sm:mt-20">
        <Orb size={180} />
      </div>
      <div className="relative mt-14 flex items-center gap-4 text-left">
        <span className="font-display text-4xl font-extrabold text-cream/90">01</span>
        <span aria-hidden className="h-10 w-px bg-white/20" />
        <div>
          <p className="font-display text-base font-extrabold leading-tight">
            La voix que tu choisis
          </p>
          <p className="text-xs text-cream/50">Jean 11:43 · offert</p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Le simulateur : le vrai jour 1                                   */
/* ------------------------------------------------------------------ */
function Simulateur() {
  // Le cadre ne se charge que sur un écran assez large (pas de téléphone
  // dans le téléphone) : sur mobile, le lecteur s'ouvre en plein écran.
  const [large, setLarge] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const maj = () => setLarge(mq.matches);
    maj();
    mq.addEventListener("change", maj);
    return () => mq.removeEventListener("change", maj);
  }, []);

  return (
    <section id="essai" className="scroll-mt-20 px-6 py-24 sm:py-28">
      <div className="mx-auto grid max-w-5xl items-center gap-12 lg:grid-cols-[1fr_auto]">
        <FadeUp className="text-center lg:text-left">
          <Eyebrow>Essaie, c&apos;est offert</Eyebrow>
          <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-5xl">
            Vis ton premier jour.
            <br />
            <span className="text-gradient">Maintenant.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-cream/65 lg:mx-0">
            Pas une bande-annonce : le jour 1 en entier, tel que tu le vivras chaque
            matin. Mets tes écouteurs, touche lecture, et laisse-toi guider.
          </p>
          <ul className="mx-auto mt-7 max-w-sm space-y-3 text-left text-sm text-cream/75 lg:mx-0">
            <li className="flex items-center gap-3">
              <Icon name="headphones" className="h-5 w-5 shrink-0 text-dawn-300" />
              Jour 1 · « La voix que tu choisis » · Jean 11:43
            </li>
            <li className="flex items-center gap-3">
              <Icon name="clock" className="h-5 w-5 shrink-0 text-dawn-300" />
              Environ 5 minutes, avec musique
            </li>
            <li className="flex items-center gap-3">
              <Icon name="check" className="h-5 w-5 shrink-0 text-dawn-300" />
              Sans inscription, sans engagement
            </li>
          </ul>
          {large ? (
            <a
              href={asset(PLEIN_ECRAN)}
              className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-cream/60 underline-offset-4 hover:text-cream hover:underline"
            >
              <Icon name="expand" className="h-4 w-4" />
              Ouvrir en plein écran
            </a>
          ) : null}
        </FadeUp>

        <FadeUp delay={0.1} className="flex justify-center">
          {large ? <CadreTelephone /> : <EssaiMobile />}
        </FadeUp>
      </div>
    </section>
  );
}

/** Ordinateur et tablette : le lecteur, interactif, dans un cadre de téléphone. */
function CadreTelephone() {
  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-16 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(202,240,0,0.10), transparent 65%)" }}
      />
      <div
        className="relative rounded-[3rem] border border-white/15 bg-black p-2.5 shadow-[0_40px_90px_rgba(0,0,0,0.7)]"
        style={{ height: "min(740px, 86vh)", aspectRatio: "9 / 18.6" }}
      >
        <iframe
          src={asset(SIMULATEUR)}
          title="Simulateur RHEMA Immersion : le jour 1 offert"
          loading="lazy"
          allow="autoplay; fullscreen; clipboard-write; web-share"
          allowFullScreen
          className="h-full w-full rounded-[2.4rem] bg-black"
        />
      </div>
      <p className="mt-4 text-center text-xs text-cream/45">
        C&apos;est le vrai lecteur : touche, écoute, explore.
      </p>
    </div>
  );
}

/** Téléphone : pas de téléphone dans le téléphone, le lecteur s'ouvre en plein écran. */
function EssaiMobile() {
  return (
    <a
      href={asset(PLEIN_ECRAN)}
      className="group relative block w-full max-w-sm overflow-hidden rounded-4xl border border-white/10 bg-black px-6 pb-8 pt-12 text-center"
    >
      <Orb size={120} />
      <Lockup className="mx-auto mt-12 w-56 text-cream" />
      <span className="btn-primary mt-8 flex w-full justify-center py-4 text-base">
        <Icon name="play" className="h-5 w-5" />
        Commencer le jour 1
      </span>
      <span className="mt-3 block text-xs text-cream/45">
        S&apos;ouvre en plein écran · mets tes écouteurs
      </span>
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Chaque matin, cinq temps                                         */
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
    <section className="border-t border-white/[0.06] px-6 py-24 sm:py-28">
      <FadeUp className="mx-auto max-w-2xl text-center">
        <Eyebrow>Un rendez-vous</Eyebrow>
        <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-5xl">
          Chaque matin,
          <br />
          <span className="text-gradient">cinq temps.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-cream/65">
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
              <span className="text-[10px] font-bold tracking-[0.25em] text-dawn-300">{t.n}</span>
              <span aria-hidden className="h-px flex-1 bg-dawn-400/40" />
            </div>
            <p className="mt-1 font-display text-base font-extrabold leading-tight">{t.titre}</p>
            <p className="mt-1 text-xs leading-snug text-cream/55">{t.texte}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Chiffres                                                         */
/* ------------------------------------------------------------------ */
const CHIFFRES = [
  { big: "365", small: "révélations bibliques" },
  { big: "5 min", small: "chaque matin" },
  { big: "9", small: "messages de Jack aux étapes clés" },
  { big: "1", small: "seul paiement, accès à vie" },
];

function Chiffres() {
  return (
    <section className="border-y border-white/[0.06] bg-night-950 px-6 py-14">
      <div className="mx-auto grid max-w-3xl grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
        {CHIFFRES.map((s, i) => (
          <FadeUp key={s.small} delay={i * 0.1} className="text-center">
            <p className="font-display text-4xl font-extrabold text-dawn-400 sm:text-5xl">{s.big}</p>
            <p className="mt-1.5 text-xs text-cream/50">{s.small}</p>
          </FadeUp>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Ce que tu reçois                                                 */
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
        <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-5xl">
          Pensé pour t&apos;accompagner
          <br />
          <span className="text-gradient">toute une année.</span>
        </h2>
      </FadeUp>
      <div className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CONTENU.map((c, i) => (
          <FadeUp key={c.titre} delay={(i % 3) * 0.08}>
            <div className="h-full rounded-3xl border border-white/10 bg-white/[0.03] p-6">
              <Icon name={c.icon} className="h-6 w-6 text-dawn-300" />
              <p className="mt-4 font-display text-lg font-extrabold leading-tight">{c.titre}</p>
              <p className="mt-2 text-sm leading-relaxed text-cream/60">{c.texte}</p>
            </div>
          </FadeUp>
        ))}
      </div>

      <FadeUp className="mx-auto mt-16 max-w-3xl">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.3em] text-cream/40">
          Au fil de l&apos;année
        </p>
        <ol className="mt-5 divide-y divide-white/[0.06] rounded-3xl border border-white/10 bg-black/40">
          {EPISODES.map((e) => (
            <li key={e.n} className="flex items-center gap-4 px-5 py-3.5">
              <span className="w-9 shrink-0 font-display text-lg font-extrabold text-cream/80 tabular-nums">
                {String(e.n).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{e.titre}</span>
                <span className="block text-xs text-cream/45">{e.ref}</span>
              </span>
              {e.n === 1 ? (
                <span className="shrink-0 rounded-full bg-dawn-400 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-night-950">
                  Offert
                </span>
              ) : null}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-center text-xs text-cream/40">… et 358 autres révélations.</p>
      </FadeUp>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 6. Les offres, sur la boutique                                      */
/* ------------------------------------------------------------------ */
/** Ligne d'offre : cliquable vers sa fiche Shopify (comme sur la page du livre). */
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
    ? "relative flex items-center justify-between gap-3 rounded-xl border border-dawn-400/60 bg-dawn-400/10 px-4 py-3.5"
    : "relative flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3";
  if (!href) return <div className={base}>{children}</div>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${base} transition-all hover:border-dawn-400 hover:bg-dawn-400/[0.12] active:scale-[0.99]`}
    >
      {children}
    </a>
  );
}

function Prix({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex shrink-0 items-center gap-2">
      <span className="font-display text-lg font-extrabold leading-tight text-dawn-300">
        {children}
      </span>
      <Icon name="arrow" className="h-4 w-4 text-cream/40" />
    </span>
  );
}

function Offres() {
  const natif = useNatif();
  const L = SHOP_LINKS.immersion;
  return (
    <section id="offres" className="scroll-mt-20 px-6 pb-24 pt-4 sm:pb-32">
      <div className="bg-topo-dark relative mx-auto max-w-2xl overflow-hidden rounded-4xl border border-dawn-400/25 p-7 sm:p-10">
        <div className="blob -right-14 -top-12 h-44 w-44 bg-dawn-400/20" />
        <div className="relative text-center">
          <Eyebrow>Débloque les 365 jours</Eyebrow>
          <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
            Un seul paiement.
            <br />
            <span className="text-gradient">Accès à vie.</span>
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-cream/60">
            Choisis ton offre : tu finalises ta commande en toute sécurité sur la
            boutique RHEMA.
          </p>
        </div>

        {natif ? (
          <p className="relative mt-8 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-center text-sm text-cream/65">
            L&apos;achat dans l&apos;appli arrive très bientôt.
          </p>
        ) : (
          <div className="relative mt-8 space-y-2.5">
            <OfferRow href={L.livreAudio}>
              <div className="flex items-center gap-3">
                <Icon name="headphones" className="h-6 w-6 shrink-0 text-cream/70" />
                <div>
                  <p className="text-sm font-bold">Le livre audio</p>
                  <p className="text-[11px] text-cream/55">
                    Les 365 jours en audio immersif, la préface et les mots du pasteur
                  </p>
                </div>
              </div>
              <Prix>{PRIX_AUDIO}</Prix>
            </OfferRow>

            <OfferRow href={L.packNumerique} highlight>
              <span className="absolute -top-2 left-3 rounded-full bg-dawn-400 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-night-950">
                E-book inclus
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
                  <p className="text-sm font-bold">Le pack numérique</p>
                  <p className="text-[11px] text-cream/55">
                    Le livre audio + l&apos;e-book RHEMA
                  </p>
                </div>
              </div>
              <Prix>{PRIX_PACK}</Prix>
            </OfferRow>

            <OfferRow href={L.maxiPack}>
              <span className="absolute -top-2 left-3 rounded-full border border-dawn-400/50 bg-night-950 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-dawn-300">
                L&apos;expérience complète
              </span>
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={asset("/rhema-audio/livre-rhema.webp")}
                  alt=""
                  className="h-12 w-auto shrink-0"
                  loading="lazy"
                />
                <div>
                  <p className="text-sm font-bold">Le maxi pack</p>
                  <p className="text-[11px] text-cream/55">
                    Le livre papier + l&apos;e-book + le livre audio
                  </p>
                </div>
              </div>
              <span className="shrink-0">
                <Icon name="arrow" className="h-4 w-4 text-cream/40" />
              </span>
            </OfferRow>
          </div>
        )}

        <div className="relative mt-6 space-y-2 text-center text-xs text-cream/55">
          <p className="flex items-center justify-center gap-2">
            <Icon name="mail" className="h-4 w-4 shrink-0 text-dawn-300" />
            Ton code d&apos;accès personnel arrive par e-mail après ta commande.
          </p>
          <p>Sans abonnement · jusqu&apos;à 3 appareils avec ton code</p>
          <p>
            <a
              href={asset(LECTEUR)}
              className="inline-flex items-center gap-1.5 font-semibold text-cream/70 underline underline-offset-4 hover:text-cream"
            >
              <Icon name="key" className="h-3.5 w-3.5" />
              J&apos;ai déjà un code
            </a>
          </p>
        </div>

        <div className="relative mt-4">
          <AppGratuite ou />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 7. Questions fréquentes                                             */
/* ------------------------------------------------------------------ */
const FAQ: { q: string; r: React.ReactNode }[] = [
  {
    q: "Comment je reçois mon accès ?",
    r: "Dès ta commande validée sur la boutique, ton code d'accès personnel t'est envoyé par e-mail. Tu l'entres une seule fois, et tes 365 jours s'ouvrent.",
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
        <a href="mailto:contact@jackbrunet.com" className="underline underline-offset-4">
          contact@jackbrunet.com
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
    q: "Et le livre papier ?",
    r: (
      <>
        Le livre RHEMA et son carnet de méditation sont présentés{" "}
        <a href={asset("/boutique/")} className="underline underline-offset-4">
          sur la page du livre
        </a>
        . Le maxi pack réunit le livre papier, l&apos;e-book et le livre audio.
      </>
    ),
  },
];

function Questions() {
  return (
    <section className="border-t border-white/[0.06] px-6 py-20 sm:py-24">
      <FadeUp className="mx-auto max-w-2xl">
        <div className="text-center">
          <Eyebrow>Questions</Eyebrow>
          <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
            Tout ce qu&apos;il faut savoir.
          </h2>
        </div>
        <div className="mt-10 divide-y divide-white/[0.08] rounded-3xl border border-white/10 bg-white/[0.02]">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4 sm:px-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold sm:text-base [&::-webkit-details-marker]:hidden">
                {f.q}
                <Icon
                  name="chevron"
                  className="h-5 w-5 shrink-0 text-cream/50 transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-cream/65">{f.r}</p>
            </details>
          ))}
        </div>
      </FadeUp>
    </section>
  );
}
