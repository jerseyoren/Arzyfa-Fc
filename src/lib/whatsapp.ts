import { formatRupiah } from "@/lib/membership";
import type { ApplicantSummary } from "@/lib/registration";

/** Prefilled WhatsApp message for the admin, built from the registration summary. */
export function registrationMessage(summary: ApplicantSummary): string {
  return `Halo Admin Arzyfa FC, saya ${summary.name}. Saya sudah mengisi formulir member Arzyfa FC kategori ${summary.category} (total ${formatRupiah(summary.total)}, metode ${summary.method}). Mohon informasi pembayarannya. Terima kasih.`;
}

/** Short code to match a WhatsApp message with a registration in the dashboard, e.g. "220FD033". */
export const registrationCode = (registrationId: string) => registrationId.slice(0, 8).toUpperCase();

/** Prefilled message after an online payment. No name: the payment page can be opened by anyone with the link. */
export function paidMessage(payment: { id: string; category: string; total: number; test: boolean }): string {
  return `${payment.test ? "[UJI COBA] " : ""}Halo Admin Arzyfa FC, saya sudah membayar pendaftaran member kategori ${payment.category} (total ${formatRupiah(payment.total)}). Kode pendaftaran: ${registrationCode(payment.id)}. Mohon diperiksa. Terima kasih.`;
}

/**
 * wa.me link that opens a chat with the admin, message already typed.
 * It does NOT send automatically: the user still has to press Send in WhatsApp.
 */
export function whatsAppLink(adminNumber: string, message: string): string {
  return `https://wa.me/${adminNumber}?text=${encodeURIComponent(message)}`;
}

export const buildWhatsAppLink = (adminNumber: string, summary: ApplicantSummary) => whatsAppLink(adminNumber, registrationMessage(summary));
