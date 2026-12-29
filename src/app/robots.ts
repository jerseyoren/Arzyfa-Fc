import type { MetadataRoute } from "next";
import { getSiteUrl, isSitePublic } from "@/lib/site-config";

/** robots.txt: block all search engines while the site is still a preview. */
export default function robots(): MetadataRoute.Robots {
  if (!isSitePublic()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/daftar/berhasil", "/admin"] },
    sitemap: new URL("/sitemap.xml", getSiteUrl()).toString(),
  };
}
