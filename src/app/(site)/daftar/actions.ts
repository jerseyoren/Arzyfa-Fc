"use server";

import { loadMembershipOffer } from "@/lib/data/membership";
import { fintarMethod } from "@/lib/payment/fintar";
import { canUsePayment } from "@/lib/payment/registration-payment";
import { detectImageType, validateApplication, type ApplicantSummary, type FieldErrors } from "@/lib/registration";
import { createPublicServerClient } from "@/lib/supabase/server";

export type RegistrationResult =
  | { status: "success"; summary: ApplicantSummary; saved: boolean; /** Online payment page, if available */ paymentPath: string | null }
  | { status: "error"; errors: FieldErrors; message?: string };

const text = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

const extensionFor = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

/**
 * Receives the registration form.
 * 1) Reads categories & prices FRESH from the database (the price from the browser is never used).
 * 2) Checks EVERYTHING again on the server (browser checks can be bypassed).
 * 3) New member: checks the photo's real contents, stores it in the private folder.
 *    Renewal: checks that the old member number really exists.
 * 4) Saves to `registrations`: status "pending", payment "unpaid".
 */
export async function submitRegistration(formData: FormData): Promise<RegistrationResult> {
  const supabase = createPublicServerClient();
  if (!supabase) return { status: "error", errors: {}, message: "Pendaftaran belum dibuka (database belum tersambung)." };

  const offer = await loadMembershipOffer(supabase);
  if (!offer) return { status: "error", errors: {}, message: "Data kategori gagal dimuat. Coba lagi beberapa saat lagi." };
  if (!offer.settings.registrationOpen) return { status: "error", errors: {}, message: "Pendaftaran member sedang ditutup." };

  const photoEntry = formData.get("photo");
  const photo = photoEntry instanceof File && photoEntry.size > 0 ? photoEntry : null;

  const { errors, data } = validateApplication(
    {
      categoryId: text(formData, "categoryId"),
      memberCode: text(formData, "memberCode"),
      paymentMethod: text(formData, "paymentMethod"),
      fullName: text(formData, "fullName"),
      whatsapp: text(formData, "whatsapp"),
      birthDate: text(formData, "birthDate"),
      city: text(formData, "city"),
      position: text(formData, "position"),
      dominantFoot: text(formData, "dominantFoot"),
      reason: text(formData, "reason"),
      photo: photo ? { size: photo.size, type: photo.type } : null,
      jerseyType: text(formData, "jerseyType"),
      jerseySize: text(formData, "jerseySize"),
      jerseyName: text(formData, "jerseyName"),
      jerseyNumber: text(formData, "jerseyNumber"),
    },
    offer,
    new Date(),
  );

  // New member: check the photo's real contents, so a file renamed to .jpg doesn't get through
  let photoType: keyof typeof extensionFor | null = null;
  if (data && !data.isRenewal) {
    if (photo) photoType = detectImageType(new Uint8Array(await photo.slice(0, 12).arrayBuffer()));
    if (!photoType) errors.photo = "File foto tidak dikenali sebagai gambar JPG, PNG, atau WEBP.";
  }

  // Renewal: the old member number must exist
  if (data?.isRenewal && data.memberCode) {
    const { data: exists, error } = await supabase.rpc("member_code_exists", { p_code: data.memberCode });
    if (error) {
      console.error("[registration] member check failed:", error.message);
      return { status: "error", errors: {}, message: "Nomor member gagal diperiksa. Coba lagi beberapa saat lagi." };
    }
    if (!exists) errors.memberCode = `Nomor member ${data.memberCode} tidak ditemukan. Periksa lagi kartu member kamu.`;
  }

  if (!data || Object.keys(errors).length > 0) {
    return { status: "error", errors, message: "Periksa lagi isian yang ditandai." };
  }

  // 1) New member: upload the photo into the private folder. Random name, never the user's file name.
  let photoPath: string | null = null;
  if (!data.isRenewal && photo && photoType) {
    photoPath = `pending/${crypto.randomUUID()}.${extensionFor[photoType]}`;
    const upload = await supabase.storage.from("registration-photos").upload(photoPath, photo, { contentType: photoType, upsert: false });
    if (upload.error) {
      console.error("[registration] photo upload failed:", upload.error.message);
      return { status: "error", errors: {}, message: "Foto gagal diunggah. Coba lagi beberapa saat lagi." };
    }
  }

  // 2) Save (status "pending", payment "unpaid"; the price was computed on the server)
  const registrationId = crypto.randomUUID();
  const insert = await supabase.from("registrations").insert({
    id: registrationId,
    full_name: data.fullName,
    whatsapp: data.whatsapp,
    birth_date: data.person?.birthDate ?? null,
    city: data.person?.city ?? null,
    position: data.person?.position ?? null,
    dominant_foot: data.person?.dominantFoot ?? null,
    reason: data.person?.reason ?? null,
    photo_path: photoPath,
    season: offer.settings.season,
    category_id: data.categoryId,
    category_name: data.categoryName,
    renewal_member_code: data.memberCode,
    jersey_type: data.jersey?.jerseyType ?? null,
    jersey_size: data.jersey?.jerseySize ?? null,
    jersey_name: data.jersey?.jerseyName ?? null,
    jersey_number: data.jersey?.jerseyNumber ?? null,
    payment_method: data.paymentMethod,
    amount: data.amount,
    service_fee: data.fee,
    total_amount: data.total,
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

  const method = offer.methods.find((item) => item.code === data.paymentMethod);
  return {
    status: "success",
    saved: true,
    paymentPath: fintarMethod(data.paymentMethod) && (await canUsePayment()) ? `/pembayaran/${registrationId}` : null,
    summary: { name: data.fullName, category: data.categoryName, total: data.total, method: method?.label ?? data.paymentMethod, isRenewal: data.isRenewal },
  };
}
