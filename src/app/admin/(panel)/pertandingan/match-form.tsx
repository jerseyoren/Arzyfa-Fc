"use client";

import { useState } from "react";
import { deleteMatch, saveMatch, type ActionState } from "@/app/admin/actions";
import { FormMessage, SelectInput, SubmitButton, TextArea, TextInput, useActionForm } from "@/components/admin/form-controls";
import { formatOrder, internalTeamSuggestions, matchFormats } from "@/lib/match-format";
import type { MatchFormat } from "@/types/domain";

export interface MatchDefaults {
  format: MatchFormat;
  /** Team names in order (external formats: includes "Arzyfa FC" at arzyfaPosition) */
  teams: string[];
  /** External formats: Arzyfa's position (1 = written first) */
  arzyfaPosition: number;
  matchDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  competition: string;
  playerQuota: string;
  notes: string;
  status: string;
  /** Two-team formats: score per team (in team order) */
  scores: [string, string];
  hasGames: boolean;
}

export const emptyMatch: MatchDefaults = {
  format: "sparring",
  teams: ["Arzyfa FC", ""],
  arzyfaPosition: 1,
  matchDate: "",
  startTime: "",
  endTime: "",
  venue: "",
  competition: "",
  playerQuota: "",
  notes: "",
  status: "upcoming",
  scores: ["", ""],
  hasGames: false,
};

const statusOptions = [
  { value: "upcoming", label: "Akan datang" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

/** Team names that fit the chosen format (keeping names already typed where possible) */
function teamsFor(format: MatchFormat, count: number, current: string[], currentFormat: MatchFormat): string[] {
  const info = matchFormats[format];
  const wasInternal = matchFormats[currentFormat].internal;
  if (info.internal) {
    const base = wasInternal ? current : [];
    return Array.from({ length: count }, (_, index) => base[index] ?? internalTeamSuggestions[index] ?? "");
  }
  const opponents = wasInternal ? [] : current.filter((name) => name !== "Arzyfa FC");
  return ["Arzyfa FC", ...Array.from({ length: count - 1 }, (_, index) => opponents[index] ?? "")];
}

export function MatchForm({ matchId, defaults }: { matchId: string | null; defaults: MatchDefaults }) {
  const { state, pending, onSubmit } = useActionForm((formData) => saveMatch(matchId, null, formData));
  const [format, setFormat] = useState<MatchFormat>(defaults.format);
  const [teams, setTeams] = useState<string[]>(defaults.teams);
  const [arzyfaPosition, setArzyfaPosition] = useState(defaults.arzyfaPosition);
  const [status, setStatus] = useState(defaults.status);
  const [deleteState, setDeleteState] = useState<ActionState>(null);
  const errors = state?.errors ?? {};
  const info = matchFormats[format];
  const formatChanged = matchId !== null && defaults.hasGames && (format !== defaults.format || teams.length !== defaults.teams.length);

  const changeFormat = (next: MatchFormat) => {
    const count = matchFormats[next].minTeams === matchFormats[next].maxTeams ? matchFormats[next].minTeams : Math.max(4, matchFormats[next].minTeams);
    setTeams(teamsFor(next, count, teams, format));
    setFormat(next);
    setArzyfaPosition(1);
  };

  const changeTeamCount = (count: number) => setTeams(teamsFor(format, count, teams, format));

  const onDelete = async () => {
    if (!matchId) return;
    if (!confirm("Hapus pertandingan ini beserta skor dan data absensinya? Ini tidak bisa dibatalkan.")) return;
    setDeleteState(await deleteMatch(matchId));
  };

  // Display order for the two-team score fields
  const orderedTeams =
    !info.internal && info.maxTeams === 2
      ? arzyfaPosition === 1
        ? [teams[0] ?? "Arzyfa FC", teams[1] ?? ""]
        : [teams[1] ?? "", teams[0] ?? "Arzyfa FC"]
      : teams;

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <FormMessage state={state ?? deleteState} />
      <input type="hidden" name="format" value={format} />
      <input type="hidden" name="teamCount" value={teams.length} />
      <input type="hidden" name="arzyfaPosition" value={arzyfaPosition} />

      {/* ---- Format ---- */}
      <fieldset>
        <legend className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-mute">Format pertandingan</legend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {formatOrder.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => changeFormat(value)}
              aria-pressed={format === value}
              className={`rounded-xl border p-3 text-left transition-colors ${format === value ? "border-night bg-night text-paper" : "border-paper-line bg-white hover:border-night/40"}`}
            >
              <span className="block text-sm font-bold">{matchFormats[value].label}</span>
              <span className={`block text-xs ${format === value ? "text-paper/70" : "text-mute"}`}>{matchFormats[value].description}</span>
            </button>
          ))}
        </div>
        {formatChanged && (
          <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Mengubah format atau jumlah tim akan <strong>menghapus skor laga</strong> yang sudah diisi untuk pertandingan ini.
          </p>
        )}
      </fieldset>

      {/* ---- Teams ---- */}
      <fieldset className="space-y-4">
        <legend className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-mute">Tim ({teams.length})</legend>
        {info.minTeams !== info.maxTeams && (
          <SelectInput
            id="teamCountSelect"
            label="Jumlah tim"
            value={String(teams.length)}
            onChange={(event) => changeTeamCount(Number(event.target.value))}
            options={Array.from({ length: info.maxTeams - info.minTeams + 1 }, (_, index) => {
              const count = info.minTeams + index;
              return { value: String(count), label: `${count} tim` };
            })}
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {teams.map((name, index) => {
            const isArzyfaSlot = !info.internal && index === 0;
            return (
              <TextInput
                key={`${format}-${index}`}
                id={`team-${index}`}
                name={`team:${index}`}
                label={isArzyfaSlot ? "Tim kita" : info.internal ? `Tim internal ${index + 1}` : `Tim lawan ${index}`}
                value={name}
                readOnly={isArzyfaSlot}
                list={info.internal ? "internal-teams" : undefined}
                placeholder={info.internal ? "mis. Orange" : "Nama tim lawan"}
                onChange={(event) => setTeams((current) => current.map((value, i) => (i === index ? event.target.value : value)))}
                error={errors[`team:${index}`]}
                required
              />
            );
          })}
        </div>
        <datalist id="internal-teams">
          {internalTeamSuggestions.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        {errors.teams && <p className="text-sm font-medium text-red-700">{errors.teams}</p>}
        {!info.internal && info.maxTeams === 2 && (
          <SelectInput
            id="arzyfaPositionSelect"
            label="Arzyfa sebagai"
            value={String(arzyfaPosition)}
            onChange={(event) => setArzyfaPosition(Number(event.target.value))}
            options={[
              { value: "1", label: "Tuan rumah (ditulis duluan)" },
              { value: "2", label: "Tamu (lawan ditulis duluan)" },
            ]}
          />
        )}
        <TextInput id="competition" name="competition" label="Kompetisi / nama acara (opsional)" placeholder="mis. Mini Soccer Super League Series 3" defaultValue={defaults.competition} error={errors.competition} />
      </fieldset>

      {/* ---- Time & place ---- */}
      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-mute">Waktu & tempat</legend>
        <TextInput id="matchDate" name="matchDate" type="date" label="Tanggal" defaultValue={defaults.matchDate} error={errors.matchDate} required />
        <TextInput id="startTime" name="startTime" type="time" label="Jam mulai (opsional)" defaultValue={defaults.startTime} error={errors.startTime} />
        <TextInput id="endTime" name="endTime" type="time" label="Jam selesai (opsional)" defaultValue={defaults.endTime} error={errors.endTime} />
        <div className="sm:col-span-2">
          <TextInput id="venue" name="venue" label="Lokasi / lapangan" defaultValue={defaults.venue} error={errors.venue} required />
        </div>
        <TextInput id="playerQuota" name="playerQuota" type="number" min={1} max={60} label="Kuota pemain (opsional)" defaultValue={defaults.playerQuota} error={errors.playerQuota} />
        <div className="sm:col-span-3">
          <TextArea id="notes" name="notes" rows={3} maxLength={1000} label="Catatan (opsional, tampil di situs)" defaultValue={defaults.notes} error={errors.notes} />
        </div>
      </fieldset>

      {/* ---- Status & score ---- */}
      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-mute">Status & hasil</legend>
        <SelectInput id="status" name="status" label="Status" value={status} onChange={(event) => setStatus(event.target.value)} options={statusOptions} error={errors.status} />
        {info.maxTeams === 2 ? (
          status === "completed" ? (
            <>
              <TextInput id="score0" name="score:0" type="number" min={0} max={99} label={`Skor ${orderedTeams[0] || "tim 1"}`} defaultValue={defaults.scores[0]} />
              <TextInput id="score1" name="score:1" type="number" min={0} max={99} label={`Skor ${orderedTeams[1] || "tim 2"}`} defaultValue={defaults.scores[1]} />
              <p className="text-xs text-mute sm:col-span-3">Kosongkan skor kalau hasilnya belum mau ditampilkan.</p>
            </>
          ) : (
            <p className="self-end pb-3 text-xs text-mute sm:col-span-2">Skor bisa diisi setelah status diubah ke “Selesai”.</p>
          )
        ) : (
          <p className="self-end pb-3 text-sm text-mute sm:col-span-2">
            Skor tiap laga ({info.label}) diisi di halaman <strong>Skor & klasemen</strong> setelah pertandingan disimpan.
          </p>
        )}
        {errors.score && <p className="text-sm font-medium text-red-700 sm:col-span-3">{errors.score}</p>}
      </fieldset>

      <div className="flex flex-wrap items-center gap-3 border-t border-paper-line pt-6">
        <SubmitButton pending={pending}>{matchId ? "Simpan perubahan" : "Tambah pertandingan"}</SubmitButton>
        {matchId && (
          <button type="button" onClick={onDelete} className="px-3 text-sm font-semibold text-red-700 underline-offset-4 hover:underline">
            Hapus pertandingan
          </button>
        )}
      </div>
    </form>
  );
}
