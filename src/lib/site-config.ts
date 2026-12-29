/**
 * Global site settings.
 * Private values (the admin WhatsApp number) come from environment
 * variables, never from source code. See .env.example.
 */
export const siteConfig = {
  name: "Arzyfa FC",
  shortName: "ARZYFA",
  /** Text printed on the Arzyfa jersey */
  motto: "Hometown Boys",
  city: "Bogor, Indonesia",
  tagline: "Klub sepak bola komunitas dari Bogor.",
  description:
    "Situs resmi Arzyfa FC, klub komunitas dari Bogor dan peserta Mini Soccer Super League: jadwal, hasil pertandingan, pendaftaran member, dan ranking pemain.",
  memberIdPrefix: "ARZYFA",
  timeZone: "Asia/Jakarta",
  locale: "id-ID",
  /** Photo credits (watermarks on the source photos) */
  photoCredits: ["Ihwal Per Photography", "SA Sport Photography", "Mini Soccer Super League"],
} as const;

export const mainNav = [
  { href: "/", label: "Beranda" },
  { href: "/#hasil", label: "Hasil" },
  { href: "/#jadwal", label: "Jadwal" },
  { href: "/ranking", label: "Ranking" },
  { href: "/tentang", label: "Klub" },
] as const;

export const helpNav = [
  { href: "/faq", label: "FAQ" },
  { href: "/kontak", label: "Kontak" },
  { href: "/syarat-ketentuan", label: "Syarat & Ketentuan" },
  { href: "/kebijakan-refund", label: "Kebijakan Refund" },
] as const;

/** Admin WhatsApp number in international format without "+" (e.g. 628xxxxxxxxxx). */
export function getAdminWhatsAppNumber(): string | null {
  const raw = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP_NUMBER?.replace(/\D/g, "");
  return raw && raw.length >= 8 ? raw : null;
}

/**
 * The site's main address. Vercel fills VERCEL_PROJECT_PRODUCTION_URL with the custom
 * domain once one is connected, so nothing here changes when the domain does.
 */
export function getSiteUrl(): URL {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return new URL(host ? `https://${host}` : "http://localhost:3000");
}

/**
 * Is the site public (allowed on Google)?
 * Default: NO (preview). Set the environment variable SITE_PUBLIC=true at launch.
 */
export function isSitePublic(): boolean {
  return process.env.SITE_PUBLIC === "true";
}
