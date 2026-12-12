import { ContentImage } from "@/components/content/content-image";
import { TeamMark, teamDisplayName } from "@/components/matches/team-mark";
import { ArrowIcon, ButtonLink } from "@/components/ui/button";
import { Container, DisplayHeading } from "@/components/ui/primitives";
import { matchFormats } from "@/lib/match-format";
import { getDateParts } from "@/lib/utils";
import type { HeroContent } from "@/lib/content/schema";
import type { MatchEvent } from "@/types/domain";

export function Hero({ nextMatch, content }: { nextMatch?: MatchEvent; content: HeroContent }) {
  return (
    <section className="relative isolate flex min-h-[calc(100svh-72px)] flex-col justify-end overflow-hidden bg-night text-paper">
      <ContentImage
        image={content.image}
        alt={content.imageAlt}
        fill
        preload
        sizes="100vw"
        className="-z-10 object-cover object-[center_30%]"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-night via-night/55 to-night/5" aria-hidden="true" />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-night/70 to-transparent" aria-hidden="true" />

      <Container className="pb-12 pt-32 sm:pb-16">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-brand">{content.kicker}</p>
        <DisplayHeading as="h1" className="mt-5 text-[clamp(4rem,13vw,10.5rem)]">
          {content.titleLine1}
          {content.titleLine2 && (
            <>
              <br />
              {content.titleLine2}
            </>
          )}
        </DisplayHeading>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-paper/80">
          {content.intro}
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/daftar">
            {content.primaryCta} <ArrowIcon />
          </ButtonLink>
          <ButtonLink href="#hasil" variant="outline-light">
            {content.secondaryCta}
          </ButtonLink>
        </div>
      </Container>

      {nextMatch && <NextMatchBar match={nextMatch} />}
    </section>
  );
}

function NextMatchBar({ match }: { match: MatchEvent }) {
  const { day, month, weekday } = getDateParts(match.matchDate);
  const format = matchFormats[match.format];
  return (
    <div className="border-t border-paper/15 bg-night/85 backdrop-blur-sm">
      <Container className="grid gap-4 py-5 md:grid-cols-[auto_1fr_auto] md:items-center md:gap-10">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-mute-dark">Laga berikutnya</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <p className="font-display text-xl uppercase">
            {weekday} {day} {month}
            {match.startTime && (
              <>
                {" "}
                · <span className="text-brand">{match.startTime} WIB</span>
              </>
            )}
          </p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-xl uppercase">
            {match.teams.map((team, index) => (
              <span key={team.id} className="inline-flex items-center gap-2">
                {index > 0 && <span className="text-mute-dark">{match.teams.length === 2 ? "vs" : "·"}</span>}
                <TeamMark team={team} internal={format.internal} size={24} onDark />
                {teamDisplayName(team, format.internal)}
              </span>
            ))}
          </p>
        </div>
        <p className="text-sm text-mute-dark">
          {match.venue} · {format.label}
        </p>
      </Container>
    </div>
  );
}
