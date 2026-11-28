import type { Metadata } from "next";
import { RankingView } from "@/components/ranking/ranking-view";
import { getDemoClubData } from "@/lib/demo-data";
import { computeLeaderboard, getRankingYears } from "@/lib/leaderboard";

export const metadata: Metadata = {
  title: "Arzyfa Player Ranking",
  description: "Ranking pemain Arzyfa FC paling aktif per tahun, dihitung dari kehadiran yang dikonfirmasi admin.",
};

/** /ranking shows the newest year that has data. */
export default function RankingPage() {
  const data = getDemoClubData();
  const years = getRankingYears(data);
  const year = years[0];

  return <RankingView year={year ?? null} years={years} rows={year === undefined ? [] : computeLeaderboard(year, data)} />;
}
