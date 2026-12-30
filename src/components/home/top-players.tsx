import { ArrowIcon, ButtonLink } from "@/components/ui/button";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { RankingList } from "@/components/ranking/ranking-list";
import type { RankedRowWithMatches } from "@/types/domain";

export function TopPlayers({ rows, year }: { rows: RankedRowWithMatches[]; year: number | null }) {
  return (
    <section className="bg-night py-20 text-paper sm:py-28">
      <Container className="grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
        <div>
          <Kicker onDark>Arzyfa player ranking{year ? ` · ${year}` : ""}</Kicker>
          <DisplayHeading className="mt-6 text-5xl sm:text-6xl">Pemain paling aktif</DisplayHeading>
          <p className="mt-4 max-w-xl text-mute-dark">
            Dihitung otomatis dari kehadiran yang dikonfirmasi admin di pertandingan yang sudah selesai. Klik nama untuk melihat
            pertandingannya.
          </p>
          <ButtonLink href={year ? `/ranking/${year}` : "/ranking"} variant="outline-light" className="mt-8">
            Ranking lengkap <ArrowIcon />
          </ButtonLink>
        </div>
        <RankingList rows={rows} />
      </Container>
    </section>
  );
}
