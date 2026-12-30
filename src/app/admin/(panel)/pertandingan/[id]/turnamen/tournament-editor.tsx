"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { deleteTournament, reshuffleTournament, saveTournamentResult, type ActionState } from "@/app/admin/actions";
import { Bracket } from "@/components/tournament/bracket";
import { buttonClasses } from "@/components/ui/button";
import { buildBracket, hasLaterResults, tournamentGames, type BracketMatch, type TournamentGame, type TournamentResults } from "@/lib/tournament";
import { cn } from "@/lib/utils";

const smallButton = "rounded-full border border-night-line px-4 py-2 text-xs font-semibold text-paper hover:border-paper/40 disabled:opacity-50";

export function TournamentEditor({ id, name, game, players, results }: { id: string; name: string; game: TournamentGame; players: string[]; results: TournamentResults }) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [state, setState] = useState<ActionState>(null);
  const [pending, startTransition] = useTransition();
  const open = openKey ? (buildBracket(players.length, results).flat().find((match) => match.key === openKey) ?? null) : null;
  const started = Object.keys(results).length > 0;

  const run = (action: () => Promise<ActionState>, closeOnSuccess = false) =>
    startTransition(async () => {
      const result = await action();
      setState(result);
      if (closeOnSuccess && result?.ok) setOpenKey(null);
    });

  return (
    <section className="rounded-2xl bg-night p-5 text-paper sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl uppercase leading-none">{name}</h2>
          <p className="mt-2 text-sm text-mute-dark">
            {tournamentGames[game]} · {players.length} pemain. Klik laga untuk mengisi skor.
          </p>
        </div>
        <div className="flex gap-2">
          {!started && (
            <button type="button" disabled={pending} onClick={() => run(() => reshuffleTournament(id))} className={smallButton}>
              Acak ulang
            </button>
          )}
          <button
            type="button"
            disabled={pending}
            onClick={() => window.confirm(`Hapus turnamen "${name}" beserta semua skornya? Ini tidak bisa dikembalikan.`) && run(() => deleteTournament(id))}
            className={smallButton}
          >
            Hapus
          </button>
        </div>
      </div>

      {state && (
        <p role={state.ok ? "status" : "alert"} className={cn("mb-4 text-sm font-semibold", state.ok ? "text-emerald-300" : "text-red-300")}>
          {state.message}
        </p>
      )}

      {open && open.slots[0] !== null && open.slots[1] !== null && (
        <ScoreForm
          key={open.key}
          match={open}
          names={[players[open.slots[0]]!, players[open.slots[1]]!]}
          affectsLater={hasLaterResults(players.length, results, open.key)}
          pending={pending}
          onClose={() => setOpenKey(null)}
          onSave={(score) => run(() => saveTournamentResult(id, open.key, score), true)}
        />
      )}

      <Bracket
        players={players}
        results={results}
        label={`Bagan ${name}`}
        renderMatch={(match, content) =>
          match.bye || match.slots.includes(null) ? (
            content
          ) : (
            <button
              type="button"
              aria-expanded={openKey === match.key}
              aria-label={`Isi skor ${players[match.slots[0]!]} lawan ${players[match.slots[1]!]}`}
              onClick={() => {
                setState(null);
                setOpenKey(match.key);
              }}
              className={cn("block w-full rounded-lg ring-brand hover:ring-1", openKey === match.key && "ring-2")}
            >
              {content}
            </button>
          )
        }
      />
    </section>
  );
}

function ScoreForm({
  match,
  names,
  affectsLater,
  pending,
  onClose,
  onSave,
}: {
  match: BracketMatch;
  names: [string, string];
  affectsLater: boolean;
  pending: boolean;
  onClose: () => void;
  onSave: (score: { a: number; b: number; penaltyWinner: number | null } | null) => void;
}) {
  const [scores, setScores] = useState<[string, string]>([match.result?.a.toString() ?? "", match.result?.b.toString() ?? ""]);
  const [penaltyWinner, setPenaltyWinner] = useState<number | null>(match.result && match.result.a === match.result.b ? match.result.w : null);
  const [error, setError] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const draw = scores[0] !== "" && scores[1] !== "" && Number(scores[0]) === Number(scores[1]);

  useEffect(() => {
    form.current?.scrollIntoView({ block: "nearest" });
    form.current?.querySelector("input")?.focus({ preventScroll: true });
  }, []);

  return (
    <form
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        if (!scores.every((score) => /^\d{1,2}$/.test(score))) return setError("Isi kedua skor dengan angka 0–99.");
        if (draw && penaltyWinner === null) return setError("Skornya seri. Pilih pemenang adu penalti.");
        setError("");
        onSave({ a: Number(scores[0]), b: Number(scores[1]), penaltyWinner: draw ? penaltyWinner : null });
      }}
      className="mb-6 max-w-lg scroll-mt-4 rounded-xl border border-night-line bg-night-2 p-4"
    >
      {names.map((name, side) => (
        <label key={side} className="mb-2 flex items-center justify-between gap-4">
          <span className="min-w-0 truncate font-semibold">{name}</span>
          <input
            inputMode="numeric"
            maxLength={2}
            value={scores[side]}
            onChange={(event) => {
              const value = event.target.value.replace(/\D/g, "");
              setScores((current) => (side === 0 ? [value, current[1]] : [current[0], value]));
            }}
            aria-label={`Skor ${name}`}
            className="h-12 w-16 shrink-0 rounded-xl border border-night-line bg-night text-center text-xl font-bold tabular-nums focus:border-brand focus:outline-none"
          />
        </label>
      ))}

      {draw && (
        <fieldset className="mt-3">
          <legend className="mb-2 text-sm text-mute-dark">Menang adu penalti</legend>
          <div className="flex flex-wrap gap-2">
            {names.map((name, side) => (
              <button
                key={side}
                type="button"
                aria-pressed={penaltyWinner === side}
                onClick={() => setPenaltyWinner(side)}
                className={cn("max-w-full truncate rounded-full border px-4 py-2 text-sm font-semibold", penaltyWinner === side ? "border-brand bg-brand text-night" : "border-night-line")}
              >
                {name}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {affectsLater && <p className="mt-3 text-xs text-mute-dark">Kalau pemenangnya berubah, hasil babak berikutnya di jalur ini ikut terhapus.</p>}
      {error && (
        <p role="alert" className="mt-3 text-sm font-semibold text-red-300">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="submit" disabled={pending} className={buttonClasses("primary")}>
          {pending ? "Menyimpan…" : "Simpan skor"}
        </button>
        <button type="button" onClick={onClose} className={smallButton}>
          Tutup
        </button>
        {match.result && (
          <button type="button" disabled={pending} onClick={() => onSave(null)} className={smallButton}>
            Hapus hasil
          </button>
        )}
      </div>
    </form>
  );
}
