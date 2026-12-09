import { Crest } from "@/components/layout/logo";
import { cn, getInitials } from "@/lib/utils";
import type { MatchTeam } from "@/types/domain";

/** Colors for internal teams (by name). Other names get a neutral circle with initials. */
const teamColors: Record<string, string> = {
  orange: "#FF6600",
  oranye: "#FF6600",
  biru: "#1E5BD7",
  putih: "#FAFAF7",
  hitam: "#0B0C0E",
  merah: "#D7263D",
  hijau: "#1F9D55",
  kuning: "#F5C400",
};

export function teamColor(name: string): string | undefined {
  return teamColors[name.trim().toLowerCase()];
}

/** Team mark: Arzyfa crest, internal team color, or opponent initials */
export function TeamMark({
  team,
  internal,
  size = 30,
  onDark = false,
}: {
  team: Pick<MatchTeam, "name" | "isArzyfa">;
  internal: boolean;
  size?: number;
  onDark?: boolean;
}) {
  if (team.isArzyfa && !internal) return <Crest size={size} />;
  const color = internal ? teamColor(team.name) : undefined;
  if (color) {
    return (
      <span
        aria-hidden="true"
        className={cn("inline-block shrink-0 rounded-full border", onDark ? "border-paper/30" : "border-night/15")}
        style={{ width: size, height: size, backgroundColor: color }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-display",
        onDark ? "bg-night-line text-paper" : "bg-night text-paper",
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.36) }}
    >
      {getInitials(team.name)}
    </span>
  );
}

/** Name for display: internal teams get the "Tim" prefix (Tim Orange) */
export function teamDisplayName(team: Pick<MatchTeam, "name" | "isArzyfa">, internal: boolean): string {
  if (!internal) return team.name;
  return /^tim\s/i.test(team.name) ? team.name : `Tim ${team.name}`;
}
