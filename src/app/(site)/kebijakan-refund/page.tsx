import type { Metadata } from "next";
import Link from "next/link";
import { ContactList } from "@/components/legal/contact-list";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { getSiteContent } from "@/lib/content/get";

export const metadata: Metadata = {
  title: "Kebijakan Refund",
  description: "Kebijakan pembatalan dan pengembalian dana pendaftaran member Arzyfa FC.",
};

export default async function RefundPage() {
  const contact = await getSiteContent("contact");
  return (
    <LegalPage
      title="Kebijakan Refund"
      intro="Aturan pembatalan dan pengembalian dana untuk pendaftaran member Arzyfa FC."
      updated="29 Desember 2026"
    >
      <LegalSection title="1. Cakupan">
        <p>
          Kebijakan ini berlaku untuk semua pembayaran pendaftaran member di situs ini, baik kategori yang termasuk jersey maupun
          Renewal. Refund diberikan jika kesalahan ada di pihak Arzyfa FC atau pada proses pembayaran, sesuai poin 3.
        </p>
      </LegalSection>
      <LegalSection title="2. Pembatalan">
        <p>
          Sebelum membayar, pendaftaran bisa dibatalkan kapan saja dengan mengabari admin. Setelah pembayaran diterima, pendaftaran
          tidak bisa dibatalkan karena berubah pikiran, sebab jersey dan paket disiapkan khusus untuk tiap member.
        </p>
      </LegalSection>
      <LegalSection title="3. Yang bisa di-refund">
        <ul>
          <li>Jersey atau isi paket yang diterima cacat.</li>
          <li>Ukuran, nama, nomor punggung, atau isi paket berbeda dari data pendaftaran.</li>
          <li>Paket tidak dikirim atau tidak bisa diserahkan oleh Arzyfa FC.</li>
          <li>Pembayaran untuk pendaftaran yang sama terpotong lebih dari sekali.</li>
          <li>Pendaftaran yang sudah dibayar ditolak oleh admin.</li>
        </ul>
      </LegalSection>
      <LegalSection title="4. Yang tidak bisa di-refund">
        <ul>
          <li>Berubah pikiran setelah membayar.</li>
          <li>Salah mengisi ukuran, nama, atau nomor punggung di formulir.</li>
          <li>Kerusakan karena pemakaian atau pencucian.</li>
          <li>Status member diputus karena melanggar ketentuan member.</li>
        </ul>
      </LegalSection>
      <LegalSection title="5. Cara mengajukan">
        <ol>
          <li>
            Kirim email ke <a href={`mailto:${contact.email}?subject=${encodeURIComponent("[REFUND] Nama lengkap")}`}>{contact.email}</a>{" "}
            dengan subjek “[REFUND] Nama lengkap”, atau hubungi WhatsApp admin.
          </li>
          <li>Tulis nama lengkap, nomor WhatsApp yang dipakai mendaftar, kategori member, dan alasan refund.</li>
          <li>Lampirkan bukti pembayaran. Untuk barang cacat atau salah, sertakan juga fotonya.</li>
          <li>Kirim nomor rekening tujuan atas nama pendaftar.</li>
        </ol>
      </LegalSection>
      <LegalSection title="6. Lama proses">
        <p>
          Pengajuan diperiksa dalam 3–5 hari kerja sejak data lengkap diterima. Jika disetujui, dana dikirim dalam 7–14 hari kerja.
        </p>
      </LegalSection>
      <LegalSection title="7. Cara pengembalian dana">
        <p>Dana dikembalikan lewat transfer bank ke rekening atas nama pendaftar.</p>
      </LegalSection>
      <LegalSection title="8. Biaya administrasi">
        <p>Tidak ada potongan. Refund yang disetujui dikembalikan sebesar total yang dibayar, termasuk biaya layanan pembayaran.</p>
      </LegalSection>
      <LegalSection title="9. Kontak refund">
        <p>Ajukan refund dan tanyakan statusnya hanya lewat kontak resmi ini:</p>
        <ContactList contact={contact} />
        <p>
          Kebijakan ini adalah bagian dari <Link href="/syarat-ketentuan">Syarat & Ketentuan</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
