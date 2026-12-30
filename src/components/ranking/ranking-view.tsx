import Link from "next/link";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { RankingList } from "@/components/ranking/ranking-list";
import type { RankedRowWithMatches } from "@/types/domain";
import { cn } from "@/lib/utils";


export function RankingView({ year, years, rows }: { year: number | null; years: number[]; rows: RankedRowWithMatches[] }) {
  return (
    <>
      <section className="bg-night pb-12 pt-16 text-paper sm:pt-20">
        <Container>
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <Kicker onDark>{year ? `Musim ${year}` : "Belum ada musim"}</Kicker>
              <DisplayHeading as="h1" className="mt-5 text-6xl sm:text-7xl lg:text-8xl">
                Arzyfa Player
                <br />
                Ranking
              </DisplayHeading>
            </div>
          </div>
          <p className="mt-6 max-w-2xl text-mute-dark">
            Pemain paling aktif, dihitung otomatis dari kehadiran yang dikonfirmasi admin di pertandingan yang sudah
            selesai. Laga batal dan konfirmasi RSVP tidak dihitung.
          </p>

          <nav aria-label="Pilih tahun" className="mt-10">
            <ul className="flex flex-wrap gap-2">
              {years.map((option) => (
                <li key={option}>
                  <Link
                    href={`/ranking/${option}`}
                    aria-current={option === year ? "page" : undefined}
                    className={cn(
                      "inline-flex h-10 items-center rounded-full px-5 text-sm font-bold tabular-nums transition-colors",
                      option === year
                        ? "bg-brand text-night"
                        : "border border-night-line text-mute-dark hover:border-paper/40 hover:text-paper",
                    )}
                  >
                    {option}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </section>

      <section className="bg-night pb-20 text-paper sm:pb-28">
        <Container>
          {rows.length === 0 ? (
            <p className="border-y border-night-line py-16 text-center text-mute-dark">
              Belum ada kehadiran yang dikonfirmasi{year ? ` untuk tahun ${year}` : ""}.
            </p>
          ) : (
            <div className="max-w-3xl">
              <p className="mb-4 text-sm text-mute-dark">Klik nama untuk melihat pertandingan yang dihadiri.</p>
              <RankingList rows={rows} />
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
