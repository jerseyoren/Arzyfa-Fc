import type { Metadata } from "next";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Tentang" };

export default function AboutPage() {
  return (
    <ComingSoon
      phase="Segera hadir · Fase 2"
      title="Tentang Arzyfa FC"
      description="Halaman profil komunitas sedang disiapkan."
    />
  );
}
