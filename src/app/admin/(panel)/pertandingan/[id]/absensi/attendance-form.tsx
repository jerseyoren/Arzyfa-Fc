"use client";

import { useActionState, useState } from "react";
import { saveAttendance } from "@/app/admin/actions";
import { FormMessage, SubmitButton } from "@/components/admin/form-controls";
import { Avatar } from "@/components/ui/primitives";
import { positionLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { AttendanceStatus, FootballPosition } from "@/types/domain";

interface Row {
  id: string;
  name: string;
  code: string;
  position: FootballPosition;
  photoUrl?: string;
  status: AttendanceStatus | null;
}

type Choice = AttendanceStatus | "none";

const choices: Array<{ value: Choice; label: string; active: string }> = [
  { value: "present", label: "Hadir", active: "border-emerald-600 bg-emerald-600 text-white" },
  { value: "absent", label: "Tidak hadir", active: "border-night bg-night text-paper" },
  { value: "none", label: "–", active: "border-paper-line bg-paper-2 text-night" },
];

export function AttendanceForm({ matchId, rows }: { matchId: string; rows: Row[] }) {
  const [state, formAction] = useActionState(saveAttendance.bind(null, matchId), null);
  const [values, setValues] = useState<Record<string, Choice>>(() =>
    Object.fromEntries(rows.map((row) => [row.id, row.status ?? "none"])),
  );
  const [query, setQuery] = useState("");

  const setAll = (value: Choice) => setValues(Object.fromEntries(rows.map((row) => [row.id, value])));
  const presentCount = Object.values(values).filter((value) => value === "present").length;
  const visible = rows.filter((row) => row.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          <strong className="font-display text-2xl">{presentCount}</strong> <span className="text-mute">ditandai hadir</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama"
            aria-label="Cari nama"
            className="h-9 w-40 rounded-full border border-paper-line px-4 text-sm"
          />
          <button type="button" onClick={() => setAll("absent")} className="h-9 rounded-full border border-paper-line px-4 text-xs font-semibold hover:border-night/40">
            Semua tidak hadir
          </button>
          <button type="button" onClick={() => setAll("none")} className="h-9 rounded-full border border-paper-line px-4 text-xs font-semibold hover:border-night/40">
            Kosongkan
          </button>
        </div>
      </div>

      <ul className="divide-y divide-paper-line">
        {rows.map((row) => (
          <li key={row.id} className={cn("flex flex-wrap items-center gap-3 py-3", !visible.includes(row) && "hidden")}>
            <input type="hidden" name={`attendance:${row.id}`} value={values[row.id]} />
            <Avatar name={row.name} photoUrl={row.photoUrl} size="sm" className="rounded-full" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{row.name}</p>
              <p className="text-xs text-mute">
                {row.code} · {positionLabels[row.position]}
              </p>
            </div>
            <div role="radiogroup" aria-label={`Kehadiran ${row.name}`} className="flex gap-1.5">
              {choices.map((choice) => (
                <button
                  key={choice.value}
                  type="button"
                  role="radio"
                  aria-checked={values[row.id] === choice.value}
                  onClick={() => setValues((current) => ({ ...current, [row.id]: choice.value }))}
                  className={cn(
                    "h-9 min-w-10 rounded-full border px-3 text-xs font-bold transition-colors",
                    values[row.id] === choice.value ? choice.active : "border-paper-line bg-white text-mute hover:border-night/40",
                  )}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>

      <div className="sticky bottom-0 -mx-5 border-t border-paper-line bg-white/95 px-5 py-4 backdrop-blur sm:-mx-6 sm:px-6">
        <SubmitButton>Simpan absensi</SubmitButton>
        <p className="mt-2 text-xs text-mute">“–” berarti belum dicatat (tidak dihitung). Hanya “Hadir” di laga Selesai yang masuk ranking.</p>
      </div>
    </form>
  );
}
