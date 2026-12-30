"use client";

import Link from "next/link";
import { useState } from "react";
import { positionLabels } from "@/lib/labels";
import type { FootballPosition, PublicPlayer } from "@/types/domain";
import { cn, getInitials } from "@/lib/utils";

const positionOrder: FootballPosition[] = ["GK", "DEF", "MID", "FWD"];

export function MemberGrid({ members }: { members: PublicPlayer[] }) {
  const [position, setPosition] = useState<FootballPosition | null>(null);
  const available = positionOrder.filter((value) => members.some((member) => member.position === value));
  const visible = position ? members.filter((member) => member.position === position) : members;

  return (
    <>
      <div role="group" aria-label="Filter posisi" className="flex flex-wrap items-center gap-2">
        {[null, ...available].map((value) => (
          <button
            key={value ?? "semua"}
            type="button"
            aria-pressed={position === value}
            onClick={() => setPosition(value)}
            className={cn(
              "h-10 rounded-full border px-5 text-sm font-bold transition-colors",
              position === value ? "border-brand bg-brand text-night" : "border-paper-line bg-white text-night/70 hover:border-night/40",
            )}
          >
            {value ? positionLabels[value] : "Semua"}
          </button>
        ))}
        <span aria-live="polite" className="ml-auto text-sm text-mute">
          {visible.length} member
        </span>
      </div>

      <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
        {visible.map((member) => (
          <li key={member.id}>
            <Link
              href={`/pemain/${member.slug}`}
              className="block h-full overflow-hidden rounded-2xl border border-paper-line bg-white transition-colors hover:border-night/40"
            >
              <span className="flex aspect-square items-center justify-center overflow-hidden bg-night font-display text-6xl text-brand">
                {member.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- photos are already shrunk before upload
                  <img src={member.photoUrl} alt={`Foto ${member.displayName}`} loading="lazy" className="size-full object-cover" />
                ) : (
                  <span aria-hidden="true">{getInitials(member.displayName)}</span>
                )}
              </span>
              <span className="block p-4">
                <span className="block break-words font-bold leading-snug">{member.displayName}</span>
                <span className="mt-1 block text-sm text-mute">{positionLabels[member.position]}</span>
                <span className="mt-2 block font-mono text-xs text-mute">{member.memberCode}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
