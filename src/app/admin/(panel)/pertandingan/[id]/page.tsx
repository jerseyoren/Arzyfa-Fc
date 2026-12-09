import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, Card } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/admin";
import { MatchForm } from "../match-form";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Edit pertandingan" };

export default async function EditMatchPage({ params }: PageProps<"/admin/pertandingan/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data: match } = await supabase.from("matches").select("*").eq("id", id).maybeSingle();
  if (!match) notFound();

  return (
    <>
      <AdminPageHeader
        title={`vs ${match.opponent_name}`}
        back={{ href: `/admin/pertandingan?status=${match.status}`, label: "Daftar pertandingan" }}
        action={
          <Link href={`/admin/pertandingan/${match.id}/absensi`} className={buttonClasses("dark")}>
            Absensi pemain
          </Link>
        }
      />
      <Card>
        <MatchForm
          matchId={match.id}
          defaults={{
            opponentName: match.opponent_name,
            matchDate: match.match_date,
            startTime: match.start_time?.slice(0, 5) ?? "",
            endTime: match.end_time?.slice(0, 5) ?? "",
            venue: match.venue,
            matchType: match.match_type,
            competition: match.competition ?? "",
            playerQuota: match.player_quota?.toString() ?? "",
            notes: match.notes ?? "",
            status: match.status,
            isHome: match.is_home,
            goalsFor: match.goals_for?.toString() ?? "",
            goalsAgainst: match.goals_against?.toString() ?? "",
          }}
        />
      </Card>
    </>
  );
}
