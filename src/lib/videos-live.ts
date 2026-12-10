"use client";

import { useEffect, useMemo, useState } from "react";
import type { LongVideo, Short } from "@/lib/types";
import { isNativeApp } from "@/lib/notifications";

/**
 * Vidéos YouTube « en direct ».
 *
 * Les listes de Shorts et de prédications sont embarquées dans l'app au
 * moment où elle est fabriquée : sans cela, une nouvelle capsule n'apparaît
 * qu'à la mise à jour suivante de l'application. Le site publie donc chaque
 * jour la liste à jour (/data/videos-live.json, écrite par
 * scripts/fetch-youtube.mjs) ; l'app la relit à l'ouverture et ajoute en tête
 * les vidéos qu'elle ne connaît pas encore.
 */

const CACHE = "jb.videos.live";
const SITE = "https://jackbrunet.com";
/** Pas plus d'une relecture toutes les 20 minutes. */
const DELAI_MS = 20 * 60_000;

type Legere = { id: string; title: string };
type Live = { shorts: Legere[]; longs: Legere[] };

function valide(x: unknown): x is Live {
  const d = x as Live | null;
  return !!d && Array.isArray(d.shorts) && Array.isArray(d.longs);
}

function lireCache(): { at: number; data: Live } | null {
  try {
    const brut = JSON.parse(localStorage.getItem(CACHE) ?? "null");
    return brut && valide(brut.data) ? brut : null;
  } catch {
    return null;
  }
}

/** Ajoute en tête (ordre de la chaîne : la plus récente d'abord) les vidéos
 * absentes de la liste embarquée. Rien n'est retiré ni réordonné. */
export function fusionner<T extends { id: string; title: string; category: string }>(embarquees: T[], live: Legere[]): T[] {
  const connues = new Set(embarquees.map((v) => v.id));
  const nouvelles = live
    .filter((v) => v && typeof v.id === "string" && v.id && !connues.has(v.id))
    .map((v) => ({ id: v.id, title: String(v.title ?? "Vidéo"), category: "" }) as T);
  return nouvelles.length ? [...nouvelles, ...embarquees] : embarquees;
}

let enCours: Promise<Live | null> | null = null;

async function charger(): Promise<Live | null> {
  const cache = lireCache();
  if (cache && Date.now() - cache.at < DELAI_MS) return cache.data;
  enCours ??= (async () => {
    try {
      // App native : le fichier vient du site. Web : même origine.
      const base = isNativeApp() ? SITE : "";
      const res = await fetch(`${base}/data/videos-live.json`, { cache: "no-cache" });
      if (!res.ok) return cache?.data ?? null;
      const data: unknown = await res.json();
      if (!valide(data)) return cache?.data ?? null;
      try {
        localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), data }));
      } catch {
        /* stockage plein ou indisponible */
      }
      return data;
    } catch {
      return cache?.data ?? null; // hors connexion : dernière liste connue
    } finally {
      enCours = null;
    }
  })();
  return enCours;
}

/** À l'ouverture de l'app : la liste est prête avant d'arriver sur les vidéos. */
export function prechargerVideosLive() {
  void charger();
}

/** Listes embarquées, complétées par les vidéos sorties depuis. */
const AUCUNE: LongVideo[] = [];

export function useVideosLive(shorts: Short[], videos: LongVideo[] = AUCUNE): { shorts: Short[]; videos: LongVideo[] } {
  const [live, setLive] = useState<Live | null>(null);
  useEffect(() => {
    let actif = true;
    const cache = lireCache();
    if (cache) setLive(cache.data); // tout de suite, même hors connexion
    void charger().then((d) => {
      if (actif && d) setLive(d);
    });
    return () => {
      actif = false;
    };
  }, []);
  return useMemo(
    () => (live ? { shorts: fusionner(shorts, live.shorts), videos: fusionner(videos, live.longs) } : { shorts, videos }),
    [live, shorts, videos],
  );
}
