"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/admin";
import { CACHE_TAGS } from "@/lib/data/public";
import sharp from "sharp";
import { defaultTeamColor, formatOrder, gameStages, matchFormats } from "@/lib/match-format";
import { detectImageType, normalizeWhatsApp, positionOptions, footOptions } from "@/lib/registration";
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

  const format = formatOrder.find((value) => value === text(formData, "format"));
  const info = format ? matchFormats[format] : null;
  const teamCount = Number(text(formData, "teamCount"));
  const matchDate = text(formData, "matchDate");
  const startTime = text(formData, "startTime");
  const endTime = text(formData, "endTime");
  const venue = text(formData, "venue");
  const competition = text(formData, "competition");
  const quotaRaw = text(formData, "playerQuota");
  const notes = text(formData, "notes");
  const status = matchStatuses.find((value) => value === text(formData, "status"));

  if (!format || !info) return { ok: false, message: "Pilih format pertandingan." };
  if (!Number.isInteger(teamCount) || teamCount < info.minTeams || teamCount > info.maxTeams) {
    return { ok: false, message: `Format ${info.label} butuh ${info.minTeams === info.maxTeams ? info.minTeams : `${info.minTeams}–${info.maxTeams}`} tim.` };
  }

  // ---- Teams ----
  const names = Array.from({ length: teamCount }, (_, index) => text(formData, `team:${index}`).replace(/\s+/g, " "));
  if (!info.internal) names[0] = "Arzyfa FC";
  names.forEach((name, index) => {
    if (name.length < 1 || name.length > 40) errors[`team:${index}`] = "Nama tim 1–40 karakter.";
    else if (!info.internal && index > 0 && name.toLowerCase() === "arzyfa fc") errors[`team:${index}`] = "Isi nama tim lawan.";
  });
  if (new Set(names.map((name) => name.toLowerCase())).size !== names.length) errors.teams = "Nama tim tidak boleh sama.";

  const arzyfaPosition = !info.internal && teamCount === 2 && text(formData, "arzyfaPosition") === "2" ? 2 : 1;
  // Logo (opponents) and color (internal teams) per team, checked before anything is saved
  const desiredTeams: Array<{ name: string; is_arzyfa: boolean; color: string | null; logoFile: File | null; removeLogo: boolean }> = [];
  for (const [index, name] of names.entries()) {
    const isArzyfa = !info.internal && index === 0;
    let color: string | null = null;
    let logoFile: File | null = null;
    let removeLogo = false;
    if (info.internal) {
      const chosen = text(formData, `teamColor:${index}`);
      color = /^#[0-9A-Fa-f]{6}$/.test(chosen) ? chosen.toUpperCase() : defaultTeamColor(name);
    } else if (!isArzyfa) {
      const entry = formData.get(`teamLogo:${index}`);
      if (entry instanceof File && entry.size > 0) {
        if (entry.size > LOGO_MAX_BYTES) errors[`team:${index}`] = "Logo maksimal 1,5 MB.";
        else if (!detectImageType(new Uint8Array(await entry.slice(0, 12).arrayBuffer()))) errors[`team:${index}`] = "Logo harus gambar JPG, PNG, atau WEBP.";
        else logoFile = entry;
      }
      removeLogo = text(formData, `teamLogoRemove:${index}`) === "1";
    }
    desiredTeams.push({ name, is_arzyfa: isArzyfa, color, logoFile, removeLogo });
  }
  if (arzyfaPosition === 2) desiredTeams.reverse();

  // ---- Other fields ----
  if (!/^\d{4}-\d{2}-\d{2}$/.test(matchDate)) errors.matchDate = "Tanggal wajib diisi.";
  if (startTime && !isTime(startTime)) errors.startTime = "Format jam HH:MM.";
  if (endTime && !isTime(endTime)) errors.endTime = "Format jam HH:MM.";
  if (startTime && endTime && isTime(startTime) && isTime(endTime) && endTime <= startTime) {
    errors.endTime = "Jam selesai harus setelah jam mulai.";
  }
  if (venue.length < 2 || venue.length > 120) errors.venue = "Lokasi harus 2–120 karakter.";
  if (competition.length > 80) errors.competition = "Maksimal 80 karakter.";
  const playerQuota = quotaRaw ? Number(quotaRaw) : null;
  if (playerQuota !== null && (!Number.isInteger(playerQuota) || playerQuota < 1 || playerQuota > 60)) {
    errors.playerQuota = "Kuota 1–60 pemain.";
  }
  if (notes.length > 1000) errors.notes = "Catatan maksimal 1000 karakter.";
  if (!status) errors.status = "Pilih status.";

  // ---- Score (2-team formats only, in display order) ----
  let scores: [number, number] | null = null;
  if (teamCount === 2 && status === "completed") {
    const raw = [text(formData, "score:0"), text(formData, "score:1")];
    if (raw[0] || raw[1]) {
      const parsed = raw.map(Number);
      if (!raw[0] || !raw[1] || parsed.some((value) => !Number.isInteger(value) || value < 0 || value > 99)) {
        errors.score = "Isi kedua skor dengan angka 0–99.";
      } else {
        scores = [parsed[0]!, parsed[1]!];
      }
    }
  }
  if (Object.keys(errors).length > 0) return { ok: false, message: "Periksa lagi isian yang ditandai.", errors };

  const row = {
    format,
    match_date: matchDate,
    start_time: startTime || null,
    end_time: endTime || null,
    venue,
    competition: competition || null,
    player_quota: playerQuota,
    notes: notes || null,
    status,
  };

  const saved = matchId
    ? await supabase.from("matches").update(row).eq("id", matchId).select("id").single()
    : await supabase.from("matches").insert(row).select("id").single();
  if (saved.error) return { ok: false, message: saved.error.message };
  const id = saved.data.id as string;

  // ---- Opponent logos: new upload → library; otherwise reuse the library logo for that name ----
  const logoPaths: Array<string | null> = [];
  const opponentKeys = desiredTeams.filter((team) => !team.is_arzyfa && !info.internal).map((team) => team.name.toLowerCase());
  const { data: library } = opponentKeys.length
    ? await supabase.from("team_logos").select("name_key, logo_path").in("name_key", opponentKeys)
    : { data: [] as Array<{ name_key: string; logo_path: string }> };
  const libraryPaths = new Map((library ?? []).map((row) => [row.name_key, row.logo_path]));

  for (const team of desiredTeams) {
    if (team.is_arzyfa || info.internal) {
      logoPaths.push(null);
      continue;
    }
    const key = team.name.toLowerCase();
    if (team.logoFile) {
      const uploaded = await uploadTeamLogo(supabase, team.name, team.logoFile);
      if (!uploaded.ok) return { ok: false, message: uploaded.message };
      logoPaths.push(uploaded.path);
    } else if (team.removeLogo) {
      await supabase.from("team_logos").delete().eq("name_key", key);
      logoPaths.push(null);
    } else {
      logoPaths.push(libraryPaths.get(key) ?? null);
    }
  }

  // ---- Sync teams ----
  const { data: existing } = await supabase.from("match_teams").select("id, position").eq("match_id", id).order("position");
  const existingTeams = existing ?? [];
  const sameShape = matchId !== null && existingTeams.length === desiredTeams.length;

  if (sameShape) {
    // Same number of teams: update names in place (scores are kept).
    // Temporary names first, so swapping names doesn't hit the "names must be unique" rule.
    for (const team of existingTeams) {
      const tmp = await supabase.from("match_teams").update({ name: `__${team.position}__` }).eq("id", team.id);
      if (tmp.error) return { ok: false, message: tmp.error.message };
    }
    for (const team of existingTeams) {
      const desired = desiredTeams[team.position - 1]!;
      const update = await supabase
        .from("match_teams")
        .update({ name: desired.name, is_arzyfa: desired.is_arzyfa, color: desired.color, logo_path: logoPaths[team.position - 1] })
        .eq("id", team.id);
      if (update.error) return { ok: false, message: update.error.message };
    }
  } else {
    // Different team count/format: rebuild the team list (old scores are deleted with it)
    if (existingTeams.length > 0) {
      const removal = await supabase.from("match_teams").delete().eq("match_id", id);
      if (removal.error) return { ok: false, message: removal.error.message };
    }
    const insert = await supabase
      .from("match_teams")
      .insert(
        desiredTeams.map((team, index) => ({
          match_id: id,
          name: team.name,
          is_arzyfa: team.is_arzyfa,
          position: index + 1,
          color: team.color,
          logo_path: logoPaths[index],
        })),
      );
    if (insert.error) return { ok: false, message: insert.error.message };
  }

  // ---- Score for 2-team formats: one game, first team as home ----
  if (teamCount === 2 && status === "completed") {
    const clear = await supabase.from("match_games").delete().eq("match_id", id);
    if (clear.error) return { ok: false, message: clear.error.message };
    if (scores) {
      const { data: teamRows } = await supabase.from("match_teams").select("id, position").eq("match_id", id).order("position");
      const [home, away] = teamRows ?? [];
      if (home && away) {
        const game = await supabase.from("match_games").insert({
          match_id: id,
          home_team_id: home.id,
          away_team_id: away.id,
          home_score: scores[0],
          away_score: scores[1],
          game_order: 1,
        });
        if (game.error) return { ok: false, message: game.error.message };
      }
    }
  }

  refreshPublic("matches", "ranking");
  if (!matchId) redirect(teamCount > 2 ? `/admin/pertandingan/${id}/skor` : `/admin/pertandingan/${id}`);
  refresh();
  return { ok: true, message: "Pertandingan tersimpan." };
}

const LOGO_MAX_BYTES = 1.5 * 1024 * 1024;

/**
 * Opponent logo: resized to max 256x256 (aspect ratio kept, transparency kept),
 * converted to WEBP, uploaded to the team-logos folder, and saved to the logo library
 * so the same team name gets it automatically next time.
 */
async function uploadTeamLogo(supabase: AdminClient, teamName: string, file: File): Promise<{ ok: true; path: string } | { ok: false; message: string }> {
  let webp: Buffer;
  try {
    webp = await sharp(Buffer.from(await file.arrayBuffer()))
      .rotate()
      .resize(256, 256, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 88 })
      .toBuffer();
  } catch {
    return { ok: false, message: `Logo ${teamName} tidak bisa dibaca. Coba file lain.` };
  }

  const slug = teamName.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "tim";
  const path = `${slug}-${Date.now().toString(36)}.webp`;
  const upload = await supabase.storage.from("team-logos").upload(path, webp, { contentType: "image/webp", upsert: false });
  if (upload.error) {
    console.error("[admin] team logo upload failed:", upload.error.message);
    return { ok: false, message: `Logo ${teamName} gagal diunggah.` };
  }

  const saved = await supabase
    .from("team_logos")
    .upsert({ name_key: teamName.toLowerCase(), name: teamName, logo_path: path }, { onConflict: "name_key" });
  if (saved.error) console.error("[admin] logo library save failed:", saved.error.message);
  return { ok: true, path };
}

export interface GameInput {
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  stage: string | null;
}

/** Save ALL game scores for one event (replaces the old list). Standings are computed on display. */
export async function saveGames(matchId: string, games: GameInput[]): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  if (!Array.isArray(games) || games.length > 60) return { ok: false, message: "Maksimal 60 laga per pertandingan." };

  const { data: teamRows } = await supabase.from("match_teams").select("id").eq("match_id", matchId);
  const teamIds = new Set((teamRows ?? []).map((team) => team.id as string));

  for (const [index, game] of games.entries()) {
    const number = index + 1;
    if (!teamIds.has(game.homeTeamId) || !teamIds.has(game.awayTeamId)) return { ok: false, message: `Laga ${number}: pilih kedua tim.` };
    if (game.homeTeamId === game.awayTeamId) return { ok: false, message: `Laga ${number}: tim tidak boleh melawan dirinya sendiri.` };
    for (const score of [game.homeScore, game.awayScore]) {
      if (!Number.isInteger(score) || score < 0 || score > 99) return { ok: false, message: `Laga ${number}: skor harus angka 0–99.` };
    }
    if (game.stage !== null && !(gameStages as readonly string[]).includes(game.stage)) return { ok: false, message: `Laga ${number}: babak tidak valid.` };
  }

  const clear = await supabase.from("match_games").delete().eq("match_id", matchId);
  if (clear.error) return { ok: false, message: clear.error.message };
  if (games.length > 0) {
    const insert = await supabase.from("match_games").insert(
      games.map((game, index) => ({
        match_id: matchId,
        home_team_id: game.homeTeamId,
        away_team_id: game.awayTeamId,
        home_score: game.homeScore,
        away_score: game.awayScore,
        stage: game.stage,
        game_order: index + 1,
      })),
    );
    if (insert.error) return { ok: false, message: insert.error.message };
  }

  refreshPublic("matches");
  refresh();
  return { ok: true, message: `Skor tersimpan: ${games.length} laga.` };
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
