/**
 * Registration form rules. Used in TWO places:
 *  - in the browser (so errors show up immediately)
 *  - on the server (the real check; browser checks can be bypassed)
 */
import type { DominantFoot, FootballPosition } from "@/types/domain";

export const positionOptions: Array<{ value: FootballPosition; label: string }> = [
  { value: "GK", label: "Kiper" },
  { value: "DEF", label: "Bek" },
  { value: "MID", label: "Gelandang" },
  { value: "FWD", label: "Penyerang" },
];

export const footOptions: Array<{ value: DominantFoot; label: string }> = [
  { value: "kanan", label: "Kanan" },
  { value: "kiri", label: "Kiri" },
  { value: "dua-duanya", label: "Dua-duanya" },
];

export const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const REASON_MAX_LENGTH = 500;
const MIN_AGE = 10;
const MAX_AGE = 70;

export type RegistrationField =
  | "fullName"
  | "whatsapp"
  | "birthDate"
  | "city"
  | "position"
  | "dominantFoot"
  | "photo"
  | "reason";

export type FieldErrors = Partial<Record<RegistrationField, string>>;

export interface RegistrationInput {
  fullName: string;
  whatsapp: string;
  birthDate: string;
  city: string;
  position: string;
  dominantFoot: string;
  reason: string;
  photo: { size: number; type: string } | null;
}

export interface ValidRegistration {
  fullName: string;
  /** Format 62xxxxxxxxxx */
  whatsapp: string;
  birthDate: string;
  city: string;
  position: FootballPosition;
  dominantFoot: DominantFoot;
  reason: string | null;
}

/** "0812-3456 7890" / "+62 812..." / "812..." → "628123456789". null if not an Indonesian mobile number. */
export function normalizeWhatsApp(raw: string): string | null {
  let digits = raw.replace(/[\s\-().]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (!/^\d+$/.test(digits)) return null;
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) digits = `62${digits}`;
  return /^628\d{8,11}$/.test(digits) ? digits : null;
}

function ageOn(birthDate: string, today: Date): number {
  const [year, month, day] = birthDate.split("-").map(Number);
  let age = today.getFullYear() - year!;
  const beforeBirthday = today.getMonth() + 1 < month! || (today.getMonth() + 1 === month && today.getDate() < day!);
  if (beforeBirthday) age -= 1;
  return age;
}

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const collapseSpaces = (value: string) => value.trim().replace(/\s+/g, " ");

export function validateRegistration(
  input: RegistrationInput,
  today: Date,
): { errors: FieldErrors; data: ValidRegistration | null } {
  const errors: FieldErrors = {};

  const fullName = collapseSpaces(input.fullName);
  if (!fullName) errors.fullName = "Nama lengkap wajib diisi.";
  else if (fullName.length < 3 || fullName.length > 80) errors.fullName = "Nama harus 3–80 karakter.";
  else if (!/^[\p{L}][\p{L} .'-]*$/u.test(fullName)) errors.fullName = "Nama hanya boleh berisi huruf, spasi, titik, tanda kutip, atau tanda hubung.";

  const whatsapp = normalizeWhatsApp(input.whatsapp);
  if (!input.whatsapp.trim()) errors.whatsapp = "Nomor WhatsApp wajib diisi.";
  else if (!whatsapp) errors.whatsapp = "Gunakan nomor HP Indonesia, contoh 0812 3456 7890.";

  if (!input.birthDate) errors.birthDate = "Tanggal lahir wajib diisi.";
  else if (!isRealDate(input.birthDate)) errors.birthDate = "Tanggal lahir tidak valid.";
  else {
    const age = ageOn(input.birthDate, today);
    if (age < 0) errors.birthDate = "Tanggal lahir tidak boleh di masa depan.";
    else if (age < MIN_AGE || age > MAX_AGE) errors.birthDate = `Usia pendaftar harus ${MIN_AGE}–${MAX_AGE} tahun.`;
  }

  const city = collapseSpaces(input.city);
  if (!city) errors.city = "Kota/domisili wajib diisi.";
  else if (city.length < 2 || city.length > 60) errors.city = "Kota/domisili harus 2–60 karakter.";

  const position = positionOptions.find((option) => option.value === input.position)?.value;
  if (!position) errors.position = "Pilih posisi bermain.";

  const dominantFoot = footOptions.find((option) => option.value === input.dominantFoot)?.value;
  if (!dominantFoot) errors.dominantFoot = "Pilih kaki dominan.";

  if (!input.photo || input.photo.size === 0) errors.photo = "Foto profil wajib diunggah.";
  else if (!(PHOTO_TYPES as readonly string[]).includes(input.photo.type)) errors.photo = "Foto harus berformat JPG, PNG, atau WEBP.";
  else if (input.photo.size > PHOTO_MAX_BYTES) errors.photo = "Ukuran foto maksimal 2 MB.";

  const reason = input.reason.trim();
  if (reason.length > REASON_MAX_LENGTH) errors.reason = `Alasan maksimal ${REASON_MAX_LENGTH} karakter.`;

  if (Object.keys(errors).length > 0 || !whatsapp || !position || !dominantFoot) {
    return { errors, data: null };
  }
  return {
    errors,
    data: { fullName, whatsapp, birthDate: input.birthDate, city, position, dominantFoot, reason: reason || null },
  };
}

/** Checks a file's real contents (not just its name) to make sure it's a JPG/PNG/WEBP image. */
export function detectImageType(bytes: Uint8Array): (typeof PHOTO_TYPES)[number] | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** sessionStorage key for the applicant name (shown on the confirmation page; gone when the tab closes). */
export const APPLICANT_STORAGE_KEY = "arzyfa:applicant";
