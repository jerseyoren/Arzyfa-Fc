import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RankingView } from "@/components/ranking/ranking-view";
import { PageHeaderSkeleton } from "@/components/ui/page-header-skeleton";
import { getRankingWithMatches, getRankingYears } from "@/lib/data/public";

export async function generateStaticParams() {
  const years = await getRankingYears();
  // Next.js needs at least one value; an unknown year just shows the 404 page.
  return (years.length > 0 ? years : [new Date().getFullYear()]).map((year) => ({ tahun: String(year) }));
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
  const years = await getRankingYears();
  const year = Number(tahun);

  if (!/^\d{4}$/.test(tahun) || !years.includes(year)) notFound();

  return <RankingView year={year} years={years} rows={await getRankingWithMatches(year)} />;
}
