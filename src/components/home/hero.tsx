import Image from "next/image";
import heroPhoto from "@/assets/photos/lineup-super-league.webp";
import { Crest } from "@/components/layout/logo";
import { ArrowIcon, ButtonLink } from "@/components/ui/button";
import { Container, DisplayHeading } from "@/components/ui/primitives";
import { getDateParts } from "@/lib/utils";
import type { Match } from "@/types/domain";

export function Hero({ nextMatch }: { nextMatch?: Match }) {
  return (
    <section className="relative isolate flex min-h-[calc(100svh-72px)] flex-col justify-end overflow-hidden bg-night text-paper">
      <Image
        src={heroPhoto}
        alt="Skuad Arzyfa FC berfoto bersama sebelum laga Mini Soccer Super League"
        fill
        preload
        placeholder="blur"
        sizes="100vw"
        className="-z-10 object-cover object-[center_30%]"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-night via-night/55 to-night/5" aria-hidden="true" />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-night/70 to-transparent" aria-hidden="true" />

      <Container className="pb-12 pt-32 sm:pb-16">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-brand">Bogor · Mini Soccer Super League</p>
        <DisplayHeading as="h1" className="mt-5 text-[clamp(4rem,13vw,10.5rem)]">
          Hometown
          <br />
          Boys.
        </DisplayHeading>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-paper/80">
          Arzyfa FC, klub sepak bola komunitas dari Bogor. Pendaftaran member dibuka untuk semua level.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/daftar">
            Daftar member <ArrowIcon />
          </ButtonLink>
          <ButtonLink href="#hasil" variant="outline-light">
            Hasil pertandingan
          </ButtonLink>
        </div>
      </Container>

      {nextMatch && <NextMatchBar match={nextMatch} />}
    </section>
  );
}

function NextMatchBar({ match }: { match: Match }) {
  const { day, month, weekday } = getDateParts(match.matchDate);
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
          <p className="flex items-center gap-3 font-display text-xl uppercase">
            <Crest size={26} /> Arzyfa FC <span className="text-mute-dark">vs</span> {match.opponentName}
          </p>
        </div>
        <p className="text-sm text-mute-dark">
          {match.venue} · {match.matchType}
        </p>
      </Container>
    </div>
  );
}
