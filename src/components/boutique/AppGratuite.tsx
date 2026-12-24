"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { StoreBadges } from "@/components/app/StoreBadges";

/**
 * Remplace l'ancien « ebook offert » sur les pages de vente de RHEMA :
 * pour ceux qui n'ont pas les moyens d'acheter le livre, on oriente vers
 * l'application gratuite. Masqué dans l'application elle-même (déjà installée).
 */
export function AppGratuite({ dark = true, ou = false }: { dark?: boolean; ou?: boolean }) {
  const [natif, setNatif] = useState(false);
  useEffect(() => {
    try {
      setNatif(Capacitor.isNativePlatform());
    } catch {
      /* web */
    }
  }, []);
  if (natif) return null;

  return (
    <div className="text-center">
      {ou && (
        <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-widest text-cream/35">
          <span aria-hidden className="h-px flex-1 bg-white/10" />
          ou
          <span aria-hidden className="h-px flex-1 bg-white/10" />
        </div>
      )}
      <p className={`text-sm font-semibold ${dark ? "text-cream/85" : "text-night-900/85"}`}>
        Tu n&apos;as pas les moyens d&apos;acheter RHEMA pour l&apos;instant ? Pas de problème.
      </p>
      <p className={`mx-auto mt-1 max-w-md text-sm ${dark ? "text-cream/60" : "text-night-900/65"}`}>
        J&apos;ai créé une application gratuite pour toi : plans de lecture, dévotionnels,
        prière et méditations, chaque jour.
      </p>
      <div className="mt-4">
        <StoreBadges center />
      </div>
    </div>
  );
}
