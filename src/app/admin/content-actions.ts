"use server";

import { refresh, updateTag } from "next/cache";
import sharp from "sharp";
import { requireAdmin } from "@/lib/auth/admin";
import { CONTENT_CACHE_TAG } from "@/lib/content/get";
import { contentKeys, sanitizeContent, type ContentErrors, type ContentKey } from "@/lib/content/schema";
import { detectImageType } from "@/lib/registration";

export type ContentActionState = { ok: boolean; message: string; errors?: ContentErrors } | null;

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

type AdminClient = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

/**
 * Process an uploaded image → WEBP → site-media folder. Returns "media:<file>.webp".
 * Photos: max 2000px. Logos: max 800x400 (transparency kept).
 */
async function storeImage(supabase: AdminClient, key: ContentKey, file: File, kind: "photo" | "logo"): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Foto terlalu besar (maks 3 MB setelah dikecilkan).");
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!detectImageType(new Uint8Array(bytes.subarray(0, 12)))) throw new Error("File harus gambar JPG, PNG, atau WEBP.");

  const pipeline = sharp(bytes).rotate();
  const webp = await (kind === "photo"
    ? pipeline.resize(2000, 2000, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 })
    : pipeline.resize(800, 400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 90 })
  ).toBuffer();

  const name = `${key.replace(/_/g, "-")}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.webp`;
  const upload = await supabase.storage.from("site-media").upload(name, webp, { contentType: "image/webp", upsert: false });
  if (upload.error) {
    console.error("[content] upload failed:", upload.error.message);
    throw new Error("Foto gagal diunggah. Coba lagi.");
  }
  return `media:${name}`;
}

/** Replace every "upload:<token>" in the content with the uploaded file's reference. */
async function resolveUploads(value: unknown, replace: (token: string) => Promise<string>): Promise<unknown> {
  if (typeof value === "string" && value.startsWith("upload:")) return replace(value.slice(7));
  if (Array.isArray(value)) return Promise.all(value.map((item) => resolveUploads(item, replace)));
  if (value && typeof value === "object") {
    const entries = await Promise.all(Object.entries(value).map(async ([k, v]) => [k, await resolveUploads(v, replace)] as const));
    return Object.fromEntries(entries);
  }
  return value;
}

/**
 * Save one section's content.
 * formData: "payload" (JSON of the content) + "file:<token>" / "kind:<token>" for new images.
 */
export async function saveContent(key: ContentKey, formData: FormData): Promise<ContentActionState> {
  const { supabase, user } = await requireAdmin();
  if (!contentKeys.includes(key)) return { ok: false, message: "Bagian tidak dikenal." };

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  } catch {
    return { ok: false, message: "Data tidak valid. Muat ulang halaman lalu coba lagi." };
  }

  // Validate text first (without the new images) so mistakes show before any upload
  const preview = sanitizeContent(key, JSON.parse(JSON.stringify(raw, (_k, v) => (typeof v === "string" && v.startsWith("upload:") ? "static:photo-team-huddle" : v))));
  if (Object.keys(preview.errors).length > 0) {
    return { ok: false, message: "Periksa lagi isian yang ditandai.", errors: preview.errors };
  }

  let withImages: unknown;
  try {
    withImages = await resolveUploads(raw, async (token) => {
      const file = formData.get(`file:${token}`);
      const kind = formData.get(`kind:${token}`) === "logo" ? "logo" : "photo";
      if (!(file instanceof File) || file.size === 0) throw new Error("Foto yang dipilih tidak terkirim. Pilih ulang fotonya.");
      return storeImage(supabase, key, file, kind);
    });
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Foto gagal diproses." };
  }

  const { value, errors } = sanitizeContent(key, withImages);
  if (Object.keys(errors).length > 0) return { ok: false, message: "Periksa lagi isian yang ditandai.", errors };

  const { error } = await supabase.from("site_content").upsert({ key, value, updated_by: user.id }, { onConflict: "key" });
  if (error) return { ok: false, message: error.message };

  updateTag(CONTENT_CACHE_TAG);
  refresh();
  return { ok: true, message: "Tersimpan. Perubahan sudah tampil di situs." };
}

/** Back to the default content (deletes the saved version). */
export async function resetContent(key: ContentKey): Promise<ContentActionState> {
  const { supabase } = await requireAdmin();
  if (!contentKeys.includes(key)) return { ok: false, message: "Bagian tidak dikenal." };
  const { error } = await supabase.from("site_content").delete().eq("key", key);
  if (error) return { ok: false, message: error.message };
  updateTag(CONTENT_CACHE_TAG);
  refresh();
  return { ok: true, message: "Dikembalikan ke isi awal." };
}
