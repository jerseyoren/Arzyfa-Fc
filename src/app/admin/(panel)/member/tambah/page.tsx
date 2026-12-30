import { AdminPageHeader, Card } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { MemberForm } from "../[id]/member-form";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Tambah member" };

export default async function AddMemberPage() {
  await requireAdmin();
  return (
    <>
      <AdminPageHeader
        title="Tambah member"
        description="Untuk member lama yang tidak lewat formulir pendaftaran. Nomor member dibuat otomatis dan tidak bisa dipakai ulang."
        back={{ href: "/admin/member", label: "Daftar member" }}
      />
      <Card className="max-w-3xl">
        <MemberForm
          profileId={null}
          defaults={{ displayName: "", position: "MID", dominantFoot: "kanan", status: "active", isPublic: true, fullName: "", whatsapp: "", birthDate: "", city: "" }}
        />
      </Card>
    </>
  );
}
