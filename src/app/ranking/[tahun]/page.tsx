import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RankingView } from "@/components/ranking/ranking-view";
import { PageHeaderSkeleton } from "@/components/ui/page-header-skeleton";
import { getDemoClubData } from "@/lib/demo-data";
import { computeLeaderboard, getRankingYears } from "@/lib/leaderboard";

export function generateStaticParams() {
  return getRankingYears(getDemoClubData()).map((year) => ({ tahun: String(year) }));
}

export async function generateMetadata({ params }: PageProps<"/ranking/[tahun]">): Promise<Metadata> {
  const { tahun } = await params;
  return { title: `Arzyfa Player Ranking ${tahun}` };
}

/** The URL is read inside <Suspense>, so switching years feels instant. */
export default function RankingYearPage({ params }: PageProps<"/ranking/[tahun]">) {
  return (
    <Suspense fallback={<PageHeaderSkeleton />}>
      <RankingForYear params={params} />
    </Suspense>
  );
}

async function RankingForYear({ params }: { params: PageProps<"/ranking/[tahun]">["params"] }) {
  const { tahun } = await params;
  const data = getDemoClubData();
  const years = getRankingYears(data);
  const year = Number(tahun);

  if (!/^\d{4}$/.test(tahun) || !years.includes(year)) notFound();

  return <RankingView year={year} years={years} rows={computeLeaderboard(year, data)} />;
}
