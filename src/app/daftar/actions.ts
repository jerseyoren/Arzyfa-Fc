"use server";

import { detectImageType, validateRegistration, type FieldErrors } from "@/lib/registration";

export type RegistrationResult =
  | { status: "success"; applicantName: string; saved: false }
  | { status: "error"; errors: FieldErrors; message?: string };

const text = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

/**
 * Server-side check for the registration form.
 * Never trust browser checks alone; everything is validated again here.
 *
 * STATUS: Supabase isn't connected yet (Phase 4), so the data is NOT saved.
 * Later: insert into `registrations` (status "pending") + upload the photo to Supabase Storage.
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
  if (photo && !errors.photo) {
    const header = new Uint8Array(await photo.slice(0, 12).arrayBuffer());
    if (!detectImageType(header)) errors.photo = "File foto tidak dikenali sebagai gambar JPG, PNG, atau WEBP.";
  }

  if (!data || Object.keys(errors).length > 0) {
    return { status: "error", errors, message: "Periksa lagi isian yang ditandai." };
  }

  // TODO Phase 4: save to Supabase. Until then nothing is saved.
  return { status: "success", applicantName: data.fullName, saved: false };
}
