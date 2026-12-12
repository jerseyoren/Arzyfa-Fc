import Link from "next/link";
import { AdminPageHeader, Badge, formatDateTime } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { contentKeys, contentSections } from "@/lib/content/schema";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Konten situs" };

export default async function ContentOverviewPage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("site_content").select("key, updated_at");
  const saved = new Map((data ?? []).map((row) => [row.key as string, row.updated_at as string]));

  return (
    <>
      <AdminPageHeader title="Konten situs" description="Ganti teks, foto, dan logo di beranda tanpa perlu programmer. Perubahan langsung tampil setelah disimpan." />
      <ul className="grid gap-3 md:grid-cols-2">
        {contentKeys.map((key) => (
          <li key={key}>
            <Link href={`/admin/konten/${key}`} className="flex h-full flex-col gap-2 rounded-2xl border border-paper-line bg-white p-5 transition-colors hover:border-night/40">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-2xl uppercase">{contentSections[key].title}</h2>
                {saved.has(key) ? <Badge tone="brand">Sudah diubah</Badge> : <Badge>Isi awal</Badge>}
              </div>
              <p className="text-sm text-mute">{contentSections[key].description}</p>
              {saved.has(key) && <p className="text-xs text-mute">Terakhir diubah {formatDateTime(saved.get(key)!)}</p>}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
