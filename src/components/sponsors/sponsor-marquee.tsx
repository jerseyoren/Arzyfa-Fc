import Image from "next/image";
import { Container } from "@/components/ui/primitives";
import { sponsorSeason, sponsors, type Sponsor } from "@/lib/sponsors";
import { cn } from "@/lib/utils";

/**
 * Official sponsor strip that scrolls to the right without stopping.
 * The track holds two identical copies, so the loop has no seam.
 * Pauses on hover; stops for users who turn on "reduce motion".
 */
export function SponsorMarquee() {
  if (sponsors.length === 0) return null;

  // Repeat the list so one copy is always wider than the screen
  const repeated = Array.from({ length: Math.max(2, Math.ceil(10 / sponsors.length)) }, () => sponsors).flat();

  return (
    <section aria-labelledby="sponsor-title" className="border-b border-night-line bg-night pb-8 pt-7">
      <Container>
        <h2 id="sponsor-title" className="text-[11px] font-bold uppercase tracking-[0.22em] text-mute-dark">
          Sponsor resmi {sponsorSeason}
        </h2>
      </Container>

      <div className="group relative mt-6 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
        <ul className="flex w-max items-center animate-marquee-right group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          {[0, 1].map((copy) =>
            repeated.map((sponsor, index) => (
              <SponsorItem key={`${copy}-${index}`} sponsor={sponsor} hidden={copy === 1} />
            )),
          )}
        </ul>
      </div>
    </section>
  );
}

function SponsorItem({ sponsor, hidden }: { sponsor: Sponsor; hidden: boolean }) {
  const content = sponsor.logo ? (
    <Image
      src={sponsor.logo}
      alt={hidden ? "" : sponsor.name}
      sizes="200px"
      loading="eager"
      className={cn("w-auto opacity-80 transition-opacity hover:opacity-100", sponsor.logoHeight ?? "h-9")}
    />
  ) : (
    <span className="font-display text-2xl uppercase tracking-[0.06em] text-mute-dark">{sponsor.name}</span>
  );

  return (
    <li aria-hidden={hidden || undefined} className="flex h-14 shrink-0 items-center px-10 sm:px-14">
      {sponsor.href ? (
        <a href={sponsor.href} target="_blank" rel="noopener noreferrer" tabIndex={hidden ? -1 : undefined}>
          {content}
        </a>
      ) : (
        content
      )}
    </li>
  );
}
