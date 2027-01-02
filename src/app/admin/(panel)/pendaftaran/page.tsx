import Link from "next/link";
import { AdminPageHeader, Badge, EmptyState, FilterTabs, ageFrom, formatDateTime } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { positionLabels, registrationStatusLabels } from "@/lib/labels";
import { formatRupiah, jerseyTypeLabels, paymentStatusLabels, paymentTone, type JerseyType, type PaymentStatus } from "@/lib/membership";
import { registrationCode } from "@/lib/whatsapp";
import type { FootballPosition, RegistrationStatus } from "@/types/domain";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Pendaftaran" };

const statuses: RegistrationStatus[] = ["pending", "approved", "rejected"];


export default async function RegistrationsPage({ searchParams }: PageProps<"/admin/pendaftaran">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const status = statuses.find((value) => value === params.status) ?? "pending";

  const [{ data: rows }, ...counts] = await Promise.all([
    supabase
      .from("registrations")
      .select(
        "id, full_name, birth_date, city, position, status, photo_path, created_at, category_name, renewal_member_code, total_amount, payment_status, payment_test, jersey_type, jersey_size, jersey_name, jersey_number",
      )
      .eq("status", status)
      .order("created_at", { ascending: status === "pending" })
      .limit(300),
    ...statuses.map((value) => supabase.from("registrations").select("id", { count: "exact", head: true }).eq("status", value)),
  ]);

  const registrations = rows ?? [];
  const photoPaths = registrations.map((row) => row.photo_path).filter((path): path is string => Boolean(path));
  const photoUrls = new Map<string, string>();
  if (photoPaths.length > 0) {
    const { data: signed } = await supabase.storage.from("registration-photos").createSignedUrls(photoPaths, 60 * 60);
    for (const item of signed ?? []) if (item.path && item.signedUrl) photoUrls.set(item.path, item.signedUrl);
  }

  return (
    <>
      <AdminPageHeader
        title="Pendaftaran"
        description="Periksa data & pembayaran pendaftar, lalu setujui untuk memberi nomor member resmi."
        action={
          <a href="/admin/pendaftaran/export" download className="inline-flex h-10 items-center rounded-full border border-night/25 px-4 text-xs font-bold uppercase tracking-[0.1em] hover:border-night">
            Unduh CSV (Excel)
          </a>
        }
      />
      <FilterTabs
        active={status}
        items={statuses.map((value, index) => ({
          value,
          label: registrationStatusLabels[value],
          href: `/admin/pendaftaran?status=${value}`,
          count: counts[index]?.count ?? 0,
        }))}
      />

      {registrations.length === 0 ? (
        <EmptyState>Tidak ada pendaftaran dengan status “{registrationStatusLabels[status]}”.</EmptyState>
      ) : (
        <ul className="grid gap-3">
          {registrations.map((row) => {
            const payment = row.payment_status as PaymentStatus;
            const photo = row.photo_path ? photoUrls.get(row.photo_path) : undefined;
            const details = row.renewal_member_code
              ? `Renewal · ${row.renewal_member_code}`
              : [
                  row.position && positionLabels[row.position as FootballPosition],
                  row.birth_date && `${ageFrom(row.birth_date)} th`,
                  row.city,
                  row.jersey_type && `${jerseyTypeLabels[row.jersey_type as JerseyType]} ${row.jersey_size} · ${row.jersey_name} #${row.jersey_number}`,
                ]
                  .filter(Boolean)
                  .join(" · ");
            return (
              <li key={row.id}>
                <Link
                  href={`/admin/pendaftaran/${row.id}`}
                  className="flex items-center gap-4 rounded-2xl border border-paper-line bg-white p-4 transition-colors hover:border-night/40"
                >
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- temporary signed URL from Supabase Storage
                    <img src={photo} alt="" className="size-14 shrink-0 rounded-xl bg-paper-2 object-cover" />
                  ) : (
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-paper-2 font-display text-xl text-mute">
                      {row.full_name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {row.full_name}
                      {row.category_name && <span className="ml-2 text-sm font-normal text-brand-text">{row.category_name}</span>}
                    </p>
                    <p className="truncate text-sm text-mute">{details}</p>
                    <p className="text-xs text-mute">Kode {registrationCode(row.id)}</p>
                  </div>
                  <div className="text-right text-sm">
                    {row.total_amount != null && <p className="font-semibold tabular-nums">{formatRupiah(row.total_amount)}</p>}
                    <Badge tone={row.payment_test ? "danger" : paymentTone(payment)}>{paymentStatusLabels[payment]}{row.payment_test && " (uji coba)"}</Badge>
                    <p className="mt-1 hidden text-xs text-mute sm:block">{formatDateTime(row.created_at)}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
