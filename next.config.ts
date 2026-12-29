import type { NextConfig } from "next";

// Allow next/image to optimize photos uploaded from the dashboard (public site-media bucket)
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : null;

/**
 * The site's main address, filled in by the host during the build and switched to the custom
 * domain once one is connected. Stored at build time because Netlify does not set the NETLIFY
 * marker while the site is running.
 */
function hostAddress(): string {
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.NETLIFY && process.env.URL) return process.env.URL;
  return "http://localhost:3000";
}

const nextConfig: NextConfig = {
  env: { SITE_ADDRESS: hostAddress() },
  cacheComponents: true,
  images: {
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/site-media/**" }]
      : [],
  },
  experimental: {
    serverActions: {
      // Profile photo (max 2 MB) or up to 3 opponent logos (max 1.5 MB each), plus the other form fields
      bodySizeLimit: "6mb",
    },
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
