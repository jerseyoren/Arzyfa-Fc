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
import { getSiteContent } from "@/lib/content/get";
import { visibleClubFacts } from "@/lib/partners";
import { getRankingWithMatches, getRankingYears, getRecentResults, getUpcomingMatches } from "@/lib/data/public";

/** Homepage: all data comes from the database (cached, refreshed when an admin saves changes). */
export default async function HomePage() {
  const [matches, results, years, hero, sponsors, pastPartners, clubIntro, clubFacts, gallery, join, affiliations] = await Promise.all([
    getUpcomingMatches(),
    getRecentResults(),
    getRankingYears(),
    getSiteContent("hero"),
    getSiteContent("sponsors"),
    getSiteContent("past_partners"),
    getSiteContent("club_intro"),
    getSiteContent("club_facts"),
    getSiteContent("gallery"),
    getSiteContent("join"),
    getSiteContent("affiliations"),
  ]);
  const rankingYear = years[0] ?? null;
  const topPlayers = rankingYear ? (await getRankingWithMatches(rankingYear)).slice(0, 5) : [];

  return (
    <>
      <Hero nextMatch={matches[0]} content={hero} />
      <SponsorMarquee content={sponsors} />
      <PastPartners content={pastPartners} />
      <ClubIntro content={clubIntro} facts={visibleClubFacts(clubFacts, affiliations)} />
      <Results results={results} />
      <Fixtures matches={matches} />
      {topPlayers.length > 0 && <TopPlayers rows={topPlayers} year={rankingYear} />}
      <Ecosystem affiliations={affiliations} />
      <Gallery content={gallery} />
      <JoinCta content={join} />
    </>
  );
}
