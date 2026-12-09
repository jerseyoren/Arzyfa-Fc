"use client";

import { useMemo, useState, useTransition } from "react";
import { saveGames, type ActionState } from "@/app/admin/actions";
import { FormMessage } from "@/components/admin/form-controls";
import { Button } from "@/components/ui/button";
import { computeStandings, gameStages } from "@/lib/match-format";
import type { MatchGame, MatchTeam } from "@/types/domain";

interface Row {
  key: number;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: string;
  awayScore: string;
  stage: string;
}

let nextKey = 1;

const inputClasses = "h-10 rounded-lg border border-paper-line bg-white px-2 text-sm focus:border-night focus:outline-none focus:ring-2 focus:ring-brand/40";

export function GamesEditor({ matchId, teams, initialGames, isCup }: { matchId: string; teams: MatchTeam[]; initialGames: MatchGame[]; isCup: boolean }) {
  const [rows, setRows] = useState<Row[]>(() =>
    initialGames.map((game) => ({
      key: nextKey++,
      homeTeamId: game.homeTeamId,
      awayTeamId: game.awayTeamId,
      homeScore: String(game.homeScore),
      awayScore: String(game.awayScore),
      stage: game.stage ?? "",
    })),
  );
  const [state, setState] = useState<ActionState>(null);
  const [pending, startTransition] = useTransition();

  const update = (key: number, patch: Partial<Row>) => setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const addRow = () =>
    setRows((current) => [
      ...current,
      { key: nextKey++, homeTeamId: teams[0]?.id ?? "", awayTeamId: teams[1]?.id ?? "", homeScore: "", awayScore: "", stage: isCup ? "Grup" : "" },
    ]);
  const removeRow = (key: number) => setRows((current) => current.filter((row) => row.key !== key));

  /** Every team plays every other team once */
  const fillRoundRobin = () => {
    if (rows.length > 0 && !confirm("Ganti daftar laga dengan jadwal setengah kompetisi (semua tim saling bertemu)?")) return;
    const generated: Row[] = [];
    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        generated.push({ key: nextKey++, homeTeamId: teams[i]!.id, awayTeamId: teams[j]!.id, homeScore: "", awayScore: "", stage: isCup ? "Grup" : "" });
      }
    }
    setRows(generated);
  };

  // Live standings preview: only games with complete scores
  const completeGames: MatchGame[] = useMemo(
    () =>
      rows
        .filter((row) => row.homeScore !== "" && row.awayScore !== "" && row.homeTeamId !== row.awayTeamId)
        .map((row, index) => ({
          id: String(row.key),
          homeTeamId: row.homeTeamId,
          awayTeamId: row.awayTeamId,
          homeScore: Number(row.homeScore),
          awayScore: Number(row.awayScore),
          stage: row.stage || undefined,
          order: index + 1,
        })),
    [rows],
  );
  const standings = computeStandings(teams, completeGames);

  const onSave = () => {
    const incomplete = rows.findIndex((row) => row.homeScore === "" || row.awayScore === "");
    if (incomplete !== -1) {
      setState({ ok: false, message: `Laga ${incomplete + 1}: isi kedua skor, atau hapus laganya.` });
      return;
    }
    startTransition(async () => {
      setState(
        await saveGames(
          matchId,
          rows.map((row) => ({
            homeTeamId: row.homeTeamId,
            awayTeamId: row.awayTeamId,
            homeScore: Number(row.homeScore),
            awayScore: Number(row.awayScore),
            stage: row.stage || null,
          })),
        ),
      );
    });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <section className="rounded-2xl border border-paper-line bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl uppercase">Daftar laga</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={fillRoundRobin} className="h-9 rounded-full border border-paper-line px-4 text-xs font-semibold hover:border-night/40">
              Isi otomatis: semua tim saling bertemu
            </button>
            <button type="button" onClick={addRow} className="h-9 rounded-full bg-night px-4 text-xs font-semibold text-paper">
              + Tambah laga
            </button>
          </div>
        </div>

        <FormMessage state={state} />

        {rows.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-paper-line px-4 py-8 text-center text-sm text-mute">
            Belum ada laga. Klik “Isi otomatis” atau “+ Tambah laga”.
          </p>
        ) : (
          <ol className="mt-4 space-y-3">
            {rows.map((row, index) => (
              <li key={row.key} className="rounded-xl border border-paper-line p-3">
                <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-[0.14em] text-mute">
                  <span>Laga {index + 1}</span>
                  <button type="button" onClick={() => removeRow(row.key)} className="font-semibold normal-case tracking-normal text-red-700 hover:underline">
                    Hapus
                  </button>
                </div>
                <div className="grid grid-cols-[1fr_64px_auto_64px_1fr] items-center gap-2">
                  <select aria-label={`Laga ${index + 1}: tim pertama`} value={row.homeTeamId} onChange={(event) => update(row.key, { homeTeamId: event.target.value })} className={inputClasses}>
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                  <input aria-label={`Laga ${index + 1}: skor tim pertama`} type="number" min={0} max={99} inputMode="numeric" value={row.homeScore} onChange={(event) => update(row.key, { homeScore: event.target.value })} className={`${inputClasses} text-center font-display text-lg`} />
                  <span className="text-mute">–</span>
                  <input aria-label={`Laga ${index + 1}: skor tim kedua`} type="number" min={0} max={99} inputMode="numeric" value={row.awayScore} onChange={(event) => update(row.key, { awayScore: event.target.value })} className={`${inputClasses} text-center font-display text-lg`} />
                  <select aria-label={`Laga ${index + 1}: tim kedua`} value={row.awayTeamId} onChange={(event) => update(row.key, { awayTeamId: event.target.value })} className={inputClasses}>
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                </div>
                {row.homeTeamId === row.awayTeamId && <p className="mt-2 text-xs font-medium text-red-700">Pilih dua tim yang berbeda.</p>}
                <label className="mt-2 flex items-center gap-2 text-xs text-mute">
                  Babak
                  <select value={row.stage} onChange={(event) => update(row.key, { stage: event.target.value })} className={`${inputClasses} h-8 text-xs`}>
                    <option value="">–</option>
                    {gameStages.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>
                </label>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-6 border-t border-paper-line pt-5">
          <Button onClick={onSave} disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan skor"}
          </Button>
        </div>
      </section>

      <aside className="h-fit rounded-2xl border border-paper-line bg-white p-5 sm:p-6 xl:sticky xl:top-6">
        <h2 className="font-display text-2xl uppercase">Klasemen</h2>
        <p className="mt-1 text-xs text-mute">Dihitung otomatis: menang 3, seri 1, kalah 0. Jika ada laga “Final”, pemenangnya juara.</p>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-[11px] uppercase tracking-[0.12em] text-mute">
              <th scope="col" className="pb-2 text-left font-semibold">#</th>
              <th scope="col" className="pb-2 text-left font-semibold">Tim</th>
              <th scope="col" className="pb-2 text-right font-semibold">Main</th>
              <th scope="col" className="pb-2 text-right font-semibold">SG</th>
              <th scope="col" className="pb-2 text-right font-semibold">Poin</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((row) => (
              <tr key={row.team.id} className="border-t border-paper-line">
                <td className="py-2 tabular-nums">{completeGames.length > 0 ? row.position : "–"}</td>
                <td className="py-2 font-semibold">
                  {row.team.name}
                  {completeGames.length > 0 && row.position === 1 && <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase text-night">Juara</span>}
                </td>
                <td className="py-2 text-right tabular-nums">{row.played}</td>
                <td className="py-2 text-right tabular-nums">{row.goalsFor - row.goalsAgainst}</td>
                <td className="py-2 text-right font-display text-lg tabular-nums">{row.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </aside>
    </div>
  );
}
