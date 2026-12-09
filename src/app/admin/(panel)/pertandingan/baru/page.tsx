import { AdminPageHeader, Card } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { MatchForm, emptyMatch } from "../match-form";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Tambah pertandingan" };

export default async function NewMatchPage() {
  await requireAdmin();
  return (
    <>
      <AdminPageHeader title="Tambah pertandingan" back={{ href: "/admin/pertandingan", label: "Daftar pertandingan" }} />
      <Card>
        <MatchForm matchId={null} defaults={emptyMatch} />
      </Card>
    </>
  );
}
