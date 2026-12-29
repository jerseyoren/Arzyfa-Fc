import type { Metadata } from "next";
import Link from "next/link";
import { ContactList } from "@/components/legal/contact-list";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { getSiteContent } from "@/lib/content/get";
import { getMembershipOffer } from "@/lib/data/membership";
import { formatRupiah } from "@/lib/membership";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description: "Syarat dan ketentuan situs dan pendaftaran member Arzyfa FC.",
};

export default async function TermsPage() {
  // Prices, packages and payment methods come from the database, so this page always matches the form
  const [contact, offer] = await Promise.all([getSiteContent("contact"), getMembershipOffer()]);
  return (
    <LegalPage
      title="Syarat & Ketentuan"
      intro="Ketentuan penggunaan situs dan pendaftaran member Arzyfa FC."
      updated="29 Desember 2026"
    >
      <LegalSection title="1. Ketentuan umum">
        <p>
          Dengan membuka situs ini atau mendaftar sebagai member, kamu dianggap sudah membaca, memahami, dan menyetujui Syarat &
          Ketentuan ini.
        </p>
      </LegalSection>
      <LegalSection title="2. Pengelola situs">
        <p>Situs ini dikelola oleh Arzyfa FC, klub sepak bola komunitas dari Bogor yang dikelola perorangan.</p>
        <ContactList contact={contact} />
      </LegalSection>
      <LegalSection title="3. Layanan dan produk">
        <p>
          Kami membuka pendaftaran member Arzyfa FC{offer ? ` musim ${offer.settings.season}` : ""}. Isi paket tergantung kategori yang
          dipilih:
        </p>
        {offer && (
          <ul>
            {offer.categories.map((category) => (
              <li key={category.id}>
                <strong className="text-night">
                  {category.name}, {formatRupiah(category.price)}
                </strong>
                {category.includes.length > 0 && `: ${category.includes.join(", ")}`}
                {category.isRenewal && " (khusus member lama)"}
              </li>
            ))}
          </ul>
        )}
        <p>
          Jersey dan perlengkapan hanya tersedia sebagai bagian dari paket member. Pendaftar berusia 10–70 tahun, dan pendaftar di bawah
          18 tahun harus mendapat persetujuan orang tua atau wali.
        </p>
      </LegalSection>
      <LegalSection title="4. Hak dan kewajiban pengguna">
        <ul>
          <li>Pendaftar wajib mengisi data yang benar, termasuk ukuran jersey, nama, dan nomor punggung.</li>
          <li>Member yang disetujui mendapat nomor member resmi dan paket sesuai kategorinya.</li>
          <li>Situs ini tidak boleh dipakai untuk penipuan, spam, pencucian uang, atau kegiatan lain yang melanggar hukum.</li>
          {offer?.settings.terms.map((term) => <li key={term}>{term}</li>)}
        </ul>
      </LegalSection>
      <LegalSection title="5. Harga dan pembayaran">
        <p>
          Semua harga dalam Rupiah (IDR). Biaya layanan pembayaran ditanggung pendaftar dan ditampilkan bersama total sebelum formulir
          dikirim. Jika paket dikirim, ongkos kirim dibayar terpisah.
        </p>
        {offer && offer.methods.length > 0 && <p>Metode pembayaran: {offer.methods.map((method) => method.label).join(", ")}.</p>}
        <p>Pembayaran dianggap sah setelah dana kami terima dan status pendaftaran berubah menjadi Lunas.</p>
      </LegalSection>
      <LegalSection title="6. Penyerahan paket">
        <p>
          Paket bisa diambil di Bogor atau dikirim dengan kurir, dengan ongkos kirim ditanggung penerima. Penyerahan dilakukan paling
          lama 30 hari kerja setelah produksi selesai. Hari libur, antrean produksi, dan kurir bisa memengaruhi waktunya, dan admin
          akan mengabari jika ada perubahan.
        </p>
      </LegalSection>
      <LegalSection title="7. Pembatalan dan refund">
        <p>
          Pembatalan dan pengembalian dana mengikuti <Link href="/kebijakan-refund">Kebijakan Refund</Link>.
        </p>
      </LegalSection>
      <LegalSection title="8. Hak kekayaan intelektual">
        <p>
          Nama, logo, desain jersey, dan tulisan Arzyfa FC di situs ini tidak boleh dipakai ulang tanpa izin tertulis. Foto serta logo
          sponsor dan partner tetap milik pemiliknya masing-masing.
        </p>
      </LegalSection>
      <LegalSection title="9. Batas tanggung jawab">
        <p>
          Kami tidak bertanggung jawab atas kerugian karena data yang salah diisi pendaftar, penyalahgunaan situs, gangguan bank atau
          penyedia pembayaran, keterlambatan kurir, dan keadaan di luar kendali kami seperti bencana alam. Hak refund di Kebijakan
          Refund tetap berlaku.
        </p>
      </LegalSection>
      <LegalSection title="10. Perubahan ketentuan">
        <p>
          Ketentuan ini bisa berubah. Versi terbaru selalu ditampilkan di halaman ini beserta tanggal pembaruannya. Pendaftaran yang
          sudah dibayar mengikuti ketentuan yang berlaku saat pembayaran.
        </p>
      </LegalSection>
      <LegalSection title="11. Keluhan dan sengketa">
        <p>
          Sampaikan keluhan ke <a href={`mailto:${contact.email}`}>{contact.email}</a> atau WhatsApp admin. Kami membalas paling lama
          2×24 jam. Masalah diselesaikan lebih dulu secara musyawarah. Jika tidak tercapai, penyelesaiannya mengikuti hukum yang berlaku
          di Indonesia.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
