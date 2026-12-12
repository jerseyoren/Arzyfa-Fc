import { formatRupiah } from "@/lib/membership";
import type { ApplicantSummary } from "@/lib/registration";

/** Prefilled WhatsApp message for the admin, built from the registration summary. */
export function registrationMessage(summary: ApplicantSummary): string {
  return `Halo Admin Arzyfa FC, saya ${summary.name}. Saya sudah mengisi formulir member Arzyfa FC kategori ${summary.category} (total ${formatRupiah(summary.total)}, metode ${summary.method}). Mohon informasi pembayarannya. Terima kasih.`;
}

/**
 * wa.me link that opens a chat with the admin, message already typed.
 * It does NOT send automatically: the user still has to press Send in WhatsApp.
 */
export function buildWhatsAppLink(adminNumber: string, summary: ApplicantSummary): string {
  return `https://wa.me/${adminNumber}?text=${encodeURIComponent(registrationMessage(summary))}`;
}
