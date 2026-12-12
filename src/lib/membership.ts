/**
 * Paid membership: categories, payment methods, service fees, jersey.
 * Used in the browser (preview) AND on the server (the real calculation).
 * The price stored/billed is ALWAYS recomputed on the server from the database.
 */

export interface MembershipCategory {
  id: string;
  code: string;
  name: string;
  price: number;
  includes: string[];
  includesJersey: boolean;
  isRenewal: boolean;
  active: boolean;
  sortOrder: number;
}

export interface PaymentMethod {
  code: string;
  label: string;
  feePercent: number;
  feeFlat: number;
  active: boolean;
  sortOrder: number;
}

export interface MembershipSettings {
  season: string;
  registrationOpen: boolean;
  terms: string[];
}

export interface MembershipOffer {
  settings: MembershipSettings;
  categories: MembershipCategory[];
  methods: PaymentMethod[];
}

export const jerseySizes = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"] as const;
export type JerseySize = (typeof jerseySizes)[number];

export const jerseyTypeOptions = [
  { value: "player", label: "Player" },
  { value: "gk", label: "GK (kiper)" },
] as const;
export type JerseyType = (typeof jerseyTypeOptions)[number]["value"];

export const jerseyTypeLabels: Record<JerseyType, string> = { player: "Player", gk: "GK" };

export type PaymentStatus = "unpaid" | "pending" | "paid" | "expired" | "failed" | "cancelled";

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  unpaid: "Belum bayar",
  pending: "Menunggu pembayaran",
  paid: "Lunas",
  expired: "Kedaluwarsa",
  failed: "Gagal",
  cancelled: "Dibatalkan",
};

export const JERSEY_NAME_MAX = 12;

/** Service fee (paid by the registrant), rounded up to whole rupiah */
export function serviceFee(amount: number, method: Pick<PaymentMethod, "feePercent" | "feeFlat">): number {
  return Math.ceil((amount * method.feePercent) / 100) + method.feeFlat;
}

export function orderTotal(category: Pick<MembershipCategory, "price">, method: Pick<PaymentMethod, "feePercent" | "feeFlat">) {
  const fee = serviceFee(category.price, method);
  return { amount: category.price, fee, total: category.price + fee };
}

const rupiahFormat = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
export const formatRupiah = (value: number) => rupiahFormat.format(value).replace(/\s/g, " ");

/** "arzyfa 12" / "ARZYFA-00012" / "12" → "ARZYFA-00012". null if not valid. */
export function normalizeMemberCode(raw: string): string | null {
  const digits = raw.toUpperCase().replace(/^\s*ARZYFA\s*-?\s*/, "").trim();
  if (!/^\d{1,5}$/.test(digits) || Number(digits) === 0) return null;
  return `ARZYFA-${digits.padStart(5, "0")}`;
}

export interface JerseyInput {
  jerseyType: string;
  jerseySize: string;
  jerseyName: string;
  jerseyNumber: string;
}

export interface ValidJersey {
  jerseyType: JerseyType;
  jerseySize: JerseySize;
  jerseyName: string;
  jerseyNumber: number;
}

export type JerseyField = keyof JerseyInput;

export function validateJersey(input: JerseyInput): { errors: Partial<Record<JerseyField, string>>; data: ValidJersey | null } {
  const errors: Partial<Record<JerseyField, string>> = {};

  const jerseyType = jerseyTypeOptions.find((option) => option.value === input.jerseyType)?.value;
  if (!jerseyType) errors.jerseyType = "Pilih jersey Player atau GK.";

  const jerseySize = jerseySizes.find((size) => size === input.jerseySize);
  if (!jerseySize) errors.jerseySize = "Pilih ukuran jersey.";

  const jerseyName = input.jerseyName.trim().replace(/\s+/g, " ").toUpperCase();
  if (!jerseyName) errors.jerseyName = "Nama punggung wajib diisi.";
  else if (jerseyName.length > JERSEY_NAME_MAX) errors.jerseyName = `Nama punggung maksimal ${JERSEY_NAME_MAX} huruf.`;
  else if (!/^[A-Z0-9 .'-]+$/.test(jerseyName)) errors.jerseyName = "Gunakan huruf A–Z, angka, spasi, titik, atau tanda hubung saja.";

  const numberText = input.jerseyNumber.trim();
  const jerseyNumber = Number(numberText);
  if (!numberText) errors.jerseyNumber = "Nomor punggung wajib diisi.";
  else if (!/^\d{1,2}$/.test(numberText) || jerseyNumber > 99) errors.jerseyNumber = "Nomor punggung 0–99.";

  if (Object.keys(errors).length > 0 || !jerseyType || !jerseySize) return { errors, data: null };
  return { errors, data: { jerseyType, jerseySize, jerseyName, jerseyNumber } };
}

/** Badge color for payment status in the admin */
export const paymentTone = (status: PaymentStatus) =>
  status === "paid" ? ("success" as const) : status === "unpaid" || status === "pending" ? ("warning" as const) : ("danger" as const);
