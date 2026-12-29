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
 * The site's main address, filled in by the host: VERCEL_PROJECT_PRODUCTION_URL on Vercel,
 * URL on Netlify. Both switch to the custom domain once one is connected.
 */
export function getSiteUrl(): URL {
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelHost) return new URL(`https://${vercelHost}`);
  if (process.env.NETLIFY && process.env.URL) return new URL(process.env.URL);
  return new URL("http://localhost:3000");
}

/**
 * Is the site public (allowed on Google)?
 * Default: NO (preview). Set the environment variable SITE_PUBLIC=true at launch.
 */
export function isSitePublic(): boolean {
  return process.env.SITE_PUBLIC === "true";
}
