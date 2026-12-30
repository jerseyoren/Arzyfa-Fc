import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-config";

const publicPaths = ["/", "/daftar", "/tentang", "/ranking", "/member", "/turnamen", "/faq", "/kontak", "/syarat-ketentuan", "/kebijakan-refund"];

/** Page list for search engines. The address follows the site's main domain automatically. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  return publicPaths.map((path) => ({ url: new URL(path, base).toString() }));
}
