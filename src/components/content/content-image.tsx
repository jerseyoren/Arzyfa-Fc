import Image, { type ImageProps } from "next/image";
import { resolveImage } from "@/lib/content/static-media";
import type { ImageRef } from "@/lib/content/schema";

/**
 * Image from site content: a bundled photo ("static:…", with a blur placeholder)
 * or a photo uploaded from the dashboard ("media:…").
 */
export function ContentImage({ image, alt, ...props }: Omit<ImageProps, "src" | "alt" | "placeholder"> & { image: ImageRef | null; alt: string }) {
  const src = resolveImage(image, process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!src) return null;
  return <Image src={src} alt={alt} placeholder={typeof src === "string" ? "empty" : "blur"} {...props} />;
}
