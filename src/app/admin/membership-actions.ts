"use server";

import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { MEMBERSHIP_CACHE_TAG } from "@/lib/data/membership";
import type { ActionState } from "./actions";

const text = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
};
const checked = (formData: FormData, key: string) => formData.get(key) === "on";
const lines = (value: string, max: number) =>
  value
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .slice(0, max);

/** "339.900" / "Rp 339,900" / "339900" → 339900 */
const rupiah = (value: string) => {
  const digits = value.replace(/[^\d]/g, "");
  return digits ? Number(digits) : NaN;
};

function done(message: string): ActionState {
  updateTag(MEMBERSHIP_CACHE_TAG);
  refresh();
  return { ok: true, message };
}

/* ---------- General settings ---------- */

export async function saveMembershipSettings(formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const season = text(formData, "season");
  const terms = lines(text(formData, "terms"), 10);
  const errors: Record<string, string> = {};
  if (season.length < 2 || season.length > 20) errors.season = "Musim 2–20 karakter, contoh 2025–2026.";
  if (terms.some((term) => term.length > 300)) errors.terms = "Setiap ketentuan maksimal 300 karakter.";
  if (Object.keys(errors).length > 0) return { ok: false, message: "Periksa lagi isian yang ditandai.", errors };

  const { error } = await supabase
    .from("membership_settings")
    .update({ season, registration_open: checked(formData, "registrationOpen"), terms })
    .eq("id", true);
  if (error) return { ok: false, message: `Gagal menyimpan: ${error.message}` };
  return done("Pengaturan pendaftaran disimpan.");
}

/* ---------- Categories ---------- */

const slug = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24) || "kategori";

export async function saveCategory(categoryId: string | null, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const name = text(formData, "name");
  const price = rupiah(text(formData, "price"));
  const includes = lines(text(formData, "includes"), 15);
  const isRenewal = checked(formData, "isRenewal");
  const includesJersey = !isRenewal && checked(formData, "includesJersey");
  const sortOrder = Number(text(formData, "sortOrder") || "1");

  const errors: Record<string, string> = {};
  if (name.length < 2 || name.length > 40) errors.name = "Nama kategori 2–40 karakter.";
  if (!Number.isInteger(price) || price < 1000 || price > 100_000_000) errors.price = "Harga minimal Rp1.000, tulis angka saja (contoh 339900).";
  if (includes.some((item) => item.length > 40)) errors.includes = "Setiap baris isi paket maksimal 40 karakter.";
  if (!Number.isInteger(sortOrder) || sortOrder < 1 || sortOrder > 99) errors.sortOrder = "Urutan 1–99.";
  if (Object.keys(errors).length > 0) return { ok: false, message: "Periksa lagi isian yang ditandai.", errors };

  const values = { name, price, includes, includes_jersey: includesJersey, is_renewal: isRenewal, active: checked(formData, "active"), sort_order: sortOrder };
  const { error } = categoryId
    ? await supabase.from("membership_categories").update(values).eq("id", categoryId)
    : await supabase.from("membership_categories").insert({ ...values, code: `${slug(name)}-${Date.now().toString(36).slice(-4)}` });
  if (error) return { ok: false, message: `Gagal menyimpan: ${error.message}` };
  return done(categoryId ? `Kategori ${name} disimpan.` : `Kategori ${name} ditambahkan.`);
}

/** Delete only if no one has registered with it yet; otherwise deactivate instead. */
export async function deleteCategory(categoryId: string): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const { count } = await supabase.from("registrations").select("id", { count: "exact", head: true }).eq("category_id", categoryId);
  if ((count ?? 0) > 0) {
    return { ok: false, message: "Kategori ini sudah dipakai pendaftar, jadi tidak bisa dihapus. Matikan “Tampilkan” saja." };
  }
  const { error } = await supabase.from("membership_categories").delete().eq("id", categoryId);
  if (error) return { ok: false, message: `Gagal menghapus: ${error.message}` };
  return done("Kategori dihapus.");
}

/* ---------- Payment methods & service fees ---------- */

export async function savePaymentMethod(code: string, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const label = text(formData, "label");
  const feePercent = Number(text(formData, "feePercent").replace(",", ".") || "0");
  const feeFlat = rupiah(text(formData, "feeFlat") || "0");

  const errors: Record<string, string> = {};
  if (label.length < 2 || label.length > 40) errors.label = "Nama 2–40 karakter.";
  if (!Number.isFinite(feePercent) || feePercent < 0 || feePercent > 10) errors.feePercent = "Persen 0–10.";
  if (!Number.isInteger(feeFlat) || feeFlat < 0 || feeFlat > 100_000) errors.feeFlat = "Biaya tetap Rp0–100.000.";
  if (Object.keys(errors).length > 0) return { ok: false, message: "Periksa lagi isian yang ditandai.", errors };

  const { error } = await supabase
    .from("payment_methods")
    .update({ label, fee_percent: Math.round(feePercent * 100) / 100, fee_flat: feeFlat, active: checked(formData, "active") })
    .eq("code", code);
  if (error) return { ok: false, message: `Gagal menyimpan: ${error.message}` };
  return done(`${label} disimpan.`);
}

/* ---------- Payment status (manual, for transfers outside online payment) ---------- */

export async function setPaymentStatus(registrationId: string, paid: boolean): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const { data: current } = await supabase.from("registrations").select("payment_status").eq("id", registrationId).maybeSingle();
  if (!current) return { ok: false, message: "Pendaftaran tidak ditemukan." };
  const { error } = await supabase
    .from("registrations")
    .update(paid ? { payment_status: "paid", paid_at: new Date().toISOString(), payment_test: false } : { payment_status: "unpaid", paid_at: null, payment_url: null, payment_test: false })
    .eq("id", registrationId);
  if (error) return { ok: false, message: `Gagal menyimpan: ${error.message}` };
  refresh();
  return { ok: true, message: paid ? "Ditandai LUNAS." : "Status bayar dikembalikan ke “Belum bayar”." };
}
