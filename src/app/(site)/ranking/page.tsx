import type { Metadata } from "next";
import { RankingView } from "@/components/ranking/ranking-view";
import { getRankingWithMatches, getRankingYears } from "@/lib/data/public";

export const metadata: Metadata = {
  title: "Arzyfa Player Ranking",
  description: "Ranking pemain Arzyfa FC paling aktif per tahun, dihitung dari kehadiran yang dikonfirmasi admin.",
};

/** /ranking shows the newest year that has data. */
export default async function RankingPage() {
  const years = await getRankingYears();
  const year = years[0];
  const rows = year === undefined ? [] : await getRankingWithMatches(year);
  return <RankingView year={year ?? null} years={years} rows={rows} />;
}
