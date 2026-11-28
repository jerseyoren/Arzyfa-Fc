import type { StaticImageData } from "next/image";
import swanzLogo from "@/assets/partners/swanz-mens-barbershop.png";
import calciLogo from "@/assets/sponsors/calci.png";
import footballDeptLogo from "@/assets/sponsors/football-dept-concept-store.png";
import gameBellLogo from "@/assets/sponsors/game-bell.png";
import kalastoryLogo from "@/assets/sponsors/kalastory.png";
import pocariLogo from "@/assets/sponsors/pocari-sweat.png";
import straightAwayLogo from "@/assets/sponsors/straight-away.png";

/**
 * Official sponsors for the active season, shown in the scrolling strip.
 * To add a sponsor: save the logo (transparent PNG) to src/assets/sponsors/,
 * import it above, and add a row here.
 */
export interface Sponsor {
  name: string;
  logo?: StaticImageData;
  /** Tailwind height class so every logo looks the same visual size */
  logoHeight?: string;
  href?: string;
}

export const sponsorSeason = "2025–2026";

export const sponsors: Sponsor[] = [
  { name: "Football Dept Concept Store", logo: footballDeptLogo, logoHeight: "h-10" },
  { name: "Calci", logo: calciLogo, logoHeight: "h-9" },
  { name: "Game Bell Potography", logo: gameBellLogo, logoHeight: "h-9" },
  { name: "Kalastory", logo: kalastoryLogo, logoHeight: "h-12" },
  { name: "Straight Away", logo: straightAwayLogo, logoHeight: "h-10" },
  { name: "Pocari Sweat", logo: pocariLogo, logoHeight: "h-10" },
  { name: "Swanz Men's Barbershop", logo: swanzLogo, logoHeight: "h-7" },
];

/**
 * Brands that have partnered with Arzyfa FC before.
 * No logo yet = the name shows as text. Add `logo` once the file is ready
 * (transparent PNG in src/assets/sponsors/past/).
 */
export const pastPartners: Sponsor[] = [
  { name: "Scarlett" },
  { name: "Sevspo" },
  { name: "Clear Men" },
  { name: "Aerostreet" },
  { name: "L-Men" },
  { name: "NBS Skincare" },
];
