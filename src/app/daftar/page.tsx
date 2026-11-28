import type { Metadata } from "next";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "Daftar Member" };

export default function RegisterPage() {
  return (
    <ComingSoon
      phase="Segera hadir · Fase 2"
      title="Daftar Member"
      description="Formulir pendaftaran member Arzyfa FC sedang disiapkan."
    />
  );
}
