import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowIcon, ButtonLink } from "@/components/ui/button";
import { PageHeaderSkeleton } from "@/components/ui/page-header-skeleton";
import { Avatar, Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { getPlayerBySlug, getPlayerHistory, getPublicPlayers } from "@/lib/data/public";
import { positionLabels } from "@/lib/labels";
import { matchFormats, matchTitle } from "@/lib/match-format";
import { formatLongDate } from "@/lib/utils";


export async function generateStaticParams() {
  const players = await getPublicPlayers();
  // Next.js needs at least one value; an unknown name just shows the 404 page.
  return players.length > 0 ? players.map((player) => ({ slug: player.slug })) : [{ slug: "belum-ada-pemain" }];
}

export async function generateMetadata({ params }: PageProps<"/pemain/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const player = await getPlayerBySlug(slug);
  return { title: player ? player.displayName : "Pemain tidak ditemukan" };
}

/**
 * Public player profile. Shows ONLY public information:
 * name, photo, position, and attendance. No phone number, date of birth, or address.
 * The URL is read inside <Suspense>, so the page shell appears immediately on navigation.
 */
export default function PlayerPage({ params }: PageProps<"/pemain/[slug]">) {
  return (
    <Suspense fallback={<PageHeaderSkeleton />}>
      <PlayerProfile params={params} />
    </Suspense>
  );
}

async function PlayerProfile({ params }: { params: PageProps<"/pemain/[slug]">["params"] }) {
  const { slug } = await params;
  const player = await getPlayerBySlug(slug);
  if (!player) notFound();

  const { seasons, recentMatches } = await getPlayerHistory(player.id);
  const latest = seasons[0];
  const careerTotal = seasons.reduce((sum, season) => sum + season.total, 0);

  return (
    <>
      <section className="bg-night pb-14 pt-16 text-paper sm:pt-20">
        <Container>
          <div className="flex items-center justify-between gap-4">
            <Link href="/ranking" className="text-sm text-mute-dark hover:text-paper">
              ← Ranking
            </Link>
          </div>

          <div className="mt-10 flex flex-col gap-8 sm:flex-row sm:items-end">
            <Avatar name={player.displayName} photoUrl={player.photoUrl} size="xl" tone="brand" />
            <div>
              <Kicker onDark>{positionLabels[player.position]}</Kicker>
              <DisplayHeading as="h1" className="mt-4 text-6xl sm:text-7xl">
                {player.displayName}
              </DisplayHeading>
            </div>
          </div>

          <dl className="mt-12 grid grid-cols-3 border-t border-night-line pt-6">
            <Stat label={latest ? `Kehadiran ${latest.year}` : "Kehadiran"} value={latest?.total ?? 0} />
            <Stat label={latest ? `Peringkat ${latest.year}` : "Peringkat"} value={latest?.rank ? `#${latest.rank}` : "-"} />
            <Stat label="Total kehadiran" value={careerTotal} />
          </dl>
        </Container>
      </section>

      <section className="py-14 sm:py-20">
        <Container className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="font-display text-4xl uppercase">Per musim</h2>
            {seasons.length === 0 ? (
              <p className="mt-6 text-mute">Belum ada kehadiran yang dikonfirmasi.</p>
            ) : (
              <table className="mt-6 w-full text-left">
                <thead>
                  <tr className="border-b-2 border-night text-xs font-bold uppercase tracking-[0.16em] text-mute">
                    <th scope="col" className="pb-3 font-bold">Tahun</th>
                    <th scope="col" className="pb-3 font-bold">Kehadiran</th>
                    <th scope="col" className="pb-3 text-right font-bold">Peringkat</th>
                  </tr>
                </thead>
                <tbody>
                  {seasons.map((season) => (
                    <tr key={season.year} className="border-b border-paper-line">
                      <td className="py-4">
                        <Link href={`/ranking/${season.year}`} className="font-semibold underline-offset-4 hover:underline">
                          {season.year}
                        </Link>
                      </td>
                      <td className="py-4 tabular-nums">
                        <span className="font-display text-2xl">{season.total}</span>
                        <span className="ml-2 text-sm text-mute">dari {season.playedMatches} laga</span>
                      </td>
                      <td className="py-4 text-right font-display text-2xl tabular-nums">
                        {season.rank ? `#${season.rank}` : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div>
            <h2 className="font-display text-4xl uppercase">Laga terakhir yang dihadiri</h2>
            {recentMatches.length === 0 ? (
              <p className="mt-6 text-mute">Belum ada.</p>
            ) : (
              <ul className="mt-6 border-t-2 border-night">
                {recentMatches.map((match) => (
                  <li key={match.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-paper-line py-4">
                    <span>
                      <span className="block text-xs font-bold uppercase tracking-[0.14em] text-brand-text">{matchFormats[match.format].label}</span>
                      <span className="font-semibold">{matchTitle(match.format, match.teams)}</span>
                    </span>
                    <span className="text-sm text-mute">
                      {formatLongDate(match.matchDate)} · {match.venue}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Container>
      </section>

      <section className="border-t border-paper-line bg-paper-2 py-12">
        <Container className="flex flex-wrap items-center justify-between gap-6">
          <p className="max-w-lg text-mute">Mau masuk ranking juga? Daftar jadi member, lalu hadir di laga-laga Arzyfa FC.</p>
          <ButtonLink href="/daftar">
            Daftar member <ArrowIcon />
          </ButtonLink>
        </Container>
      </section>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <dd className="font-display text-4xl tabular-nums sm:text-5xl">{value}</dd>
      <dt className="mt-1 text-xs uppercase tracking-[0.16em] text-mute-dark">{label}</dt>
    </div>
  );
}
