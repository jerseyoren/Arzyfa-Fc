import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PayButton } from "@/components/payment/pay-button";
import { PaymentRefresh } from "@/components/payment/payment-refresh";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { formatRupiah, paymentStatusLabels, type PaymentStatus } from "@/lib/membership";
import { canUsePayment, getRegistrationPayment } from "@/lib/payment/registration-payment";
import { getAdminWhatsAppNumber } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { paidMessage, registrationCode, whatsAppLink } from "@/lib/whatsapp";

// Every registration has its own address, so this page always renders per request
export const instant = false;

export const metadata: Metadata = {
  title: "Pembayaran",
  robots: { index: false },
  referrer: "no-referrer",
};

const explanation: Record<PaymentStatus, string> = {
  unpaid: "Tekan tombol di bawah untuk membuka halaman pembayaran.",
  pending: "Kami menunggu pembayaran kamu. Halaman ini diperbarui otomatis setelah pembayaran masuk.",
  paid: "Pembayaran diterima. Admin akan memeriksa pendaftaran kamu dan memberi nomor member.",
  expired: "Waktu pembayaran habis. Kamu bisa membuat pembayaran baru.",
  failed: "Pembayaran gagal. Kamu bisa mencoba lagi.",
  cancelled: "Pembayaran dibatalkan. Kamu bisa mencoba lagi.",
};

/** Anyone with the link can open this page, so it shows no name, phone number or other personal data. */
async function PaymentDetails({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const registration = await getRegistrationPayment(id);
  if (!registration || registration.total_amount === null) notFound();

  const status = registration.payment_status;
  const open = status !== "paid" && registration.status !== "rejected";
  const available = open && (await canUsePayment());
  const adminNumber = getAdminWhatsAppNumber();
  const notifyHref =
    status === "paid" && registration.status === "pending" && adminNumber
      ? whatsAppLink(
          adminNumber,
          paidMessage({ id, category: registration.category_name ?? "Arzyfa FC", total: registration.total_amount, test: registration.payment_test }),
        )
      : null;

  return (
    <div className="space-y-6">
      {registration.payment_test && status !== "unpaid" && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Mode uji coba (Sandbox).</strong> Tidak ada uang sungguhan yang berpindah.
        </p>
      )}
      <div className="rounded-2xl border border-paper-line bg-white p-6 sm:p-8">
        <span
          className={cn(
            "inline-flex rounded-full px-3 py-1 text-xs font-bold",
            status === "paid" ? "bg-emerald-100 text-emerald-900" : status === "unpaid" || status === "pending" ? "bg-amber-100 text-amber-900" : "bg-red-100 text-red-900",
          )}
        >
          {paymentStatusLabels[status]}
        </span>
        <p className="mt-4 text-mute" role="status">
          {registration.status === "rejected" && status !== "paid" ? "Pendaftaran ini tidak diterima, jadi tidak perlu dibayar." : explanation[status]}
        </p>
        <dl className="mt-6 divide-y divide-paper-line border-y border-paper-line">
          {[
            [`Member ${registration.category_name ?? ""}`, registration.amount ?? 0],
            ["Biaya layanan", registration.service_fee ?? 0],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt className="text-mute">{label}</dt>
              <dd className="tabular-nums">{formatRupiah(Number(value))}</dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-4 py-4">
            <dt className="font-semibold">Total</dt>
            <dd className="font-display text-3xl tabular-nums">{formatRupiah(registration.total_amount)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm text-mute">
          Kode pendaftaran: <strong className="text-night">{registrationCode(id)}</strong>
        </p>
        {notifyHref && (
          <div className="mt-6">
            <a
              href={notifyHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center justify-center gap-3 rounded-full bg-[#1f9d55] px-7 text-[13px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#188a49]"
            >
              <WhatsAppIcon /> Kabari admin
            </a>
            <p className="mt-3 text-sm text-mute">WhatsApp terbuka dengan pesan yang sudah terisi. Kamu tinggal menekan kirim.</p>
          </div>
        )}
        {available && (
          <div className="mt-6">
            <PayButton registrationId={registration.id} label={status === "unpaid" ? "Bayar sekarang" : status === "pending" ? "Lanjutkan pembayaran" : "Buat pembayaran baru"} />
            <p className="mt-4 text-sm text-mute">Simpan alamat halaman ini kalau kamu mau membayar nanti.</p>
          </div>
        )}
        {open && !available && <p className="mt-6 text-sm font-semibold">Pembayaran online belum aktif. Hubungi admin untuk membayar.</p>}
      </div>
      {status === "pending" && <PaymentRefresh />}
    </div>
  );
}

export default function PaymentPage({ params }: PageProps<"/pembayaran/[id]">) {
  return (
    <>
      <section className="bg-night pb-14 pt-16 text-paper sm:pt-20">
        <Container>
          <Kicker onDark>Pendaftaran member</Kicker>
          <DisplayHeading as="h1" className="mt-5 text-6xl sm:text-7xl">
            Pembayaran
          </DisplayHeading>
        </Container>
      </section>
      <section className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-paper-2" aria-label="Memuat" />}>
            <PaymentDetails params={params} />
          </Suspense>
        </Container>
      </section>
    </>
  );
}
