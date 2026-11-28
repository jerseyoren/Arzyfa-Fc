import { siteConfig } from "./site-config";

/** Join class names, skipping empty values. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/** Format a member ID: 156 -> "ARZYFA-00156". */
export function formatMemberId(sequence: number): string {
  return `${siteConfig.memberIdPrefix}-${String(sequence).padStart(5, "0")}`;
}

/** Initials for avatars without a photo: "Raka Pratama" -> "RP". */
export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

/**
 * Standard competition ranking ("1-2-2-4"):
 * players with the same total share a rank, and the next rank skips accordingly.
 * Input does not need to be sorted.
 */
export function rankByTotal<T extends { total: number }>(
  rows: T[],
): Array<T & { rank: number }> {
  const sorted = [...rows].sort((a, b) => b.total - a.total);
  let previousTotal: number | null = null;
  let previousRank = 0;
  return sorted.map((row, index) => {
    const rank = row.total === previousTotal ? previousRank : index + 1;
    previousTotal = row.total;
    previousRank = rank;
    return { ...row, rank };
  });
}

const dateFormatter = new Intl.DateTimeFormat(siteConfig.locale, {
  timeZone: siteConfig.timeZone,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const dayFormatter = new Intl.DateTimeFormat(siteConfig.locale, {
  timeZone: siteConfig.timeZone,
  day: "2-digit",
});

const monthFormatter = new Intl.DateTimeFormat(siteConfig.locale, {
  timeZone: siteConfig.timeZone,
  month: "short",
});

const weekdayFormatter = new Intl.DateTimeFormat(siteConfig.locale, {
  timeZone: siteConfig.timeZone,
  weekday: "short",
});

/** Parse "YYYY-MM-DD" as a date (noon WIB, so it never shifts across days). */
function parseDate(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00+07:00`);
}

export function formatLongDate(isoDate: string): string {
  return dateFormatter.format(parseDate(isoDate));
}

export function getDateParts(isoDate: string) {
  const date = parseDate(isoDate);
  return {
    day: dayFormatter.format(date),
    month: monthFormatter.format(date).replace(".", ""),
    weekday: weekdayFormatter.format(date),
  };
}
