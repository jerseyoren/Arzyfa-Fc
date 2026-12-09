import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, formatDate } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { MATCH_EVENT_SELECT, toMatchEvent, type MatchEventRow } from "@/lib/data/match-mapper";
import { matchFormats } from "@/lib/match-format";
import { GamesEditor } from "./games-editor";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Skor & klasemen" };

export default async function MatchScoresPage({ params }: PageProps<"/admin/pertandingan/[id]/skor">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("matches").select(MATCH_EVENT_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound();
  const event = toMatchEvent(data as unknown as MatchEventRow);
  const format = matchFormats[event.format];

  return (
    <>
      <AdminPageHeader
        title="Skor & klasemen"
        description={`${format.label} · ${formatDate(event.matchDate)} · ${event.venue}`}
        back={{ href: `/admin/pertandingan/${event.id}`, label: "Detail pertandingan" }}
      />
      {event.status !== "completed" && (
        <p className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Skor boleh diisi sekarang, tapi hasilnya baru tampil di situs setelah status pertandingan diubah ke <strong>Selesai</strong>.{" "}
          <Link href={`/admin/pertandingan/${event.id}`} className="font-semibold underline">
            Ubah status
          </Link>
        </p>
      )}
      <GamesEditor matchId={event.id} teams={event.teams} initialGames={event.games} isCup={event.format === "internal_cup"} />
    </>
  );
}
