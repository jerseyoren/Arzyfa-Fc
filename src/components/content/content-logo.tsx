import Image from "next/image";
import { resolveImage } from "@/lib/content/static-media";
import type { ImageRef, LogoSize } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

export const logoHeightClass: Record<LogoSize, string> = { sm: "h-7", md: "h-9", lg: "h-10", xl: "h-12" };

/**
 * Sponsor/partner logo at a fixed height (width follows the logo).
 * Bundled logos use next/image; uploaded logos are already resized WEBP files.
 */
export function ContentLogo({ logo, alt, size = "md", className, eager = false }: { logo: ImageRef | null; alt: string; size?: LogoSize; className?: string; eager?: boolean }) {
  const src = resolveImage(logo, process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!src) return null;
  const classes = cn("w-auto max-w-full object-contain", logoHeightClass[size], className);
  if (typeof src !== "string") {
    return <Image src={src} alt={alt} sizes="200px" loading={eager ? "eager" : undefined} className={classes} />;
  }
  // eslint-disable-next-line @next/next/no-img-element -- uploaded logo, already resized on upload; size unknown in advance
  return <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} className={classes} />;
}
