import type { Metadata } from "next";
import Image from "next/image";
import squadPhoto from "@/assets/photos/squad-studio.webp";
import huddlePhoto from "@/assets/photos/team-huddle.webp";
import { ClubFactsList } from "@/components/home/club-intro";
import { Ecosystem } from "@/components/home/ecosystem";
import { Gallery } from "@/components/home/gallery";
import { JoinCta } from "@/components/home/join-cta";
import { PastPartners } from "@/components/sponsors/past-partners";
import { SponsorMarquee } from "@/components/sponsors/sponsor-marquee";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { getSiteContent } from "@/lib/content/get";
import { visibleClubFacts } from "@/lib/partners";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Klub",
  description: "Tentang Arzyfa FC, klub sepak bola komunitas dari Bogor yang bertanding di Mini Soccer Super League.",
};

export default async function AboutPage() {
  const [clubFacts, sponsors, pastPartners, gallery, join, affiliations] = await Promise.all([
    getSiteContent("club_facts"),
    getSiteContent("sponsors"),
    getSiteContent("past_partners"),
    getSiteContent("gallery"),
    getSiteContent("join"),
    getSiteContent("affiliations"),
  ]);
  return (
    <>
      <section className="relative isolate overflow-hidden bg-night text-paper">
        <Image
          src={huddlePhoto}
          alt="Pemain Arzyfa FC berkumpul untuk briefing di lapangan"
          fill
          preload
          placeholder="blur"
          sizes="100vw"
          className="-z-10 object-cover object-[center_55%] opacity-55"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-night via-night/60 to-night/20" aria-hidden="true" />
        <Container className="pb-16 pt-40 sm:pt-56">
          <Kicker onDark>Klub</Kicker>
          <DisplayHeading as="h1" className="mt-5 text-[clamp(3.5rem,10vw,8rem)]">
            Arzyfa FC
          </DisplayHeading>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.24em] text-mute-dark">
            {siteConfig.city} · {siteConfig.motto}
          </p>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <div>
            <DisplayHeading className="text-5xl sm:text-6xl">Klub komunitas, main serius.</DisplayHeading>
            <div className="mt-8 max-w-xl space-y-5 text-lg leading-relaxed text-night/80">
              <p>
                Arzyfa FC adalah klub sepak bola komunitas dari Bogor yang bertanding di Mini Soccer Super League. Pemainnya
                datang dari berbagai latar belakang dan level permainan.
              </p>
              <p>
                Setiap member terdaftar dan punya nomor member resmi. Jadwal diumumkan di situs ini, kehadiran tiap laga dicatat
                admin, dan pemain paling aktif masuk ranking tahunan.
              </p>
            </div>
          </div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-paper-2 lg:aspect-auto">
            <Image src={squadPhoto} alt="Enam pemain Arzyfa FC berseragam oranye" fill placeholder="blur" sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
          </div>
        </Container>

        <Container className="mt-20">
          <h2 className="font-display text-4xl uppercase">Profil klub</h2>
          <div className="mt-6">
            <ClubFactsList facts={visibleClubFacts(clubFacts, affiliations)} labelWidth="wide" />
          </div>
        </Container>
      </section>

      <Ecosystem affiliations={affiliations} />
      <SponsorMarquee content={sponsors} />
      <PastPartners content={pastPartners} />
      <Gallery content={gallery} />
      <JoinCta content={join} />
    </>
  );
}
