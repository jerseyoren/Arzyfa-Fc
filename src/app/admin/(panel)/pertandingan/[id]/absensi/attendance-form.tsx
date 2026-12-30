"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { saveAttendanceChanges } from "@/app/admin/actions";
import { buttonClasses } from "@/components/ui/button";
import { Avatar } from "@/components/ui/primitives";
import { positionLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { FootballPosition } from "@/types/domain";

interface Row {
  id: string;
  name: string;
  code: string;
  position: FootballPosition;
  photoUrl?: string;
  present: boolean;
}

type SaveState = "saved" | "saving" | "error";
const SAVE_DELAY = 700;

/** Tap a name = present, tap again = not. Changes are saved automatically a moment after the last tap. */
export function AttendanceForm({ matchId, rows }: { matchId: string; rows: Row[] }) {
  const router = useRouter();
  const [present, setPresent] = useState<Record<string, boolean>>(() => Object.fromEntries(rows.map((row) => [row.id, row.present])));
  const [query, setQuery] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [error, setError] = useState("");
  const unsaved = useRef(new Map<string, boolean>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const running = useRef<Promise<boolean> | null>(null);

  /** Send everything not saved yet; true once the server has it all */
  const flush = useCallback((): Promise<boolean> => {
    clearTimeout(timer.current);
    running.current ??= (async () => {
      while (unsaved.current.size > 0) {
        const batch = new Map(unsaved.current);
        let message = "";
        try {
          const result = await saveAttendanceChanges(matchId, [...batch].map(([profileId, value]) => ({ profileId, present: value })));
          if (!result?.ok) message = result?.message ?? "Gagal menyimpan.";
        } catch {
          message = "Tidak ada koneksi.";
        }
        if (message) {
          setError(message);
          setSaveState("error");
          return false;
        }
        // Keep names tapped again while saving
        for (const [id, value] of batch) if (unsaved.current.get(id) === value) unsaved.current.delete(id);
      }
      setSaveState("saved");
      return true;
    })().finally(() => {
      running.current = null;
    });
    return running.current;
  }, [matchId]);

  useEffect(() => {
    const waiting = unsaved.current;
    const warn = (event: BeforeUnloadEvent) => {
      if (waiting.size > 0) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      if (waiting.size > 0) void flush();
    };
  }, [flush]);

  const toggle = (id: string) => {
    const value = !present[id];
    setPresent((current) => ({ ...current, [id]: value }));
    unsaved.current.set(id, value);
    setSaveState("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), SAVE_DELAY);
  };

  const presentCount = rows.filter((row) => present[row.id]).length;
  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) => row.name.toLowerCase().includes(needle) || row.code.toLowerCase().includes(needle));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          <strong className="font-display text-3xl">{presentCount}</strong> <span className="text-mute">dari {rows.length} hadir</span>
        </p>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari nama"
          aria-label="Cari nama"
          className="h-11 w-full rounded-full border border-paper-line px-5 text-base sm:w-56 sm:text-sm"
        />
      </div>
      <p className="text-sm text-mute">Klik nama yang hadir. Klik lagi untuk membatalkan. Tersimpan otomatis.</p>

      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              aria-pressed={present[row.id]}
              onClick={() => toggle(row.id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors",
                present[row.id] ? "border-brand bg-brand text-night" : "border-paper-line bg-white hover:border-night/40",
              )}
            >
              <Avatar name={row.name} photoUrl={row.photoUrl} size="sm" className="rounded-full" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{row.name}</span>
                <span className={cn("block text-xs", present[row.id] ? "text-night/80" : "text-mute")}>
                  {present[row.id] ? "Hadir" : `${row.code} · ${positionLabels[row.position]}`}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p className="py-6 text-center text-sm text-mute">Tidak ada nama yang cocok.</p>}

      <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center justify-between gap-3 border-t border-paper-line bg-white px-5 py-4 sm:-mx-6 sm:px-6">
        <p role="status" className={cn("text-sm", saveState === "error" ? "font-semibold text-red-700" : "text-mute")}>
          {saveState === "saving" ? "Menyimpan…" : saveState === "error" ? `Belum tersimpan: ${error}` : "Semua tersimpan"}
          {saveState === "error" && (
            <button
              type="button"
              onClick={() => {
                setSaveState("saving");
                void flush();
              }}
              className="ml-3 underline underline-offset-4"
            >
              Coba lagi
            </button>
          )}
        </p>
        <button
          type="button"
          onClick={async () => {
            if (await flush()) router.push(`/admin/pertandingan/${matchId}/doorprize`);
          }}
          className={buttonClasses("dark")}
        >
          Doorprize
        </button>
      </div>
    </div>
  );
}
