import type { StaticImageData } from "next/image";
import arzyfaRajaLogo from "@/assets/partners/arzyfa-raja-indoteknik.png";
import mssLogo from "@/assets/partners/minisoccer-super-league.png";
import swanzLogo from "@/assets/partners/swanz-mens-barbershop.png";
import type { AffiliationsContent, ClubFactsContent } from "@/lib/content/schema";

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
export const affiliates: Array<Organization & { setting: keyof AffiliationsContent }> = [
  { setting: "showArzyfaRaja", name: "PT Arzyfa Raja Indoteknik", role: "Afiliasi", logo: arzyfaRajaLogo, logoHeight: "h-11" },
  { setting: "showSwanz", name: "Swanz Men's Barbershop", role: "Afiliasi", logo: swanzLogo, logoHeight: "h-8" },
];

/** Affiliates the admin chose to show (Konten situs → Afiliasi) */
export const visibleAffiliates = (settings: AffiliationsContent) => affiliates.filter((org) => settings[org.setting]);

/** Club facts without hidden affiliates: names are taken out of the "Afiliasi" row, and an empty row disappears. */
export function visibleClubFacts(facts: ClubFactsContent, settings: AffiliationsContent): ClubFactsContent {
  const hidden = affiliates.filter((org) => !settings[org.setting]).map((org) => org.name.toLowerCase());
  if (hidden.length === 0) return facts;
  return {
    items: facts.items.flatMap((fact) => {
      if (!/afiliasi/i.test(fact.label)) return [fact];
      const names = fact.value.split(",").map((name) => name.trim()).filter((name) => name && !hidden.includes(name.toLowerCase()));
      return names.length > 0 ? [{ ...fact, value: names.join(", ") }] : [];
    }),
  };
}
