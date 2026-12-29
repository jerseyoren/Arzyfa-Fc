import type { Metadata } from "next";
import Link from "next/link";
import { ContactList } from "@/components/legal/contact-list";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { getSiteContent } from "@/lib/content/get";
import { getMembershipOffer } from "@/lib/data/membership";
import { formatRupiah } from "@/lib/membership";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Pertanyaan yang sering diajukan tentang member, pembayaran, dan jersey Arzyfa FC.",
};

export default async function FaqPage() {
  const [contact, offer] = await Promise.all([getSiteContent("contact"), getMembershipOffer()]);
  return (
    <LegalPage title="FAQ" intro="Jawaban untuk pertanyaan yang sering masuk soal member, pembayaran, dan jersey.">
      <LegalSection title="Apa yang disediakan Arzyfa FC?">
        <p>
          Arzyfa FC adalah klub sepak bola komunitas dari Bogor yang bertanding di Mini Soccer Super League. Lewat situs ini kami membuka
          pendaftaran member. Member mendapat nomor member resmi dan paket sesuai kategori, misalnya jersey, member card, dan lanyard.
        </p>
      </LegalSection>
      <LegalSection title="Apakah layanan dan produknya legal?">
        <p>
          Ya. Yang kami sediakan adalah keanggotaan klub dan perlengkapannya, tanpa barang atau jasa yang dilarang hukum di Indonesia.
          Arzyfa FC adalah klub komunitas yang dikelola perorangan. Identitas pengelola ada di halaman <Link href="/kontak">Kontak</Link>.
        </p>
      </LegalSection>
      <LegalSection title="Berapa biaya jadi member?">
        {offer && (
          <ul>
            {offer.categories.map((category) => (
              <li key={category.id}>
                {category.name}: {formatRupiah(category.price)}
                {category.isRenewal && " (khusus member lama)"}
              </li>
            ))}
          </ul>
        )}
        <p>
          Harga belum termasuk biaya layanan pembayaran. Isi tiap paket dan total akhirnya tampil di <Link href="/daftar">formulir pendaftaran</Link>.
        </p>
      </LegalSection>
      <LegalSection title="Bagaimana cara mendaftar dan membayar?">
        <ol>
          <li>
            Buka <Link href="/daftar">Daftar member</Link>, lalu pilih kategori.
          </li>
          <li>Isi data diri dan detail jersey. Untuk Renewal, cukup isi nomor member lama, nama, dan WhatsApp.</li>
          <li>Pilih metode pembayaran, periksa totalnya, lalu kirim formulir.</li>
          <li>Bayar sesuai total dengan mengikuti instruksi pembayaran.</li>
          <li>Admin memeriksa pendaftaran. Setelah disetujui, member baru mendapat nomor member.</li>
        </ol>
      </LegalSection>
      <LegalSection title="Kapan paketnya saya terima?">
        <p>
          Paling lama 30 hari kerja setelah produksi selesai. Paket bisa diambil di Bogor atau dikirim dengan kurir, dengan ongkos kirim
          ditanggung penerima.
        </p>
      </LegalSection>
      <LegalSection title="Apakah uang saya bisa kembali?">
        <p>
          Bisa, jika barang cacat atau tidak sesuai, paket tidak dikirim, pembayaran terpotong dobel, atau pendaftaran ditolak. Refund
          tidak berlaku untuk berubah pikiran setelah membayar. Lengkapnya di <Link href="/kebijakan-refund">Kebijakan Refund</Link>.
        </p>
      </LegalSection>
      <LegalSection title="Bagaimana data pribadi saya dilindungi?">
        <p>
          Kami menyimpan data yang kamu isi di formulir untuk memproses pendaftaran, pembayaran, dan pembuatan jersey. Nomor WhatsApp,
          tanggal lahir, dan domisili hanya bisa dibuka admin dan tidak ditampilkan di halaman publik. Profil member yang disetujui bisa
          menampilkan nama, foto, dan posisi. Data tidak kami jual.
        </p>
        <p>
          Untuk mengubah atau menghapus data, hubungi <a href={`mailto:${contact.email}`}>{contact.email}</a>.
        </p>
      </LegalSection>
      <LegalSection title="Bagaimana cara menghubungi Arzyfa FC?">
        <ContactList contact={contact} />
      </LegalSection>
    </LegalPage>
  );
}
