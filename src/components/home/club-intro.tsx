import Image from "next/image";
import huddlePhoto from "@/assets/photos/team-huddle.webp";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { affiliates, ecosystem } from "@/lib/partners";
import { siteConfig } from "@/lib/site-config";

export const clubFacts = [
  { label: "Basis", value: siteConfig.city },
  { label: "Kompetisi yang diikuti", value: ecosystem.map((org) => org.name).join(", ") },
  { label: "Afiliasi", value: affiliates.map((org) => org.name).join(", ") },
  { label: "Julukan", value: siteConfig.motto },
];

/**
 * Pinned section: on large screens the heading stays in place
 * while the photo and club facts scroll past it.
 */
export function ClubIntro() {
  return (
    <section className="py-20 sm:py-28">
      <Container className="grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
        <div className="lg:sticky lg:top-[120px] lg:self-start">
          <Kicker>Klub</Kicker>
          <DisplayHeading className="mt-5 text-5xl sm:text-6xl lg:text-7xl">
            Dari Bogor,
            <br />
            main tiap pekan.
          </DisplayHeading>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-night/75">
            Arzyfa FC adalah klub komunitas yang bertanding di Mini Soccer Super League. Member terdaftar, jadwal
            diumumkan di sini, dan kehadiran tiap laga dicatat admin.
          </p>
        </div>

        <div>
          <figure>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-paper-2">
              <Image
                src={huddlePhoto}
                alt="Pemain Arzyfa FC berkumpul untuk briefing di lapangan"
                fill
                placeholder="blur"
                sizes="(min-width: 1024px) 700px, 100vw"
                className="object-cover object-[center_60%]"
              />
            </div>
            <figcaption className="mt-3 text-sm text-mute">Briefing sebelum kick-off.</figcaption>
          </figure>

          <dl className="mt-14 border-t-2 border-night">
            {clubFacts.map((fact) => (
              <div key={fact.label} className="grid grid-cols-[120px_1fr] gap-6 border-b border-paper-line py-5 sm:grid-cols-[160px_1fr]">
                <dt className="text-sm text-mute">{fact.label}</dt>
                <dd className="font-semibold">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Container>
    </section>
  );
}
