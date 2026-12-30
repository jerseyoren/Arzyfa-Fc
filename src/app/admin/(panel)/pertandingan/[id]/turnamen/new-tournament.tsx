"use client";

import { useState, useTransition } from "react";
import { createTournament, type ActionState } from "@/app/admin/actions";
import { FormMessage, SelectInput, SubmitButton, TextArea, TextInput } from "@/components/admin/form-controls";
import { Card } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { bracketSlots, tournamentGames, tournamentSizes } from "@/lib/tournament";
import { cn } from "@/lib/utils";

export function NewTournament({ matchId, present, startOpen }: { matchId: string; present: Array<{ id: string; name: string }>; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [name, setName] = useState("");
  const [game, setGame] = useState("efootball");
  const [size, setSize] = useState<number>(16);
  const [picked, setPicked] = useState<string[]>([]);
  const [guestText, setGuestText] = useState("");
  const [state, setState] = useState<ActionState>(null);
  const [pending, startTransition] = useTransition();

  const guests = guestText
    .split(/[\n,]/)
    .map((guest) => guest.trim())
    .filter(Boolean);
  const total = picked.length + guests.length;
  const byes = bracketSlots(size) - size;
  const toggle = (id: string) => setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={cn(buttonClasses("dark"), "justify-self-start")}>
        + Turnamen baru
      </button>
    );
  }

  return (
    <Card title="Turnamen baru">
      <form
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(async () => setState(await createTournament(matchId, { name, game, size, memberIds: picked, guests })));
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput id="tournament-name" label="Nama turnamen" value={name} maxLength={60} placeholder="Contoh: Arzyfa eFootball Cup" onChange={(event) => setName(event.target.value)} required />
          <SelectInput
            id="tournament-game"
            label="Game"
            value={game}
            onChange={(event) => setGame(event.target.value)}
            options={Object.entries(tournamentGames).map(([value, label]) => ({ value, label }))}
          />
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Jumlah pemain</legend>
          <div className="flex flex-wrap gap-2">
            {tournamentSizes.map((value) => (
              <label
                key={value}
                className={cn(
                  "flex h-11 min-w-14 cursor-pointer items-center justify-center rounded-full border px-4 text-sm font-bold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand",
                  size === value ? "border-brand bg-brand text-night" : "border-paper-line bg-white hover:border-night/40",
                )}
              >
                <input type="radio" name="size" value={value} checked={size === value} onChange={() => setSize(value)} className="sr-only" />
                {value}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-mute">
            {size - 1} pertandingan. {byes > 0 ? `${byes} pemain langsung lolos babak pertama, dipilih acak.` : "Semua main di babak pertama."}
          </p>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Member yang hadir</legend>
          {present.length === 0 ? (
            <p className="text-sm text-mute">Belum ada yang ditandai hadir. Isi absensi dulu, atau ketik semua namanya di bawah.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {present.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  aria-pressed={picked.includes(member.id)}
                  onClick={() => toggle(member.id)}
                  className={cn(
                    "min-h-10 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
                    picked.includes(member.id) ? "border-brand bg-brand text-night" : "border-paper-line bg-white hover:border-night/40",
                  )}
                >
                  {member.name}
                </button>
              ))}
            </div>
          )}
        </fieldset>

        <TextArea
          id="tournament-guests"
          label="Ketik nama lain"
          rows={5}
          value={guestText}
          onChange={(event) => setGuestText(event.target.value)}
          hint="Satu nama per baris. Namanya tampil di situs publik, jadi cukup nama panggilan."
        />

        <FormMessage state={state} />
        <div className="flex flex-wrap items-center gap-4">
          <SubmitButton pending={pending} pendingText="Membuat bagan…">
            Acak & buat bagan
          </SubmitButton>
          <p role="status" className={cn("text-sm font-semibold", total === size ? "text-emerald-700" : "text-mute")}>
            {total} dari {size} pemain{total < size ? `, kurang ${size - total}` : total > size ? `, kelebihan ${total - size}` : ""}
          </p>
        </div>
      </form>
    </Card>
  );
}
