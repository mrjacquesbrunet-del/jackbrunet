import { Hero } from "@/components/home/Hero";
import { Marquee } from "@/components/ui/Marquee";
import { AppDownloadBanner } from "@/components/home/AppDownloadBanner";
import { RhemaBanner } from "@/components/home/RhemaBanner";
import { ImmersionBanner } from "@/components/home/ImmersionBanner";
import { MissionBanner } from "@/components/home/MissionBanner";
import { NextLiveBanner } from "@/components/home/NextLiveBanner";
import { DailyHub } from "@/components/home/DailyHub";
import { getEvents } from "@/lib/content";
import { FeaturedPredications } from "@/components/home/FeaturedPredications";
import { Reels } from "@/components/home/Reels";
import { Shop } from "@/components/home/Shop";
import { AboutFounder } from "@/components/home/AboutFounder";
import { Support } from "@/components/home/Support";
import { NewsletterCTA } from "@/components/home/NewsletterCTA";
import { WhatsAppChannel } from "@/components/ui/WhatsAppChannel";
import { AppHomeGuard } from "@/components/app/AppHomeGuard";

export default function HomePage() {
  const events = getEvents();
  return (
    <>
      <AppHomeGuard />
      <div className="accueil-site">
        <Hero />
        <Marquee
          items={[
            "Pensée du jour",
            "Nouveautés",
            "Application",
            "Livres",
            "Missions",
            "Édifie ta foi chaque jour",
          ]}
        />
        <RhemaBanner />
        <div className="fr-seulement">
          <ImmersionBanner />
        </div>
        <AppDownloadBanner />
        <MissionBanner />
        <NextLiveBanner events={events} />
        <DailyHub />
        <div className="fr-seulement">
          <FeaturedPredications />
          <Reels />
        </div>
        <Shop />
        <AboutFounder />
        <Support />
        <WhatsAppChannel />
        <NewsletterCTA />
      </div>
    </>
  );
}
