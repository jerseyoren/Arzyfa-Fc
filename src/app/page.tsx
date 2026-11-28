import { ClubIntro } from "@/components/home/club-intro";
import { Ecosystem } from "@/components/home/ecosystem";
import { Fixtures } from "@/components/home/fixtures";
import { Gallery } from "@/components/home/gallery";
import { Hero } from "@/components/home/hero";
import { JoinCta } from "@/components/home/join-cta";
import { Results } from "@/components/home/results";
import { TopPlayers } from "@/components/home/top-players";
import { PastPartners } from "@/components/sponsors/past-partners";
import { SponsorMarquee } from "@/components/sponsors/sponsor-marquee";
import { getDemoClubData, getDemoUpcomingMatches } from "@/lib/demo-data";
import { computeLeaderboard, getRankingYears } from "@/lib/leaderboard";
import { matchResults } from "@/lib/match-results";

export default function HomePage() {
  const matches = getDemoUpcomingMatches();
  const clubData = getDemoClubData();
  const rankingYear = getRankingYears(clubData)[0] ?? null;
  const topPlayers = rankingYear ? computeLeaderboard(rankingYear, clubData).slice(0, 5) : [];

  return (
    <>
      <Hero nextMatch={matches[0]} />
      <SponsorMarquee />
      <PastPartners />
      <ClubIntro />
      <Results results={matchResults} />
      <Fixtures matches={matches} />
      <TopPlayers rows={topPlayers} year={rankingYear} />
      <Ecosystem />
      <Gallery />
      <JoinCta />
    </>
  );
}
