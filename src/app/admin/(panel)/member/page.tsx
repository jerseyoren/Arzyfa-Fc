import Link from "next/link";
import { AdminPageHeader, Badge, EmptyState, FilterTabs } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { Avatar } from "@/components/ui/primitives";
import { requireAdmin } from "@/lib/auth/admin";
import { memberStatusLabels, positionLabels } from "@/lib/labels";
import { playerPhotoUrl } from "@/lib/supabase/server";
import type { FootballPosition, MemberStatus } from "@/types/domain";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Member" };

const filters = [
  { value: "aktif", label: "Aktif & disetujui", statuses: ["approved", "active"] as MemberStatus[] },
  { value: "nonaktif", label: "Tidak aktif", statuses: ["inactive"] as MemberStatus[] },
  { value: "semua", label: "Semua", statuses: ["approved", "active", "inactive"] as MemberStatus[] },
];

export default async function MembersPage({ searchParams }: PageProps<"/admin/member">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const filter = filters.find((item) => item.value === params.status) ?? filters[0]!;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 60) : "";

  let request = supabase
    .from("profiles")
    .select("id, member_code, display_name, position, status, photo_path, member_contacts(whatsapp, city)")
    .in("status", filter.statuses)
    .order("member_number", { ascending: true })
    .limit(500);
  if (query) {
    const safe = query.replace(/[%,()]/g, " ");
    request = request.or(`display_name.ilike.%${safe}%,member_code.ilike.%${safe}%`);
  }
  const { data } = await request;
  const members = data ?? [];

  return (
    <>
      <AdminPageHeader
        title="Member"
        description="Member baru muncul di sini setelah pendaftarannya disetujui. Member lama bisa ditambahkan langsung."
        action={
          <Link href="/admin/member/tambah" className={buttonClasses("primary")}>
            + Tambah member
          </Link>
        }
      />

      <div className="mb-2 flex flex-wrap items-start justify-between gap-4">
        <FilterTabs
          active={filter.value}
          items={filters.map((item) => ({
            value: item.value,
            label: item.label,
            href: `/admin/member?status=${item.value}${query ? `&q=${encodeURIComponent(query)}` : ""}`,
          }))}
        />
        <form className="flex gap-2" role="search">
          <input type="hidden" name="status" value={filter.value} />
          <label htmlFor="q" className="sr-only">
            Cari member
          </label>
          <input
            id="q"
            name="q"
            defaultValue={query}
            placeholder="Cari nama / nomor member"
            className="h-9 w-56 rounded-full border border-paper-line bg-white px-4 text-sm"
          />
          <button type="submit" className="h-9 rounded-full bg-night px-4 text-sm font-semibold text-paper">
            Cari
          </button>
        </form>
      </div>

      {members.length === 0 ? (
        <EmptyState>{query ? `Tidak ada member yang cocok dengan “${query}”.` : "Belum ada member di kategori ini."}</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-paper-line bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-paper-line text-xs uppercase tracking-[0.12em] text-mute">
                <th scope="col" className="px-4 py-3 font-bold">Nomor</th>
                <th scope="col" className="px-4 py-3 font-bold">Nama</th>
                <th scope="col" className="px-4 py-3 font-bold">Posisi</th>
                <th scope="col" className="px-4 py-3 font-bold">Kota</th>
                <th scope="col" className="px-4 py-3 font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => {
                const contact = (member.member_contacts as unknown as { whatsapp: string | null; city: string | null } | null) ?? null;
                return (
                  <tr key={member.id} className="border-b border-paper-line last:border-0 hover:bg-paper">
                    <td className="px-4 py-3 font-mono text-xs">{member.member_code}</td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/member/${member.id}`} className="flex items-center gap-3 font-semibold hover:text-brand-text">
                        <Avatar name={member.display_name} photoUrl={playerPhotoUrl(member.photo_path)} size="sm" className="rounded-full" />
                        {member.display_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{positionLabels[member.position as FootballPosition]}</td>
                    <td className="px-4 py-3 text-mute">{contact?.city ?? "–"}</td>
                    <td className="px-4 py-3">
                      <Badge tone={member.status === "inactive" ? "neutral" : member.status === "active" ? "success" : "brand"}>
                        {memberStatusLabels[member.status as MemberStatus]}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
