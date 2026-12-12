import { CategoryForm, MethodForm, NewCategory, SettingsForm } from "@/components/admin/membership/membership-forms";
import { AdminPageHeader, Badge, Card } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { loadMembershipOffer } from "@/lib/data/membership";
import { formatRupiah } from "@/lib/membership";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Kategori & harga" };

export default async function MembershipSettingsPage() {
  const { supabase } = await requireAdmin();
  const offer = await loadMembershipOffer(supabase, true);
  if (!offer) {
    return (
      <>
        <AdminPageHeader title="Kategori & harga" />
        <p className="text-red-700">Data gagal dimuat. Muat ulang halaman ini.</p>
      </>
    );
  }
  const examplePrice = offer.categories[0]?.price ?? 300000;

  return (
    <>
      <AdminPageHeader title="Kategori & harga" description="Atur musim, kategori member, isi paket, harga, dan biaya layanan pembayaran. Perubahan langsung tampil di formulir pendaftaran." />

      <div className="space-y-8">
        <Card title="Pengaturan pendaftaran">
          <SettingsForm settings={offer.settings} />
        </Card>

        <section className="space-y-4">
          <h2 className="font-display text-3xl uppercase">Kategori member</h2>
          {offer.categories.map((category) => (
            <Card key={category.id}>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <h3 className="font-display text-2xl uppercase">{category.name}</h3>
                <span className="font-semibold text-brand-text">{formatRupiah(category.price)}</span>
                {!category.active && <Badge>Disembunyikan</Badge>}
                {category.isRenewal && <Badge tone="brand">Renewal</Badge>}
              </div>
              <CategoryForm category={category} />
            </Card>
          ))}
          <NewCategory />
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="font-display text-3xl uppercase">Metode & biaya layanan</h2>
            <p className="mt-1 text-sm text-mute">
              Biaya layanan ditanggung pendaftar dan ditambahkan ke total. Sesuaikan dengan tarif di dashboard Midtrans kamu:
              biaya = (harga × persen) + biaya tetap.
            </p>
          </div>
          {offer.methods.map((method) => (
            <Card key={method.code}>
              <MethodForm method={method} examplePrice={examplePrice} />
            </Card>
          ))}
        </section>
      </div>
    </>
  );
}
