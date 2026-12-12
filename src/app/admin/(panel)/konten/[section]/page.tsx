import { notFound } from "next/navigation";
import { ContentEditor } from "@/components/admin/content/content-editor";
import { AdminPageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { DEFAULT_CONTENT, contentKeys, contentSections, sanitizeContent, type ContentKey } from "@/lib/content/schema";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Edit konten" };

export default async function ContentSectionPage({ params }: PageProps<"/admin/konten/[section]">) {
  const { section } = await params;
  if (!(contentKeys as string[]).includes(section)) notFound();
  const key = section as ContentKey;

  const { supabase } = await requireAdmin();
  // Read straight from the database (no cache), so the admin always sees the latest version
  const { data } = await supabase.from("site_content").select("value").eq("key", key).maybeSingle();
  const stored = data ? sanitizeContent(key, data.value) : null;
  const initial = stored && Object.keys(stored.errors).length === 0 ? stored.value : DEFAULT_CONTENT[key];

  return (
    <>
      <AdminPageHeader title={contentSections[key].title} description={contentSections[key].description} back={{ href: "/admin/konten", label: "Konten situs" }} />
      <ContentEditor sectionKey={key} initial={initial} isCustom={Boolean(data)} />
    </>
  );
}
