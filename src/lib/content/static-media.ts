import type { StaticImageData } from "next/image";
import arzyfaRajaLogo from "@/assets/partners/arzyfa-raja-indoteknik.png";
import mssLogo from "@/assets/partners/minisoccer-super-league.png";
import swanzLogo from "@/assets/partners/swanz-mens-barbershop.png";
import homeJersey from "@/assets/photos/home-jersey.webp";
import lineupSuperLeague from "@/assets/photos/lineup-super-league.webp";
import playersAllKits from "@/assets/photos/players-all-kits.webp";
import playersHomeKit from "@/assets/photos/players-home-kit.webp";
import playersStudio from "@/assets/photos/players-studio.webp";
import squadJackets from "@/assets/photos/squad-jackets.webp";
import squadStudio from "@/assets/photos/squad-studio.webp";
import squadThirdKit from "@/assets/photos/squad-third-kit.webp";
import teamHuddle from "@/assets/photos/team-huddle.webp";
import calciLogo from "@/assets/sponsors/calci.png";
import footballDeptLogo from "@/assets/sponsors/football-dept-concept-store.png";
import gameBellLogo from "@/assets/sponsors/game-bell.png";
import kalastoryLogo from "@/assets/sponsors/kalastory.png";
import pocariLogo from "@/assets/sponsors/pocari-sweat.png";
import straightAwayLogo from "@/assets/sponsors/straight-away.png";
import type { StaticMediaKey } from "./schema";

/** Photos & logos bundled with the site (used as defaults until the admin replaces them). */
export const staticMedia: Record<StaticMediaKey, StaticImageData> = {
  "photo-lineup-super-league": lineupSuperLeague,
  "photo-team-huddle": teamHuddle,
  "photo-squad-jackets": squadJackets,
  "photo-squad-third-kit": squadThirdKit,
  "photo-players-home-kit": playersHomeKit,
  "photo-home-jersey": homeJersey,
  "photo-players-studio": playersStudio,
  "photo-squad-studio": squadStudio,
  "photo-players-all-kits": playersAllKits,
  "logo-football-dept": footballDeptLogo,
  "logo-calci": calciLogo,
  "logo-game-bell": gameBellLogo,
  "logo-kalastory": kalastoryLogo,
  "logo-straight-away": straightAwayLogo,
  "logo-pocari-sweat": pocariLogo,
  "logo-swanz": swanzLogo,
  "logo-arzyfa-raja": arzyfaRajaLogo,
  "logo-mssl": mssLogo,
};

/** "static:key" → bundled image, "media:file.webp" → URL in the site-media bucket. */
export function resolveImage(ref: string | null | undefined, supabaseUrl: string | undefined): StaticImageData | string | null {
  if (!ref) return null;
  if (ref.startsWith("static:")) return staticMedia[ref.slice(7) as StaticMediaKey] ?? null;
  if (ref.startsWith("media:") && supabaseUrl) return `${supabaseUrl}/storage/v1/object/public/site-media/${ref.slice(6)}`;
  return null;
}
