import type { FootballPosition, MatchStatus, RegistrationStatus } from "@/types/domain";

export const positionLabels: Record<FootballPosition, string> = {
  GK: "Kiper",
  DEF: "Bek",
  MID: "Gelandang",
  FWD: "Penyerang",
};

export const matchStatusLabels: Record<MatchStatus, string> = {
  upcoming: "Akan datang",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export const registrationStatusLabels: Record<RegistrationStatus, string> = {
  pending: "Menunggu",
  approved: "Disetujui",
  active: "Aktif",
  rejected: "Ditolak",
  inactive: "Tidak aktif",
};
