import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, Badge, Card, ageFrom, formatDate, formatDateTime } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { footLabels, positionLabels, registrationStatusLabels } from "@/lib/labels";
import { formatRupiah, jerseyTypeLabels, paymentStatusLabels, paymentTone, type JerseyType, type PaymentStatus } from "@/lib/membership";
import { registrationCode } from "@/lib/whatsapp";
import type { DominantFoot, FootballPosition, RegistrationStatus } from "@/types/domain";
import { PaymentToggle } from "./payment-toggle";
import { RegistrationActions } from "./registration-actions";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Detail pendaftaran" };

function Facts({ rows }: { rows: Array<[string, string]> }) {
  return (
    <dl className="divide-y divide-paper-line">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr]">
          <dt className="text-sm text-mute">{label}</dt>
          <dd className="whitespace-pre-line font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function RegistrationDetailPage({ params }: PageProps<"/admin/pendaftaran/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const { data: registration } = await supabase.from("registrations").select("*").eq("id", id).maybeSingle();
  if (!registration) notFound();

  const [signedResult, profileResult, methodResult] = await Promise.all([
    registration.photo_path
      ? supabase.storage.from("registration-photos").createSignedUrl(registration.photo_path, 60 * 60)
      : Promise.resolve({ data: null }),
    registration.profile_id
      ? supabase.from("profiles").select("id, member_code").eq("id", registration.profile_id).maybeSingle()
      : registration.renewal_member_code
        ? supabase.from("profiles").select("id, member_code").eq("member_code", registration.renewal_member_code).maybeSingle()
        : Promise.resolve({ data: null }),
    registration.payment_method
      ? supabase.from("payment_methods").select("label").eq("code", registration.payment_method).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const signedUrl = (signedResult.data as { signedUrl?: string } | null)?.signedUrl;
  const profile = profileResult.data as { id: string; member_code: string } | null;
  const status = registration.status as RegistrationStatus;
  const payment = registration.payment_status as PaymentStatus;
  const isRenewal = Boolean(registration.renewal_member_code);

  const person: Array<[string, string]> = [
    ["Nomor WhatsApp", `+${registration.whatsapp}`],
    ...(isRenewal
      ? ([["Nomor member lama", registration.renewal_member_code]] as Array<[string, string]>)
      : ([
          ["Tanggal lahir", registration.birth_date ? `${formatDate(registration.birth_date)} (${ageFrom(registration.birth_date)} tahun)` : "–"],
          ["Kota / domisili", registration.city ?? "–"],
          ["Posisi", registration.position ? positionLabels[registration.position as FootballPosition] : "–"],
          ["Kaki dominan", registration.dominant_foot ? footLabels[registration.dominant_foot as DominantFoot] : "–"],
          ["Alasan bergabung", registration.reason || "–"],
        ] as Array<[string, string]>)),
    ["Kode pendaftaran", registrationCode(registration.id)],
    ["Dikirim", formatDateTime(registration.created_at)],
  ];

  const total = registration.total_amount != null ? formatRupiah(registration.total_amount) : "–";

  return (
    <>
      <AdminPageHeader
        title={registration.full_name}
        back={{ href: `/admin/pendaftaran?status=${status}`, label: "Daftar pendaftaran" }}
        action={
          <div className="flex gap-2">
            {registration.payment_test && <Badge tone="danger">Uji coba, bukan uang asli</Badge>}
            {registration.category_name && <Badge tone={paymentTone(payment)}>{paymentStatusLabels[payment]}</Badge>}
            <Badge tone={status === "pending" ? "warning" : status === "approved" ? "success" : "danger"}>{registrationStatusLabels[status]}</Badge>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <Card>
          {signedUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- temporary signed URL from Supabase Storage
            <img src={signedUrl} alt={`Foto ${registration.full_name}`} className="aspect-square w-full rounded-xl object-cover" />
          ) : (
            <p className="text-sm text-mute">{isRenewal ? "Renewal: foto memakai foto member lama." : "Foto tidak tersedia."}</p>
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
          {registration.category_name && (
            <Card title="Kategori & pembayaran">
              <Facts
                rows={[
                  ["Kategori", `${registration.category_name}${registration.season ? ` · musim ${registration.season}` : ""}`],
                  ["Harga paket", registration.amount != null ? formatRupiah(registration.amount) : "–"],
                  ["Biaya layanan", registration.service_fee != null ? formatRupiah(registration.service_fee) : "–"],
                  ["Total", total],
                  ["Metode", (methodResult.data as { label: string } | null)?.label ?? registration.payment_method ?? "–"],
                  ["Status bayar", `${paymentStatusLabels[payment]}${registration.paid_at ? ` · ${formatDateTime(registration.paid_at)}` : ""}`],
                  ...(registration.payment_order_id ? ([["ID pembayaran", `${registration.payment_order_id}${registration.payment_test ? " (Sandbox)" : ""}`]] as Array<[string, string]>) : []),
                ]}
              />
              <PaymentToggle registrationId={registration.id} paid={payment === "paid"} total={total} />
            </Card>
          )}

          {registration.jersey_type && (
            <Card title="Jersey">
              <Facts
                rows={[
                  ["Jenis", jerseyTypeLabels[registration.jersey_type as JerseyType]],
                  ["Ukuran", registration.jersey_size],
                  ["Nama punggung", registration.jersey_name],
                  ["Nomor punggung", String(registration.jersey_number)],
                ]}
              />
            </Card>
          )}

          <Card title="Data pendaftar">
            <Facts rows={person} />
            {isRenewal && profile && status === "pending" && (
              <Link href={`/admin/member/${profile.id}`} className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">
                Lihat data member {profile.member_code} →
              </Link>
            )}
          </Card>

          {status === "pending" && (
            <>
              {registration.category_name && payment !== "paid" && (
                <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  Pendaftar ini <strong>belum lunas</strong>. Sebaiknya setujui setelah pembayaran diterima.
                </p>
              )}
              <RegistrationActions registrationId={registration.id} name={registration.full_name} />
            </>
          )}

          {status === "approved" && profile && (
            <Card title={isRenewal ? "Member diperpanjang" : "Sudah jadi member"}>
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
