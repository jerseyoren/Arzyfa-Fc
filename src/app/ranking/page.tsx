import type { Metadata } from "next";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Arzyfa Player Ranking" };

export default function RankingPage() {
  return (
    <ComingSoon
      phase="Segera hadir · Fase 2"
      title="Arzyfa Player Ranking"
      description="Ranking pemain paling aktif per tahun, dihitung otomatis dari absensi yang dikonfirmasi admin."
    />
  );
}
