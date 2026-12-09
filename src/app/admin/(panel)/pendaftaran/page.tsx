import Link from "next/link";
import { AdminPageHeader, Badge, EmptyState, FilterTabs, ageFrom, formatDateTime } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { positionLabels, registrationStatusLabels } from "@/lib/labels";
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
      .select("id, full_name, whatsapp, birth_date, city, position, status, photo_path, created_at")
      .eq("status", status)
      .order("created_at", { ascending: status === "pending" })
      .limit(200),
    ...statuses.map((value) => supabase.from("registrations").select("id", { count: "exact", head: true }).eq("status", value)),
  ]);

  const registrations = rows ?? [];
  const photoUrls = new Map<string, string>();
  if (registrations.length > 0) {
    const { data: signed } = await supabase.storage
      .from("registration-photos")
      .createSignedUrls(registrations.map((row) => row.photo_path), 60 * 60);
    for (const item of signed ?? []) if (item.path && item.signedUrl) photoUrls.set(item.path, item.signedUrl);
  }

  return (
    <>
      <AdminPageHeader title="Pendaftaran" description="Periksa data pendaftar, lalu setujui untuk memberi nomor member resmi." />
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
          {registrations.map((row) => (
            <li key={row.id}>
              <Link
                href={`/admin/pendaftaran/${row.id}`}
                className="flex items-center gap-4 rounded-2xl border border-paper-line bg-white p-4 transition-colors hover:border-night/40"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- temporary signed URL from Supabase Storage */}
                <img src={photoUrls.get(row.photo_path) ?? ""} alt="" className="size-14 shrink-0 rounded-xl bg-paper-2 object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{row.full_name}</p>
                  <p className="text-sm text-mute">
                    {positionLabels[row.position as FootballPosition]} · {ageFrom(row.birth_date)} th · {row.city}
                  </p>
                </div>
                <div className="hidden text-right text-sm text-mute sm:block">
                  <p>{formatDateTime(row.created_at)}</p>
                  <Badge tone={row.status === "pending" ? "warning" : row.status === "approved" ? "success" : "danger"}>
                    {registrationStatusLabels[row.status as RegistrationStatus]}
                  </Badge>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
