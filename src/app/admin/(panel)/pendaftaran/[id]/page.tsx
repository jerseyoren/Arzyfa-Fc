import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, Badge, Card, ageFrom, formatDate, formatDateTime } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { footLabels, positionLabels, registrationStatusLabels } from "@/lib/labels";
import type { DominantFoot, FootballPosition, RegistrationStatus } from "@/types/domain";
import { RegistrationActions } from "./registration-actions";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Detail pendaftaran" };

export default async function RegistrationDetailPage({ params }: PageProps<"/admin/pendaftaran/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const { data: registration } = await supabase.from("registrations").select("*").eq("id", id).maybeSingle();
  if (!registration) notFound();

  const [{ data: signed }, profileResult] = await Promise.all([
    supabase.storage.from("registration-photos").createSignedUrl(registration.photo_path, 60 * 60),
    registration.profile_id
      ? supabase.from("profiles").select("id, member_code").eq("id", registration.profile_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const profile = profileResult.data as { id: string; member_code: string } | null;
  const status = registration.status as RegistrationStatus;

  const facts = [
    ["Nomor WhatsApp", `+${registration.whatsapp}`],
    ["Tanggal lahir", `${formatDate(registration.birth_date)} (${ageFrom(registration.birth_date)} tahun)`],
    ["Kota / domisili", registration.city],
    ["Posisi", positionLabels[registration.position as FootballPosition]],
    ["Kaki dominan", footLabels[registration.dominant_foot as DominantFoot]],
    ["Alasan bergabung", registration.reason || "–"],
    ["Dikirim", formatDateTime(registration.created_at)],
  ];

  return (
    <>
      <AdminPageHeader
        title={registration.full_name}
        back={{ href: `/admin/pendaftaran?status=${status}`, label: "Daftar pendaftaran" }}
        action={
          <Badge tone={status === "pending" ? "warning" : status === "approved" ? "success" : "danger"}>
            {registrationStatusLabels[status]}
          </Badge>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <Card>
          {signed?.signedUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- temporary signed URL from Supabase Storage
            <img src={signed.signedUrl} alt={`Foto ${registration.full_name}`} className="aspect-square w-full rounded-xl object-cover" />
          ) : (
            <p className="text-sm text-mute">Foto tidak tersedia.</p>
          )}
          <a
            href={`https://wa.me/${registration.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex h-11 items-center justify-center rounded-full bg-[#1f9d55] text-sm font-bold text-white hover:bg-[#188a49]"
          >
            Chat WhatsApp pendaftar
          </a>
        </Card>

        <div className="space-y-6">
          <Card title="Data pendaftar">
            <dl className="divide-y divide-paper-line">
              {facts.map(([label, value]) => (
                <div key={label} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr]">
                  <dt className="text-sm text-mute">{label}</dt>
                  <dd className="whitespace-pre-line font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          {status === "pending" && <RegistrationActions registrationId={registration.id} name={registration.full_name} />}

          {status === "approved" && profile && (
            <Card title="Sudah jadi member">
              <p>
                Nomor member: <strong className="font-display text-2xl">{profile.member_code}</strong>
              </p>
              <Link href={`/admin/member/${profile.id}`} className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">
                Buka data member →
              </Link>
            </Card>
          )}

          {status === "rejected" && (
            <Card title="Ditolak">
              <p className="text-sm text-mute">{registration.reviewed_at ? `Pada ${formatDateTime(registration.reviewed_at)}.` : ""}</p>
              {registration.review_note && <p className="mt-2">Catatan: {registration.review_note}</p>}
              <RegistrationActions registrationId={registration.id} name={registration.full_name} onlyDelete />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
