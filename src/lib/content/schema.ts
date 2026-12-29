/**
 * Website content editable from the dashboard.
 * - DEFAULTS: exactly what the site shows until the admin changes something.
 * - LIMITS: max lengths so the layout never breaks.
 * - sanitizeContent(): the same check for the browser (admin form) and the server.
 *
 * Images are written as references:
 *   "static:<key>"        photo/logo bundled with the site
 *   "media:<file>.webp"   photo/logo uploaded from the dashboard (site-media bucket)
 */

export const staticMediaKeys = [
  "photo-lineup-super-league",
  "photo-team-huddle",
  "photo-squad-jackets",
  "photo-squad-third-kit",
  "photo-players-home-kit",
  "photo-home-jersey",
  "photo-players-studio",
  "photo-squad-studio",
  "photo-players-all-kits",
  "logo-football-dept",
  "logo-calci",
  "logo-game-bell",
  "logo-kalastory",
  "logo-straight-away",
  "logo-pocari-sweat",
  "logo-swanz",
  "logo-arzyfa-raja",
  "logo-mssl",
] as const;
export type StaticMediaKey = (typeof staticMediaKeys)[number];

export type ImageRef = string;

export type LogoSize = "sm" | "md" | "lg" | "xl";
export const logoSizeLabels: Record<LogoSize, string> = { sm: "Kecil", md: "Sedang", lg: "Besar", xl: "Sangat besar" };

export interface HeroContent {
  kicker: string;
  titleLine1: string;
  titleLine2: string;
  intro: string;
  primaryCta: string;
  secondaryCta: string;
  image: ImageRef;
  imageAlt: string;
}
export interface ClubIntroContent {
  kicker: string;
  titleLine1: string;
  titleLine2: string;
  paragraph: string;
  image: ImageRef;
  imageAlt: string;
  caption: string;
}
export interface ClubFactsContent {
  items: Array<{ label: string; value: string }>;
}
export interface SponsorsContent {
  season: string;
  items: Array<{ name: string; logo: ImageRef | null; size: LogoSize }>;
}
export interface PastPartnersContent {
  title: string;
  items: Array<{ name: string; logo: ImageRef | null }>;
}
export interface GalleryContent {
  kicker: string;
  title: string;
  items: Array<{ image: ImageRef; alt: string; caption: string }>;
}
export interface JoinContent {
  kicker: string;
  titleLine1: string;
  titleHighlight: string;
  subtitle: string;
  cta: string;
  image: ImageRef;
}

/** Public contact details. Empty fields are simply not shown. */
export interface ContactContent {
  ownerName: string;
  address: string;
  email: string;
  instagram: string;
  hours: string;
}

/** Which affiliated companies the public site shows */
export interface AffiliationsContent {
  showArzyfaRaja: boolean;
  showSwanz: boolean;
}

export interface SiteContent {
  hero: HeroContent;
  club_intro: ClubIntroContent;
  club_facts: ClubFactsContent;
  sponsors: SponsorsContent;
  past_partners: PastPartnersContent;
  gallery: GalleryContent;
  join: JoinContent;
  contact: ContactContent;
  affiliations: AffiliationsContent;
}
export type ContentKey = keyof SiteContent;
export const contentKeys: ContentKey[] = ["hero", "club_intro", "club_facts", "sponsors", "past_partners", "gallery", "join", "contact", "affiliations"];

export const contentSections: Record<ContentKey, { title: string; description: string }> = {
  hero: { title: "Hero (paling atas)", description: "Judul besar, kalimat pembuka, tombol, dan foto latar beranda." },
  club_intro: { title: "Tentang klub", description: "Judul, paragraf, dan foto di bagian “Klub”." },
  club_facts: { title: "Profil klub", description: "Daftar fakta: basis, kompetisi, afiliasi, julukan." },
  sponsors: { title: "Sponsor resmi", description: "Musim sponsor dan logo yang berjalan di strip sponsor." },
  past_partners: { title: "Partner sebelumnya", description: "Brand yang pernah bekerja sama." },
  gallery: { title: "Galeri", description: "Foto-foto beserta keterangannya." },
  join: { title: "Ajakan daftar", description: "Bagian “Pendaftaran dibuka” di bawah beranda." },
  contact: { title: "Kontak & pengelola", description: "Nama pemilik, alamat, email, Instagram, dan jam layanan di halaman Kontak, Syarat & Ketentuan, Refund, dan FAQ." },
  affiliations: { title: "Afiliasi", description: "Tampilkan atau sembunyikan PT Arzyfa Raja Indoteknik dan Swanz Men's Barbershop." },
};

/** Max lengths per text field (also used as maxLength in the form) */
export const LIMITS = {
  kicker: 50,
  titleLine: 24,
  intro: 200,
  cta: 28,
  alt: 140,
  paragraph: 400,
  caption: 80,
  factLabel: 30,
  factValue: 120,
  name: 50,
  season: 20,
  title: 60,
  address: 200,
  url: 120,
  maxFacts: 8,
  maxSponsors: 20,
  maxPartners: 20,
  maxGallery: 12,
} as const;

export const DEFAULT_CONTENT: SiteContent = {
  hero: {
    kicker: "Bogor · Mini Soccer Super League",
    titleLine1: "Hometown",
    titleLine2: "Boys.",
    intro: "Arzyfa FC, klub sepak bola komunitas dari Bogor. Pendaftaran member dibuka untuk semua level.",
    primaryCta: "Daftar member",
    secondaryCta: "Hasil pertandingan",
    image: "static:photo-lineup-super-league",
    imageAlt: "Skuad Arzyfa FC berfoto bersama sebelum laga Mini Soccer Super League",
  },
  club_intro: {
    kicker: "Klub",
    titleLine1: "Dari Bogor,",
    titleLine2: "main tiap pekan.",
    paragraph:
      "Arzyfa FC adalah klub komunitas yang bertanding di Mini Soccer Super League. Member terdaftar, jadwal diumumkan di sini, dan kehadiran tiap laga dicatat admin.",
    image: "static:photo-team-huddle",
    imageAlt: "Pemain Arzyfa FC berkumpul untuk briefing di lapangan",
    caption: "Briefing sebelum kick-off.",
  },
  club_facts: {
    items: [
      { label: "Basis", value: "Bogor, Indonesia" },
      { label: "Kompetisi yang diikuti", value: "Mini Soccer Super League" },
      { label: "Afiliasi", value: "PT Arzyfa Raja Indoteknik, Swanz Men's Barbershop" },
      { label: "Julukan", value: "Hometown Boys" },
    ],
  },
  sponsors: {
    season: "2025–2026",
    items: [
      { name: "Football Dept Concept Store", logo: "static:logo-football-dept", size: "lg" },
      { name: "Calci", logo: "static:logo-calci", size: "md" },
      { name: "Game Bell Potography", logo: "static:logo-game-bell", size: "md" },
      { name: "Kalastory", logo: "static:logo-kalastory", size: "xl" },
      { name: "Straight Away", logo: "static:logo-straight-away", size: "lg" },
      { name: "Pocari Sweat", logo: "static:logo-pocari-sweat", size: "lg" },
      { name: "Swanz Men's Barbershop", logo: "static:logo-swanz", size: "sm" },
    ],
  },
  past_partners: {
    title: "Partner yang pernah bekerja sama",
    items: [
      { name: "Scarlett", logo: null },
      { name: "Sevspo", logo: null },
      { name: "Clear Men", logo: null },
      { name: "Aerostreet", logo: null },
      { name: "L-Men", logo: null },
      { name: "NBS Skincare", logo: null },
    ],
  },
  gallery: {
    kicker: "Galeri",
    title: "Foto",
    items: [
      { image: "static:photo-squad-third-kit", alt: "Skuad Arzyfa FC berseragam biru duduk di pinggir lapangan", caption: "Skuad dengan jersey biru" },
      { image: "static:photo-players-home-kit", alt: "Empat pemain Arzyfa FC berseragam oranye", caption: "Jersey kandang" },
      { image: "static:photo-home-jersey", alt: "Jersey kandang Arzyfa FC berwarna oranye di gantungan", caption: "Jersey kandang, tampak depan" },
      { image: "static:photo-players-studio", alt: "Tiga pemain Arzyfa FC berpose dengan bola", caption: "Sesi foto jersey" },
      { image: "static:photo-squad-studio", alt: "Enam pemain Arzyfa FC berpose di studio", caption: "Sesi foto jersey" },
    ],
  },
  join: {
    kicker: "Pendaftaran member",
    titleLine1: "Pendaftaran",
    titleHighlight: "dibuka.",
    subtitle: "Terbuka untuk pemula sampai pemain berpengalaman. Pilih kategori sesuai budget kamu.",
    cta: "Daftar member",
    image: "static:photo-squad-jackets",
  },
  contact: {
    ownerName: "",
    address: "",
    email: "arzyfafootballcommunity@gmail.com",
    instagram: "",
    hours: "",
  },
  affiliations: { showArzyfaRaja: true, showSwanz: true },
};

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

export type ContentErrors = Record<string, string>;

const isImageRef = (value: unknown): value is ImageRef =>
  typeof value === "string" &&
  ((value.startsWith("static:") && (staticMediaKeys as readonly string[]).includes(value.slice(7))) ||
    /^media:[a-z0-9-]+\.webp$/.test(value));

function str(raw: unknown, path: string, max: number, errors: ContentErrors, { required = true, label = "Kolom ini" } = {}): string {
  const value = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim() : "";
  if (required && !value) errors[path] = `${label} wajib diisi.`;
  else if (value.length > max) errors[path] = `Maksimal ${max} karakter (sekarang ${value.length}).`;
  return value.slice(0, max);
}

function longText(raw: unknown, path: string, max: number, errors: ContentErrors): string {
  const value = typeof raw === "string" ? raw.replace(/[ \t]+/g, " ").trim() : "";
  if (!value) errors[path] = "Kolom ini wajib diisi.";
  else if (value.length > max) errors[path] = `Maksimal ${max} karakter (sekarang ${value.length}).`;
  return value.slice(0, max);
}

function image(raw: unknown, path: string, errors: ContentErrors, fallback: ImageRef): ImageRef {
  if (isImageRef(raw)) return raw;
  errors[path] = "Pilih foto.";
  return fallback;
}

function optionalImage(raw: unknown): ImageRef | null {
  return isImageRef(raw) ? raw : null;
}

const asObject = (raw: unknown): Record<string, unknown> => (raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {});
const asArray = (raw: unknown): unknown[] => (Array.isArray(raw) ? raw : []);

/** Checks & cleans content. Always returns a complete value (bad parts → errors). */
export function sanitizeContent<K extends ContentKey>(key: K, raw: unknown): { value: SiteContent[K]; errors: ContentErrors } {
  const errors: ContentErrors = {};
  const d = DEFAULT_CONTENT;
  const o = asObject(raw);
  let value: unknown;

  switch (key) {
    case "hero":
      value = {
        kicker: str(o.kicker, "kicker", LIMITS.kicker, errors, { label: "Label" }),
        titleLine1: str(o.titleLine1, "titleLine1", LIMITS.titleLine, errors, { label: "Judul baris 1" }),
        titleLine2: str(o.titleLine2, "titleLine2", LIMITS.titleLine, errors, { required: false }),
        intro: str(o.intro, "intro", LIMITS.intro, errors, { label: "Kalimat pembuka" }),
        primaryCta: str(o.primaryCta, "primaryCta", LIMITS.cta, errors, { label: "Teks tombol" }),
        secondaryCta: str(o.secondaryCta, "secondaryCta", LIMITS.cta, errors, { label: "Teks tombol" }),
        image: image(o.image, "image", errors, d.hero.image),
        imageAlt: str(o.imageAlt, "imageAlt", LIMITS.alt, errors, { label: "Deskripsi foto" }),
      } satisfies HeroContent;
      break;
    case "club_intro":
      value = {
        kicker: str(o.kicker, "kicker", LIMITS.kicker, errors, { label: "Label" }),
        titleLine1: str(o.titleLine1, "titleLine1", LIMITS.titleLine, errors, { label: "Judul baris 1" }),
        titleLine2: str(o.titleLine2, "titleLine2", LIMITS.titleLine, errors, { required: false }),
        paragraph: longText(o.paragraph, "paragraph", LIMITS.paragraph, errors),
        image: image(o.image, "image", errors, d.club_intro.image),
        imageAlt: str(o.imageAlt, "imageAlt", LIMITS.alt, errors, { label: "Deskripsi foto" }),
        caption: str(o.caption, "caption", LIMITS.caption, errors, { required: false }),
      } satisfies ClubIntroContent;
      break;
    case "club_facts": {
      const items = asArray(o.items).slice(0, LIMITS.maxFacts).map((item, index) => {
        const row = asObject(item);
        return {
          label: str(row.label, `items.${index}.label`, LIMITS.factLabel, errors, { label: "Judul" }),
          value: str(row.value, `items.${index}.value`, LIMITS.factValue, errors, { label: "Isi" }),
        };
      });
      if (items.length === 0) errors.items = "Isi minimal satu baris.";
      value = { items } satisfies ClubFactsContent;
      break;
    }
    case "sponsors": {
      const items = asArray(o.items).slice(0, LIMITS.maxSponsors).map((item, index) => {
        const row = asObject(item);
        const size = (["sm", "md", "lg", "xl"] as const).find((value) => value === row.size) ?? "md";
        return { name: str(row.name, `items.${index}.name`, LIMITS.name, errors, { label: "Nama sponsor" }), logo: optionalImage(row.logo), size };
      });
      value = { season: str(o.season, "season", LIMITS.season, errors, { label: "Musim" }), items } satisfies SponsorsContent;
      break;
    }
    case "past_partners": {
      const items = asArray(o.items).slice(0, LIMITS.maxPartners).map((item, index) => {
        const row = asObject(item);
        return { name: str(row.name, `items.${index}.name`, LIMITS.name, errors, { label: "Nama partner" }), logo: optionalImage(row.logo) };
      });
      value = { title: str(o.title, "title", LIMITS.title, errors, { label: "Judul" }), items } satisfies PastPartnersContent;
      break;
    }
    case "gallery": {
      const items = asArray(o.items).slice(0, LIMITS.maxGallery).map((item, index) => {
        const row = asObject(item);
        return {
          image: image(row.image, `items.${index}.image`, errors, d.gallery.items[0]!.image),
          alt: str(row.alt, `items.${index}.alt`, LIMITS.alt, errors, { label: "Deskripsi foto" }),
          caption: str(row.caption, `items.${index}.caption`, LIMITS.caption, errors, { required: false }),
        };
      });
      value = {
        kicker: str(o.kicker, "kicker", LIMITS.kicker, errors, { label: "Label" }),
        title: str(o.title, "title", LIMITS.title, errors, { label: "Judul" }),
        items,
      } satisfies GalleryContent;
      break;
    }
    case "join":
      value = {
        kicker: str(o.kicker, "kicker", LIMITS.kicker, errors, { label: "Label" }),
        titleLine1: str(o.titleLine1, "titleLine1", LIMITS.titleLine, errors, { label: "Judul baris 1" }),
        titleHighlight: str(o.titleHighlight, "titleHighlight", LIMITS.titleLine, errors, { required: false }),
        subtitle: str(o.subtitle, "subtitle", LIMITS.intro, errors, { label: "Kalimat" }),
        cta: str(o.cta, "cta", LIMITS.cta, errors, { label: "Teks tombol" }),
        image: image(o.image, "image", errors, d.join.image),
      } satisfies JoinContent;
      break;
    case "contact": {
      const email = str(o.email, "email", LIMITS.url, errors, { label: "Email" });
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Format email tidak valid.";
      const instagram = str(o.instagram, "instagram", LIMITS.url, errors, { required: false });
      if (instagram && !/^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._]+\/?$/.test(instagram)) errors.instagram = "Tulis tautan lengkap, contoh https://instagram.com/namaakun";
      value = {
        ownerName: str(o.ownerName, "ownerName", LIMITS.name, errors, { required: false }),
        address: str(o.address, "address", LIMITS.address, errors, { required: false }),
        email,
        instagram,
        hours: str(o.hours, "hours", LIMITS.title, errors, { required: false }),
      } satisfies ContactContent;
      break;
    }
    case "affiliations":
      value = { showArzyfaRaja: o.showArzyfaRaja !== false, showSwanz: o.showSwanz !== false } satisfies AffiliationsContent;
      break;
  }
  return { value: value as SiteContent[K], errors };
}
