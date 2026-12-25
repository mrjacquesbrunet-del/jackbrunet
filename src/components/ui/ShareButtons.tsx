"use client";

import { useState } from "react";
import { shareText, shareImageBlob, saveImageBlob } from "@/lib/share";
import { buildVerseImage } from "@/lib/verse-image";
import { openWhatsApp } from "@/lib/external";
import { VerseImageStudio } from "@/components/ui/VerseImageStudio";
import { appShareUrl } from "@/config/app-links";

/** Par défaut, tout partage renvoie vers le lien intelligent de l'application
 * (ouvre l'app si installée, sinon le store). */
const SITE_URL = appShareUrl();

/**
 * Boutons de partage réutilisables.
 * - WhatsApp (lien direct)
 * - « Partager »: ouvre le menu natif du téléphone (Instagram, SMS, etc.)
 * via l'API Web Share ; repli sur la copie si non disponible (ordinateur).
 * - Copier le texte + le lien.
 */
export function ShareButtons({
  text,
  url = SITE_URL,
  image,
}: {
  text: string;
  url?: string;
  /** Si fourni, ajoute « Image » (partager) et « Enregistrer l'image ». */
  image?: { text: string; reference?: string; badge?: string; filename?: string };
}) {
  const [busy, setBusy] = useState(false);
  const [studio, setStudio] = useState(false);
  const message = `${text}\n\n${url}`;

  async function nativeShare() {
    // Feuille de partage native (Capacitor) ou Web Share ; repli: copie.
    const shared = await shareText(text, url);
    if (!shared) {
      try {
        await navigator.clipboard.writeText(message);
      } catch {
        /* presse-papiers indisponible */
      }
    }
  }

  const fileName = image?.filename?? "rhema-verset.png";
  async function shareImage() {
    if (!image) return;
    setBusy(true);
    try {
      const blob = await buildVerseImage(image);
      if (blob) await shareImageBlob(blob, fileName, `${image.text}\n\n${url}`);
    } finally {
      setBusy(false);
    }
  }
  /** Image plein format story (1080×1920) → feuille de partage (Instagram, Snap…). */
  async function shareStory() {
    if (!image) return;
    setBusy(true);
    try {
      const blob = await buildVerseImage({ ...image, height: 1920 });
      if (blob) await saveImageBlob(blob, "rhema-story.png");
    } finally {
      setBusy(false);
    }
  }
  async function saveImage() {
    if (!image) return;
    setBusy(true);
    try {
      const blob = await buildVerseImage(image);
      if (blob) await saveImageBlob(blob, fileName);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {image? (
        <>
          <button
            type="button"
            onClick={shareImage}
            disabled={busy}
            className="btn-primary px-4 py-2 text-sm disabled:opacity-50"
            aria-label="Partager en image"
          >
            <ImageIcon className="h-4 w-4" />
            {busy? "Un instant…": "Image"}
          </button>
          <button
            type="button"
            onClick={shareStory}
            disabled={busy}
            className="btn-ghost px-4 py-2 text-sm disabled:opacity-50"
            aria-label="Partager en story (format 1080×1920)"
          >
            <StoryIcon className="h-4 w-4" />
            Story
          </button>
          <button
            type="button"
            onClick={saveImage}
            disabled={busy}
            className="btn-ghost px-4 py-2 text-sm disabled:opacity-50"
            aria-label="Enregistrer l'image"
          >
            <DownloadIcon className="h-4 w-4" />
            Enregistrer
          </button>
          <button
            type="button"
            onClick={() => setStudio(true)}
            className="btn-ghost px-4 py-2 text-sm"
            aria-label="Personnaliser l'image (fond, police)"
          >
            <PaletteIcon className="h-4 w-4" />
            Personnaliser
          </button>
        </>
      ): null}
      <button
        type="button"
        onClick={() => openWhatsApp(message)}
        className="btn-ghost px-4 py-2 text-sm"
        aria-label="Partager sur WhatsApp"
      >
        <WhatsAppIcon className="h-4 w-4" />
        WhatsApp
      </button>
      <button
        type="button"
        onClick={nativeShare}
        className="btn-ghost px-4 py-2 text-sm"
        aria-label="Partager"
      >
        <ShareIcon className="h-4 w-4" />
        Partager
      </button>

      {/* Studio de personnalisation : fond photo + police + format */}
      {studio && image ? (
        <VerseImageStudio
          text={image.text}
          reference={image.reference}
          badge={image.badge}
          onClose={() => setStudio(false)}
        />
      ) : null}
    </div>
  );
}

function PaletteIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 0-4H12a2 2 0 0 1 0-4h6a3 3 0 0 0 3-3c0-4-4-7-9-7z" strokeLinejoin="round" />
      <circle cx="7.5" cy="11.5" r="1" fill="currentColor" />
      <circle cx="10" cy="7.5" r="1" fill="currentColor" />
      <circle cx="14.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  );
}

function ImageIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="M4 17l5-5 4 4 3-3 4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StoryIcon({ className }: { className?: string }) {
  // Anneau de story (cercle pointillé) + « + »
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" strokeDasharray="4 3" />
      <path d="M12 8.5v7M8.5 12h7" strokeLinecap="round" />
    </svg>
  );
}

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.872.118.571-.085 1.758-.719 2.006-1.413.247-.694.247-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.885-9.885 9.885M20.52 3.449C18.24 1.245 15.24 0 12.045 0C5.463 0 .104 5.359.101 11.892c0 2.096.549 4.142 1.595 5.945L0 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.582 0 11.94-5.359 11.943-11.893a11.821 11.821 0 00-3.416-8.452z" />
    </svg>
  );
}

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}
