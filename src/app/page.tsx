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
import { getDemoLeaderboard, getDemoUpcomingMatches } from "@/lib/demo-data";
import { matchResults } from "@/lib/match-results";
import { rankByTotal } from "@/lib/utils";

// Demo ranking year. In Phase 4 this comes from the database.
const RANKING_YEAR = 2026;

export default function HomePage() {
  const matches = getDemoUpcomingMatches();
  const topPlayers = rankByTotal(getDemoLeaderboard()).slice(0, 5);

  return (
    <>
      <Hero nextMatch={matches[0]} />
      <SponsorMarquee />
      <PastPartners />
      <ClubIntro />
      <Results results={matchResults} />
      <Fixtures matches={matches} />
      <TopPlayers rows={topPlayers} year={RANKING_YEAR} />
      <Ecosystem />
      <Gallery />
      <JoinCta />
    </>
  );
}
