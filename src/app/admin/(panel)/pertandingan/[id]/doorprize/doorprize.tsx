"use client";

import { useEffect, useRef, useState } from "react";
import { cancelDoorprize, drawDoorprize } from "@/app/admin/actions";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Wheel } from "./wheel";

interface Entrant {
  id: string;
  name: string;
}
interface Winner {
  id: string;
  profileId: string;
  name: string;
  prize: string;
}

const SPIN_MS = 6000;

export function Doorprize({ matchId, present, savedWinners }: { matchId: string; present: Entrant[]; savedWinners: Winner[] }) {
  const [winners, setWinners] = useState(savedWinners);
  const [prize, setPrize] = useState("");
  const [phase, setPhase] = useState<"idle" | "drawing" | "spinning" | "revealed">("idle");
  /** Names on the wheel while it spins and while the winner is shown */
  const [frozen, setFrozen] = useState<Entrant[] | null>(null);
  const [rotation, setRotation] = useState(0);
  const [latest, setLatest] = useState<Winner | null>(null);
  const [message, setMessage] = useState("");
  const [bigScreen, setBigScreen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Fresh data from the server (e.g. attendance changed on another page) replaces the list, but never mid-spin
  const serverKey = savedWinners.map((winner) => winner.id).join();
  const [seenKey, setSeenKey] = useState(serverKey);
  if (serverKey !== seenKey && (phase === "idle" || phase === "revealed")) {
    setSeenKey(serverKey);
    setWinners(savedWinners);
  }

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!bigScreen) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setBigScreen(false);
    window.addEventListener("keydown", close);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", close);
      document.body.style.overflow = "";
    };
  }, [bigScreen]);

  const won = new Set(winners.map((winner) => winner.profileId));
  const pool = present.filter((entrant) => !won.has(entrant.id));
  const onWheel = frozen ?? pool;
  const busy = phase === "drawing" || phase === "spinning";

  const spin = async () => {
    if (busy || pool.length === 0) return;
    setMessage("");
    setLatest(null);
    setFrozen(pool);
    setPhase("drawing");
    const prizeName = prize.trim();
    let result: Awaited<ReturnType<typeof drawDoorprize>>;
    try {
      result = await drawDoorprize(matchId, prizeName);
    } catch {
      result = { ok: false, message: "Koneksi terputus. Muat ulang halaman untuk melihat apakah pemenangnya sudah tercatat." };
    }
    if (!result.ok) {
      setMessage(result.message);
      setFrozen(null);
      setPhase("idle");
      return;
    }

    const winner: Winner = { id: result.draw.id, profileId: result.draw.profileId, name: result.draw.name, prize: prizeName };
    // Marked present on another device after this page was opened: still show the name on the wheel
    const names = pool.some((entrant) => entrant.id === winner.profileId) ? pool : [...pool, { id: winner.profileId, name: winner.name }];
    setFrozen(names);
    const slice = 360 / names.length;
    const target = 360 - (names.findIndex((entrant) => entrant.id === winner.profileId) + 0.5) * slice;
    setRotation((current) => current - (current % 360) + 360 * 6 + target);
    setPhase("spinning");

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = setTimeout(
      () => {
        setWinners((current) => (current.some((item) => item.id === winner.id) ? current : [...current, winner]));
        setLatest(winner);
        setPhase("revealed");
      },
      still ? 50 : SPIN_MS + 150,
    );
  };

  const cancel = async (winner: Winner) => {
    if (busy || !window.confirm(`Batalkan kemenangan ${winner.name}? Namanya kembali masuk roda.`)) return;
    const result = await cancelDoorprize(winner.id);
    if (!result?.ok) return setMessage(result?.message ?? "Gagal membatalkan.");
    setWinners((current) => current.filter((item) => item.id !== winner.id));
    if (latest?.id === winner.id) setLatest(null);
    setFrozen(null);
  };

  return (
    <div className={cn("bg-night text-paper", bigScreen ? "fixed inset-0 z-50 overflow-y-auto p-4 sm:p-8" : "rounded-2xl p-5 sm:p-8")}>
      <div className={cn("mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-12", bigScreen && "min-h-full")}>
        <Wheel
          names={onWheel.map((entrant) => entrant.name)}
          rotation={rotation}
          spinMs={phase === "spinning" ? SPIN_MS : 0}
          highlight={phase === "revealed" && latest ? onWheel.findIndex((entrant) => entrant.id === latest.profileId) : null}
        />

        <div>
          <div aria-live="polite" className="min-h-28">
            {latest ? (
              <>
                <p className="text-sm font-bold text-brand">Selamat{latest.prize ? `, kamu dapat ${latest.prize}` : ""}</p>
                <p className="mt-2 break-words font-display text-5xl uppercase leading-none sm:text-6xl">{latest.name}</p>
              </>
            ) : (
              <p className="font-display text-4xl uppercase leading-none sm:text-5xl">{busy ? "Diundi…" : `${pool.length} nama di roda`}</p>
            )}
          </div>

          <label htmlFor="prize" className="mb-1.5 mt-4 block text-sm font-semibold">
            Hadiah (opsional)
          </label>
          <input
            id="prize"
            value={prize}
            maxLength={80}
            disabled={busy}
            onChange={(event) => setPrize(event.target.value)}
            placeholder="Contoh: Jersey"
            className="h-12 w-full rounded-xl border border-night-line bg-night-2 px-4 text-base text-paper placeholder:text-mute-dark focus:border-brand focus:outline-none"
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={spin} disabled={busy || pool.length === 0} className={buttonClasses("primary")}>
              {latest ? "Putar lagi" : "Putar"}
            </button>
            <button type="button" onClick={() => setBigScreen((value) => !value)} className={buttonClasses("outline-light")}>
              {bigScreen ? "Tutup layar penuh" : "Layar penuh"}
            </button>
          </div>
          {message && (
            <p role="alert" className="mt-4 rounded-xl border border-red-400/50 px-4 py-3 text-sm text-red-200">
              {message}
            </p>
          )}

          <h2 className="mt-8 text-sm font-bold text-mute-dark">Pemenang</h2>
          {winners.length === 0 ? (
            <p className="mt-2 text-sm text-mute-dark">Belum ada. Satu nama hanya bisa menang sekali di pertandingan ini.</p>
          ) : (
            <ol className="mt-2 border-t border-night-line">
              {winners.map((winner) => (
                <li key={winner.id} className="flex items-center justify-between gap-3 border-b border-night-line py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{winner.name}</span>
                    {winner.prize && <span className="block truncate text-sm text-mute-dark">{winner.prize}</span>}
                  </span>
                  <button
                    type="button"
                    onClick={() => cancel(winner)}
                    disabled={busy}
                    aria-label={`Batalkan kemenangan ${winner.name}`}
                    className="shrink-0 py-2 text-xs text-mute-dark underline-offset-4 hover:text-paper hover:underline"
                  >
                    Batalkan
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
