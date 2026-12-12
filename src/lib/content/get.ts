import { cacheLife, cacheTag } from "next/cache";
import { createPublicServerClient } from "@/lib/supabase/server";
import { DEFAULT_CONTENT, sanitizeContent, type ContentKey, type SiteContent } from "./schema";

export const CONTENT_CACHE_TAG = "content";

/**
 * Content for one section. No row in the database → default content.
 * Cached; refreshed as soon as an admin saves (updateTag("content")).
 */
export async function getSiteContent<K extends ContentKey>(key: K): Promise<SiteContent[K]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_CACHE_TAG);

  const supabase = createPublicServerClient();
  if (!supabase) return DEFAULT_CONTENT[key];

  const { data, error } = await supabase.from("site_content").select("value").eq("key", key).maybeSingle();
  if (error) console.error(`[content:${key}]`, error.message);
  if (!data) return DEFAULT_CONTENT[key];

  // Always checked again; a bad value never breaks the page
  const { value, errors } = sanitizeContent(key, data.value);
  return Object.keys(errors).length > 0 ? DEFAULT_CONTENT[key] : value;
}
