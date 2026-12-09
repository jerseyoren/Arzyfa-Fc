import { Crest } from "@/components/layout/logo";
import { defaultTeamColor } from "@/lib/match-format";
import { cn, getInitials } from "@/lib/utils";
import type { MatchTeam } from "@/types/domain";

type TeamLike = Pick<MatchTeam, "name" | "isArzyfa"> & Partial<Pick<MatchTeam, "logoUrl" | "color">>;

/** Internal team color: chosen by the admin, or guessed from its name */
export function teamColor(team: TeamLike): string | undefined {
  return team.color ?? defaultTeamColor(team.name) ?? undefined;
}

/** Team mark: Arzyfa crest, opponent logo, internal team color, or initials */
export function TeamMark({ team, internal, size = 30, onDark = false }: { team: TeamLike; internal: boolean; size?: number; onDark?: boolean }) {
  if (team.isArzyfa && !internal) return <Crest size={size} />;

  if (!internal && team.logoUrl) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white"
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- logo from Supabase Storage, already resized to 256px webp */}
        <img src={team.logoUrl} alt="" className="size-[86%] object-contain" />
      </span>
    );
  }

  const color = internal ? teamColor(team) : undefined;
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
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-display", onDark ? "bg-night-line text-paper" : "bg-night text-paper")}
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
