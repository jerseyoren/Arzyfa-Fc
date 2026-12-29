import type { Metadata } from "next";
import Link from "next/link";
import { ContactList } from "@/components/legal/contact-list";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { getSiteContent } from "@/lib/content/get";

export const metadata: Metadata = {
  title: "Kontak",
  description: "Kontak resmi Arzyfa FC untuk pertanyaan pendaftaran, pembayaran, dan refund.",
};

export default async function ContactPage() {
  const contact = await getSiteContent("contact");
  return (
    <LegalPage title="Kontak" intro="Ada pertanyaan soal pendaftaran, pembayaran, atau paket member? Hubungi kami lewat kontak resmi berikut.">
      <LegalSection title="Kontak resmi">
        <ContactList contact={contact} />
      </LegalSection>
      <LegalSection title="Sebelum menghubungi">
        <p>
          Untuk pertanyaan tentang pendaftaran yang sudah dikirim, sebutkan nama lengkap, nomor WhatsApp yang dipakai mendaftar, dan
          kategori member. Jawaban untuk pertanyaan umum ada di halaman <Link href="/faq">FAQ</Link>.
        </p>
        <p>
          Untuk pengembalian dana, ikuti langkah di <Link href="/kebijakan-refund">Kebijakan Refund</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
