import Link from "next/link";
import { Avatar, Container, DemoTag, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { positionLabels } from "@/lib/labels";
import type { RankedRow } from "@/lib/leaderboard";
import { cn } from "@/lib/utils";

const stripDemo = (name: string) => name.replace(/\s*\(Demo\)$/, "");

export function RankingView({ year, years, rows }: { year: number | null; years: number[]; rows: RankedRow[] }) {
  const podium = rows.filter((row) => row.rank <= 3).slice(0, 3);

  return (
    <>
      <section className="bg-night pb-14 pt-16 text-paper sm:pt-20">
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
            <DemoTag onDark />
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

      <section className="py-14 sm:py-20">
        <Container>
          {rows.length === 0 ? (
            <p className="border-y border-paper-line py-16 text-center text-mute">
              Belum ada kehadiran yang dikonfirmasi{year ? ` untuk tahun ${year}` : ""}.
            </p>
          ) : (
            <>
              <ol className="grid gap-4 md:grid-cols-3" aria-label={`Tiga besar ${year ?? ""}`}>
                {podium.map((row) => (
                  <li key={row.player.id}>
                    <Link
                      href={`/pemain/${row.player.slug}`}
                      className={cn(
                        "flex h-full flex-col justify-between rounded-2xl border p-6 transition-colors",
                        row.rank === 1
                          ? "border-night bg-night text-paper hover:bg-night-2"
                          : "border-paper-line bg-white hover:border-night/30",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className={cn("font-display text-5xl", row.rank === 1 ? "text-brand" : "text-mute")}>
                          #{row.rank}
                        </span>
                        <Avatar name={row.player.displayName} photoUrl={row.player.photoUrl} size="md" tone={row.rank === 1 ? "brand" : "default"} />
                      </div>
                      <div className="mt-10">
                        <p className="font-display text-3xl uppercase leading-none">{stripDemo(row.player.displayName)}</p>
                        <p className={cn("mt-2 text-sm", row.rank === 1 ? "text-mute-dark" : "text-mute")}>
                          {positionLabels[row.player.position]} · <span className="font-semibold">{row.total} kehadiran</span>
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>

              <div className="mt-14">
                <div className="grid grid-cols-[56px_1fr_auto] border-b-2 border-night pb-3 text-xs font-bold uppercase tracking-[0.16em] text-mute sm:grid-cols-[72px_1fr_160px_auto]">
                  <span><span aria-hidden="true">#</span><span className="sr-only">Peringkat</span></span>
                  <span>Pemain</span>
                  <span className="hidden sm:block">Posisi</span>
                  <span className="text-right">Kehadiran</span>
                </div>
                <ol>
                  {rows.map((row) => (
                    <li key={row.player.id}>
                      <Link
                        href={`/pemain/${row.player.slug}`}
                        className="grid grid-cols-[56px_1fr_auto] items-center border-b border-paper-line py-4 transition-colors hover:bg-paper-2 sm:grid-cols-[72px_1fr_160px_auto]"
                      >
                        <span className="font-display text-2xl tabular-nums">{row.rank}</span>
                        <span className="flex min-w-0 items-center gap-4">
                          <Avatar name={row.player.displayName} photoUrl={row.player.photoUrl} size="sm" />
                          <span className="truncate font-semibold">{stripDemo(row.player.displayName)}</span>
                        </span>
                        <span className="hidden text-sm text-mute sm:block">{positionLabels[row.player.position]}</span>
                        <span className="text-right font-display text-3xl tabular-nums">{row.total}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          )}
        </Container>
      </section>
    </>
  );
}
