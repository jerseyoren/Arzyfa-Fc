"use server";

import { detectImageType, validateRegistration, type FieldErrors } from "@/lib/registration";
import { createPublicServerClient } from "@/lib/supabase/server";

export type RegistrationResult =
  | { status: "success"; applicantName: string; saved: boolean }
  | { status: "error"; errors: FieldErrors; message?: string };

const text = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

const extensionFor = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

/**
 * Receives the registration form.
 * 1) Checks EVERYTHING again on the server (browser checks can be bypassed).
 * 2) Checks the photo's real contents.
 * 3) Saves the photo to Supabase Storage (private folder) and the data to the `registrations` table, status "pending".
 * If Supabase isn't configured, nothing is saved (trial mode).
 */
export async function submitRegistration(formData: FormData): Promise<RegistrationResult> {
  const photoEntry = formData.get("photo");
  const photo = photoEntry instanceof File && photoEntry.size > 0 ? photoEntry : null;

  const { errors, data } = validateRegistration(
    {
      fullName: text(formData, "fullName"),
      whatsapp: text(formData, "whatsapp"),
      birthDate: text(formData, "birthDate"),
      city: text(formData, "city"),
      position: text(formData, "position"),
      dominantFoot: text(formData, "dominantFoot"),
      reason: text(formData, "reason"),
      photo: photo ? { size: photo.size, type: photo.type } : null,
    },
    new Date(),
  );

  // Check the photo's real contents, so a file renamed to .jpg doesn't get through
  let photoType: keyof typeof extensionFor | null = null;
  if (photo && !errors.photo) {
    photoType = detectImageType(new Uint8Array(await photo.slice(0, 12).arrayBuffer()));
    if (!photoType) errors.photo = "File foto tidak dikenali sebagai gambar JPG, PNG, atau WEBP.";
  }

  if (!data || !photo || !photoType || Object.keys(errors).length > 0) {
    return { status: "error", errors, message: "Periksa lagi isian yang ditandai." };
  }

  const supabase = createPublicServerClient();
  if (!supabase) {
    // Trial mode: the database isn't connected yet
    return { status: "success", applicantName: data.fullName, saved: false };
  }

  // 1) Upload the photo into the private folder. Its name is random, never from the user's file name.
  const photoPath = `pending/${crypto.randomUUID()}.${extensionFor[photoType]}`;
  const upload = await supabase.storage
    .from("registration-photos")
    .upload(photoPath, photo, { contentType: photoType, upsert: false });
  if (upload.error) {
    console.error("[registration] photo upload failed:", upload.error.message);
    return { status: "error", errors: {}, message: "Foto gagal diunggah. Coba lagi beberapa saat lagi." };
  }

  // 2) Save the registration data (status "pending")
  const insert = await supabase.from("registrations").insert({
    full_name: data.fullName,
    whatsapp: data.whatsapp,
    birth_date: data.birthDate,
    city: data.city,
    position: data.position,
    dominant_foot: data.dominantFoot,
    reason: data.reason,
    photo_path: photoPath,
  });

  if (insert.error) {
    if (insert.error.code === "23505") {
      return {
        status: "error",
        errors: { whatsapp: "Pendaftaran dengan nomor ini sudah kami terima dan sedang diproses admin." },
        message: "Nomor WhatsApp ini sudah terdaftar dan menunggu persetujuan.",
      };
    }
    console.error("[registration] insert failed:", insert.error.code, insert.error.message);
    return { status: "error", errors: {}, message: "Pendaftaran gagal disimpan. Coba lagi beberapa saat lagi." };
  }

  return { status: "success", applicantName: data.fullName, saved: true };
}
