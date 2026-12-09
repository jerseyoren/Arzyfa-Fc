"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/admin";
import { CACHE_TAGS } from "@/lib/data/public";
import { normalizeWhatsApp, positionOptions, footOptions } from "@/lib/registration";
import { createSessionClient } from "@/lib/supabase/server";
import type { AttendanceStatus, MatchStatus, MemberStatus } from "@/types/domain";

export type ActionState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

const text = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
};

/** Refresh public pages that display this data */
function refreshPublic(...tags: Array<keyof typeof CACHE_TAGS>) {
  for (const tag of tags) updateTag(CACHE_TAGS[tag]);
}

/* ------------------------------------------------------------------ */
/* Login                                                               */
/* ------------------------------------------------------------------ */

export async function signIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = text(formData, "email");
  const password = typeof formData.get("password") === "string" ? (formData.get("password") as string) : "";
  if (!email || !password) return { ok: false, message: "Email dan password wajib diisi." };

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { ok: false, message: "Email atau password salah." };

  const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
  const isAdmin = (roles ?? []).some((row) => row.role === "admin" || row.role === "super_admin");
  if (!isAdmin) {
    await supabase.auth.signOut();
    return { ok: false, message: "Akun ini bukan admin. Hubungi Super Admin Arzyfa FC." };
  }

  redirect("/admin");
}

export async function signOut() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect("/admin/masuk");
}

/* ------------------------------------------------------------------ */
/* Registrations                                                       */
/* ------------------------------------------------------------------ */

type AdminClient = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

/**
 * Copy the registration photo (private folder) to the public player-photos folder,
 * then save its new location on the member profile.
 * Returns true if the photo is already public or was copied successfully.
 */
async function publishMemberPhoto(supabase: AdminClient, profileId: string, photoPath: string | null): Promise<boolean> {
  if (!photoPath) return true;
  if (!photoPath.startsWith("pending/")) return true; // already public

  const download = await supabase.storage.from("registration-photos").download(photoPath);
  if (download.error || !download.data) {
    console.error("[admin] photo download failed:", download.error?.message);
    return false;
  }
  const extension = photoPath.split(".").pop() ?? "jpg";
  const publicPath = `${profileId}.${extension}`;
  const contentType = extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg";

  const upload = await supabase.storage.from("player-photos").upload(publicPath, download.data, { contentType, upsert: false });
  // "already exists" is fine: the photo was copied in an earlier attempt
  if (upload.error && !/exists|duplicate/i.test(upload.error.message)) {
    console.error("[admin] photo upload failed:", upload.error.message);
    return false;
  }
  const update = await supabase.from("profiles").update({ photo_path: publicPath }).eq("id", profileId);
  if (update.error) {
    console.error("[admin] photo path update failed:", update.error.message);
    return false;
  }
  return true;
}

export async function approveRegistration(registrationId: string): Promise<ActionState> {
  const { supabase } = await requireAdmin();

  const { data: profile, error } = await supabase.rpc("approve_registration", { p_registration_id: registrationId });
  if (error || !profile) return { ok: false, message: error?.message ?? "Gagal menyetujui pendaftaran." };

  const photoOk = await publishMemberPhoto(supabase, profile.id, profile.photo_path);
  const photoNote = photoOk ? "" : " (foto belum tersalin ke profil publik; simpan ulang data member untuk mencoba lagi)";

  refreshPublic("players", "ranking");
  refresh();
  return { ok: true, message: `Disetujui. Nomor member: ${profile.member_code ?? `#${profile.member_number}`}${photoNote}.` };
}

export async function rejectRegistration(registrationId: string, note: string): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("reject_registration", {
    p_registration_id: registrationId,
    p_note: note.trim() || null,
  });
  if (error) return { ok: false, message: error.message };
  refresh();
  return { ok: true, message: "Pendaftaran ditolak." };
}

/** Delete a registration permanently (e.g. test data or spam), including its photo. */
export async function deleteRegistration(registrationId: string): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const { data: registration } = await supabase
    .from("registrations")
    .select("photo_path, status")
    .eq("id", registrationId)
    .maybeSingle();
  if (!registration) return { ok: false, message: "Pendaftaran tidak ditemukan." };
  if (registration.status === "approved") {
    return { ok: false, message: "Pendaftaran yang sudah disetujui tidak bisa dihapus. Nonaktifkan membernya saja." };
  }
  const { error } = await supabase.from("registrations").delete().eq("id", registrationId);
  if (error) return { ok: false, message: error.message };
  if (registration.photo_path) await supabase.storage.from("registration-photos").remove([registration.photo_path]);
  redirect("/admin/pendaftaran");
}

/* ------------------------------------------------------------------ */
/* Members                                                             */
/* ------------------------------------------------------------------ */

const memberStatuses: MemberStatus[] = ["approved", "active", "inactive"];

export async function updateMember(profileId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const errors: Record<string, string> = {};

  const displayName = text(formData, "displayName");
  const fullName = text(formData, "fullName");
  const whatsapp = normalizeWhatsApp(text(formData, "whatsapp"));
  const birthDate = text(formData, "birthDate");
  const city = text(formData, "city");
  const position = positionOptions.find((option) => option.value === text(formData, "position"))?.value;
  const dominantFoot = footOptions.find((option) => option.value === text(formData, "dominantFoot"))?.value;
  const status = memberStatuses.find((value) => value === text(formData, "status"));
  const isPublic = formData.get("isPublic") === "on";

  if (displayName.length < 2 || displayName.length > 80) errors.displayName = "Nama tampil harus 2–80 karakter.";
  if (fullName.length < 3 || fullName.length > 80) errors.fullName = "Nama lengkap harus 3–80 karakter.";
  if (!whatsapp) errors.whatsapp = "Nomor WhatsApp tidak valid.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) errors.birthDate = "Tanggal lahir tidak valid.";
  if (city.length < 2 || city.length > 60) errors.city = "Kota harus 2–60 karakter.";
  if (!position) errors.position = "Pilih posisi.";
  if (!dominantFoot) errors.dominantFoot = "Pilih kaki dominan.";
  if (!status) errors.status = "Pilih status.";
  if (Object.keys(errors).length > 0) return { ok: false, message: "Periksa lagi isian yang ditandai.", errors };

  const profileUpdate = await supabase
    .from("profiles")
    .update({ display_name: displayName, position, dominant_foot: dominantFoot, status, is_public: isPublic })
    .eq("id", profileId);
  if (profileUpdate.error) return { ok: false, message: profileUpdate.error.message };

  const contactUpdate = await supabase
    .from("member_contacts")
    .update({ full_name: fullName, whatsapp, birth_date: birthDate, city })
    .eq("profile_id", profileId);
  if (contactUpdate.error) return { ok: false, message: contactUpdate.error.message };

  // Self-repair: if the photo isn't in the public folder yet, copy it now
  const { data: current } = await supabase.from("profiles").select("photo_path").eq("id", profileId).maybeSingle();
  const photoOk = await publishMemberPhoto(supabase, profileId, current?.photo_path ?? null);

  refreshPublic("players", "ranking");
  if (!photoOk) {
    refresh();
    return { ok: true, message: "Data member tersimpan, tapi foto belum berhasil disalin ke profil publik." };
  }
  refresh();
  return { ok: true, message: "Data member tersimpan." };
}

/* ------------------------------------------------------------------ */
/* Matches                                                             */
/* ------------------------------------------------------------------ */

const matchStatuses: MatchStatus[] = ["upcoming", "completed", "cancelled"];
const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export async function saveMatch(matchId: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const errors: Record<string, string> = {};

  const opponentName = text(formData, "opponentName");
  const matchDate = text(formData, "matchDate");
  const startTime = text(formData, "startTime");
  const endTime = text(formData, "endTime");
  const venue = text(formData, "venue");
  const matchType = text(formData, "matchType");
  const competition = text(formData, "competition");
  const quotaRaw = text(formData, "playerQuota");
  const notes = text(formData, "notes");
  const status = matchStatuses.find((value) => value === text(formData, "status"));
  const isHome = text(formData, "isHome") !== "away";
  const goalsForRaw = text(formData, "goalsFor");
  const goalsAgainstRaw = text(formData, "goalsAgainst");

  if (opponentName.length < 2 || opponentName.length > 80) errors.opponentName = "Nama lawan harus 2–80 karakter.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(matchDate)) errors.matchDate = "Tanggal wajib diisi.";
  if (startTime && !isTime(startTime)) errors.startTime = "Format jam HH:MM.";
  if (endTime && !isTime(endTime)) errors.endTime = "Format jam HH:MM.";
  if (startTime && endTime && isTime(startTime) && isTime(endTime) && endTime <= startTime) {
    errors.endTime = "Jam selesai harus setelah jam mulai.";
  }
  if (venue.length < 2 || venue.length > 120) errors.venue = "Lokasi harus 2–120 karakter.";
  if (matchType.length < 2 || matchType.length > 40) errors.matchType = "Jenis pertandingan wajib diisi.";
  if (competition.length > 80) errors.competition = "Maksimal 80 karakter.";
  const playerQuota = quotaRaw ? Number(quotaRaw) : null;
  if (playerQuota !== null && (!Number.isInteger(playerQuota) || playerQuota < 1 || playerQuota > 60)) {
    errors.playerQuota = "Kuota 1–60 pemain.";
  }
  if (notes.length > 1000) errors.notes = "Catatan maksimal 1000 karakter.";
  if (!status) errors.status = "Pilih status.";

  let goalsFor: number | null = null;
  let goalsAgainst: number | null = null;
  if (goalsForRaw || goalsAgainstRaw) {
    goalsFor = Number(goalsForRaw);
    goalsAgainst = Number(goalsAgainstRaw);
    if (!Number.isInteger(goalsFor) || goalsFor < 0 || !Number.isInteger(goalsAgainst) || goalsAgainst < 0 || !goalsForRaw || !goalsAgainstRaw) {
      errors.score = "Isi kedua skor dengan angka 0 atau lebih.";
    } else if (status !== "completed") {
      errors.score = "Skor hanya bisa diisi kalau status pertandingan Selesai.";
    }
  }
  if (Object.keys(errors).length > 0) return { ok: false, message: "Periksa lagi isian yang ditandai.", errors };

  const row = {
    opponent_name: opponentName,
    match_date: matchDate,
    start_time: startTime || null,
    end_time: endTime || null,
    venue,
    match_type: matchType,
    competition: competition || null,
    player_quota: playerQuota,
    notes: notes || null,
    status,
    is_home: isHome,
    goals_for: status === "completed" ? goalsFor : null,
    goals_against: status === "completed" ? goalsAgainst : null,
  };

  const result = matchId
    ? await supabase.from("matches").update(row).eq("id", matchId).select("id").single()
    : await supabase.from("matches").insert(row).select("id").single();
  if (result.error) return { ok: false, message: result.error.message };

  refreshPublic("matches", "ranking");
  if (!matchId) redirect(`/admin/pertandingan/${result.data.id}`);
  refresh();
  return { ok: true, message: "Pertandingan tersimpan." };
}

export async function deleteMatch(matchId: string): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("matches").delete().eq("id", matchId);
  if (error) return { ok: false, message: error.message };
  refreshPublic("matches", "ranking");
  redirect("/admin/pertandingan");
}

/* ------------------------------------------------------------------ */
/* Actual attendance (confirmed by an admin)                           */
/* ------------------------------------------------------------------ */

export async function saveAttendance(matchId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireAdmin();

  const toUpsert: Array<{ match_id: string; profile_id: string; status: AttendanceStatus; confirmed_by: string; confirmed_at: string }> = [];
  const toClear: string[] = [];
  const now = new Date().toISOString();

  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("attendance:")) continue;
    const profileId = key.slice("attendance:".length);
    if (value === "present" || value === "absent") {
      toUpsert.push({ match_id: matchId, profile_id: profileId, status: value, confirmed_by: user.id, confirmed_at: now });
    } else {
      toClear.push(profileId);
    }
  }

  if (toUpsert.length > 0) {
    const { error } = await supabase.from("match_attendance").upsert(toUpsert, { onConflict: "match_id,profile_id" });
    if (error) return { ok: false, message: error.message };
  }
  if (toClear.length > 0) {
    const { error } = await supabase.from("match_attendance").delete().eq("match_id", matchId).in("profile_id", toClear);
    if (error) return { ok: false, message: error.message };
  }

  refreshPublic("ranking", "players", "matches");
  refresh();
  const present = toUpsert.filter((row) => row.status === "present").length;
  return { ok: true, message: `Absensi tersimpan: ${present} hadir, ${toUpsert.length - present} tidak hadir.` };
}
