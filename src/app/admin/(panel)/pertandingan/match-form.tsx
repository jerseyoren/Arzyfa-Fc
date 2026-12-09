"use client";

import { useState } from "react";
import { deleteMatch, saveMatch, type ActionState } from "@/app/admin/actions";
import { FormMessage, SelectInput, SubmitButton, TextArea, TextInput, useActionForm } from "@/components/admin/form-controls";

export interface MatchDefaults {
  opponentName: string;
  matchDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  matchType: string;
  competition: string;
  playerQuota: string;
  notes: string;
  status: string;
  isHome: boolean;
  goalsFor: string;
  goalsAgainst: string;
}

export const emptyMatch: MatchDefaults = {
  opponentName: "",
  matchDate: "",
  startTime: "",
  endTime: "",
  venue: "",
  matchType: "Sparring",
  competition: "",
  playerQuota: "",
  notes: "",
  status: "upcoming",
  isHome: true,
  goalsFor: "",
  goalsAgainst: "",
};

const statusOptions = [
  { value: "upcoming", label: "Akan datang" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

const matchTypes = ["Sparring", "Fun Match", "Liga", "Turnamen", "Latihan", "Pertandingan"];

export function MatchForm({ matchId, defaults }: { matchId: string | null; defaults: MatchDefaults }) {
  const { state, pending, onSubmit } = useActionForm((formData) => saveMatch(matchId, null, formData));
  const [status, setStatus] = useState(defaults.status);
  const [deleteState, setDeleteState] = useState<ActionState>(null);
  const errors = state?.errors ?? {};

  const onDelete = async () => {
    if (!matchId) return;
    if (!confirm("Hapus pertandingan ini beserta data absensinya? Ini tidak bisa dibatalkan.")) return;
    setDeleteState(await deleteMatch(matchId));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <FormMessage state={state ?? deleteState} />

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-mute">Pertandingan</legend>
        <TextInput id="opponentName" name="opponentName" label="Nama lawan" defaultValue={defaults.opponentName} error={errors.opponentName} required />
        <div>
          <TextInput id="matchType" name="matchType" label="Jenis" list="match-types" defaultValue={defaults.matchType} error={errors.matchType} required />
          <datalist id="match-types">
            {matchTypes.map((type) => (
              <option key={type} value={type} />
            ))}
          </datalist>
        </div>
        <TextInput id="competition" name="competition" label="Kompetisi (opsional)" placeholder="mis. Mini Soccer Super League Series 3" defaultValue={defaults.competition} error={errors.competition} />
        <SelectInput id="isHome" name="isHome" label="Arzyfa sebagai" defaultValue={defaults.isHome ? "home" : "away"} options={[{ value: "home", label: "Tuan rumah (ditulis duluan)" }, { value: "away", label: "Tamu (lawan ditulis duluan)" }]} />
      </fieldset>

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

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-mute">Status & hasil</legend>
        <SelectInput id="status" name="status" label="Status" value={status} onChange={(event) => setStatus(event.target.value)} options={statusOptions} error={errors.status} />
        {status === "completed" ? (
          <>
            <TextInput id="goalsFor" name="goalsFor" type="number" min={0} label="Gol Arzyfa" defaultValue={defaults.goalsFor} />
            <TextInput id="goalsAgainst" name="goalsAgainst" type="number" min={0} label="Gol lawan" defaultValue={defaults.goalsAgainst} />
            <p className="text-xs text-mute sm:col-span-3">Kosongkan skor kalau hasilnya belum mau ditampilkan. Hasil tampil di bagian “Laga terakhir”.</p>
          </>
        ) : (
          <p className="self-end pb-3 text-xs text-mute sm:col-span-2">Skor bisa diisi setelah status diubah ke “Selesai”.</p>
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
