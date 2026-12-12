-- =====================================================================
-- Website content editable from the admin dashboard.
-- ADDITIVE ONLY (new table + new bucket).
--
--   site_content   one row per section (hero, club_intro, club_facts, sponsors,
--                  past_partners, gallery, join). The value is JSON.
--                  If there's no row, the site uses the default content from the code.
--   site-media     public folder for photos/logos uploaded from the dashboard
-- =====================================================================

create table public.site_content (
  key text primary key check (key in ('hero', 'club_intro', 'club_facts', 'sponsors', 'past_partners', 'gallery', 'join')),
  value jsonb not null check (jsonb_typeof(value) = 'object'),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
create trigger site_content_updated_at before update on public.site_content
  for each row execute function public.set_updated_at();

alter table public.site_content enable row level security;
create policy "site content: public read" on public.site_content
  for select to anon, authenticated using (true);
create policy "site content: admin manages" on public.site_content
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
grant select on public.site_content to anon;
grant select, insert, update, delete on public.site_content to authenticated;

-- Photos & logos for the site. Public to read, only admins upload. Max 3 MB, images only (no SVG).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 3145728, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do nothing;

create policy "site media: admin reads" on storage.objects
  for select to authenticated using (bucket_id = 'site-media' and (select private.is_admin()));
create policy "site media: admin uploads" on storage.objects
  for insert to authenticated with check (bucket_id = 'site-media' and (select private.is_admin()));
create policy "site media: admin updates" on storage.objects
  for update to authenticated using (bucket_id = 'site-media' and (select private.is_admin()));
create policy "site media: admin deletes" on storage.objects
  for delete to authenticated using (bucket_id = 'site-media' and (select private.is_admin()));
