import { FilterTabs, formatDate } from "@/components/admin/ui";
import { matchFormats, matchTitle } from "@/lib/match-format";
import type { MatchFormat } from "@/types/domain";

export type MatchTab = "detail" | "absensi" | "doorprize" | "turnamen";

/** Shortcuts between the pages of one match */
export function MatchTabs({ matchId, active }: { matchId: string; active: MatchTab }) {
  const base = `/admin/pertandingan/${matchId}`;
  return (
    <FilterTabs
      active={active}
      items={[
        { value: "detail", label: "Detail", href: base },
        { value: "absensi", label: "Absensi", href: `${base}/absensi` },
        { value: "doorprize", label: "Doorprize", href: `${base}/doorprize` },
        { value: "turnamen", label: "Turnamen", href: `${base}/turnamen` },
      ]}
    />
  );
}

export const MATCH_SUMMARY_SELECT = "id, format, match_date, status, venue, match_teams(name, position)";

export function matchSummary(match: { format: unknown; match_date: string; venue: string; match_teams: unknown }): string {
  const format = match.format as MatchFormat;
  const teams = [...((match.match_teams ?? []) as Array<{ name: string; position: number }>)].sort((a, b) => a.position - b.position);
  return `${matchFormats[format].label}: ${matchTitle(format, teams.map((team) => team.name))} · ${formatDate(match.match_date)} · ${match.venue}`;
}
