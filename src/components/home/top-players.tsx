import { ArrowIcon, ButtonLink } from "@/components/ui/button";
import { Avatar, Container, DemoTag, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { positionLabels } from "@/lib/labels";
import type { LeaderboardRow } from "@/types/domain";

type RankedRow = LeaderboardRow & { rank: number };

const stripDemo = (name: string) => name.replace(/\s*\(Demo\)$/, "");

export function TopPlayers({ rows, year }: { rows: RankedRow[]; year: number | null }) {
  const [leader, ...rest] = rows;

  return (
    <section className="bg-night py-20 text-paper sm:py-28">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Kicker onDark>Arzyfa player ranking{year ? ` · ${year}` : ""}</Kicker>
            <DisplayHeading className="mt-6 text-5xl sm:text-6xl">Pemain paling aktif</DisplayHeading>
            <p className="mt-4 max-w-xl text-mute-dark">
              Dihitung otomatis dari kehadiran yang dikonfirmasi admin di pertandingan yang sudah selesai.
            </p>
          </div>
          <DemoTag onDark />
        </div>

        {!leader ? (
          <p className="mt-12 border-y border-night-line py-12 text-center text-mute-dark">
            Belum ada data kehadiran.
          </p>
        ) : (
          <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
            {/* Rank 1 */}
            <article className="flex flex-col justify-between rounded-2xl border border-night-line bg-night-2 p-8">
              <div className="flex items-center gap-5">
                <Avatar name={leader.player.displayName} photoUrl={leader.player.photoUrl} size="lg" tone="brand" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">Peringkat {leader.rank}</p>
                  <h3 className="mt-2 font-display text-4xl uppercase leading-none">{stripDemo(leader.player.displayName)}</h3>
                  <p className="mt-2 text-sm text-mute-dark">{positionLabels[leader.player.position]}</p>
                </div>
              </div>
              <p className="mt-12 flex items-end gap-3">
                <span className="font-display text-8xl leading-none">{leader.total}</span>
                <span className="pb-2 text-xs font-bold uppercase tracking-[0.2em] text-mute-dark">Kehadiran</span>
              </p>
            </article>

            {/* Rank 2 onward */}
            <div>
              <div className="grid grid-cols-[48px_1fr_auto] border-b border-night-line pb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-mute-dark">
                <span>#</span>
                <span>Pemain</span>
                <span>Hadir</span>
              </div>
              <ol>
                {rest.map(({ player, total, rank }) => (
                  <li key={player.id} className="grid grid-cols-[48px_1fr_auto] items-center border-b border-night-line py-4">
                    <span className="font-display text-2xl text-mute-dark">{rank}</span>
                    <span className="flex min-w-0 items-center gap-4">
                      <Avatar name={player.displayName} photoUrl={player.photoUrl} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{stripDemo(player.displayName)}</span>
                        <span className="block text-sm text-mute-dark">{positionLabels[player.position]}</span>
                      </span>
                    </span>
                    <span className="font-display text-3xl tabular-nums">{total}</span>
                  </li>
                ))}
              </ol>
              <ButtonLink href={year ? `/ranking/${year}` : "/ranking"} variant="outline-light" className="mt-8">
                Ranking lengkap <ArrowIcon />
              </ButtonLink>
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}
