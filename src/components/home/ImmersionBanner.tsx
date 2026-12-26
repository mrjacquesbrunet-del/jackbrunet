import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { FIN_LANCEMENT_TEXTE, PRIX_IMMERSION, enLancement, euros, prixActuel } from "@/config/immersion";

/**
 * Bandeau RHEMA Immersion (le livre en audio) — accueil, juste sous le bandeau du livre.
 * Identité noir / blanc / ivoire de la page /immersion. Les prix viennent de
 * src/config/immersion.ts : la mention « prix de lancement » disparaît d'elle-même
 * quand LANCEMENT passe à false.
 */
const PRIX = prixActuel(PRIX_IMMERSION.livreAudio);
const LANCEMENT = enLancement(PRIX_IMMERSION.livreAudio);

export function ImmersionBanner() {
  return (
    <section className="container-x pb-8">
      <Reveal>
        <Link
          href="/immersion"
          className="group relative block overflow-hidden rounded-4xl border border-white/15 bg-black p-7 text-white sm:p-9"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,248,236,0.22),transparent_65%)]"
          />
          <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
            <div className="inline-flex shrink-0 flex-col items-center" aria-label="RHEMA Immersion">
              <span className="pl-[0.62em] text-base font-extrabold uppercase leading-none tracking-[0.62em]">RHEMA</span>
              <span className="mt-2 pl-[0.5em] text-[11px] font-semibold uppercase leading-none tracking-[0.5em] text-[#f4f2ee]/75">
                Immersion
              </span>
            </div>
            <div className="text-center sm:flex-1 sm:text-left">
              <span className="inline-flex rounded-full border border-white/40 px-3 py-1 text-xs font-bold uppercase tracking-wide">
                Nouveau · le livre RHEMA en audio
              </span>
              <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
                Une révélation. <span className="text-[#e9e3d8]">À écouter chaque matin.</span>
              </h2>
              <p className="mt-2 text-sm text-[#f4f2ee]/75">
                La Parole, une méditation, une prière · le jour 1 offert, sans inscription
                {PRIX != null ? (
                  <>
                    {" "}
                    · <b className="text-white">{euros(PRIX)}</b>
                    {LANCEMENT ? ` · prix de lancement jusqu'au ${FIN_LANCEMENT_TEXTE}` : ""}
                  </>
                ) : null}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-black transition-transform group-hover:-translate-y-0.5">
              <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                <path d="M8 5v14l11-7z" />
              </svg>
              Tester Immersion
            </span>
          </div>
        </Link>
      </Reveal>
    </section>
  );
}
