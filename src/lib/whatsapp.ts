/** Prefilled WhatsApp message for the admin, built from the applicant's name. */
export function registrationMessage(fullName: string): string {
  return `Halo Admin Arzyfa FC, saya ${fullName}. Saya sudah mengisi formulir pendaftaran member Arzyfa FC. Mohon informasi untuk proses selanjutnya. Terima kasih.`;
}

/**
 * wa.me link that opens a chat with the admin, message already typed.
 * It does NOT send automatically: the user still has to press Send in WhatsApp.
 */
export function buildWhatsAppLink(adminNumber: string, fullName: string): string {
  return `https://wa.me/${adminNumber}?text=${encodeURIComponent(registrationMessage(fullName))}`;
}
