import type { StaticImageData } from "next/image";
import arzyfaRajaLogo from "@/assets/partners/arzyfa-raja-indoteknik.png";
import mssLogo from "@/assets/partners/minisoccer-super-league.png";
import swanzLogo from "@/assets/partners/swanz-mens-barbershop.png";

export interface Organization {
  name: string;
  role: string;
  logo?: StaticImageData;
  /** Tailwind height class so logos look the same visual size */
  logoHeight?: string;
}

/** Competitions Arzyfa FC takes part in. */
export const ecosystem: Organization[] = [
  { name: "Mini Soccer Super League", role: "Kompetisi", logo: mssLogo, logoHeight: "h-12" },
];

/** Companies Arzyfa FC is affiliated with. */
export const affiliates: Organization[] = [
  { name: "PT Arzyfa Raja Indoteknik", role: "Afiliasi", logo: arzyfaRajaLogo, logoHeight: "h-11" },
  { name: "Swanz Men's Barbershop", role: "Afiliasi", logo: swanzLogo, logoHeight: "h-8" },
];
