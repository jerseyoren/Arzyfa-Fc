import type { FootballPosition, MatchStatus, MemberStatus, RegistrationStatus, DominantFoot } from "@/types/domain";

export const positionLabels: Record<FootballPosition, string> = {
  GK: "Kiper",
  DEF: "Bek",
  MID: "Gelandang",
  FWD: "Penyerang",
};

export const footLabels: Record<DominantFoot, string> = {
  kanan: "Kanan",
  kiri: "Kiri",
  "dua-duanya": "Dua-duanya",
};

export const matchStatusLabels: Record<MatchStatus, string> = {
  upcoming: "Akan datang",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export const registrationStatusLabels: Record<RegistrationStatus, string> = {
  pending: "Menunggu",
  approved: "Disetujui",
  rejected: "Ditolak",
};

export const memberStatusLabels: Record<MemberStatus, string> = {
  approved: "Disetujui",
  active: "Aktif",
  inactive: "Tidak aktif",
};
