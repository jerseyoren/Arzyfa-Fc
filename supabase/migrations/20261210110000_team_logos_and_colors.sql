-- =====================================================================
-- Opponent logos + internal team colors.
-- ADDITIVE ONLY (new columns/table/bucket), so it's safe for the running site.
--
--   match_teams.logo_path   opponent logo (file in the public team-logos bucket)
--   match_teams.color       internal team color, format #RRGGBB
--   team_logos              logo library per team name, reused automatically
--                           the next time the same name is typed
-- =====================================================================

alter table public.match_teams
  add column logo_path text check (logo_path is null or logo_path ~ '^[a-z0-9-]+\.webp$'),
  add column color text check (color is null or color ~ '^#[0-9A-Fa-f]{6}$');

create table public.team_logos (
  -- lowercase name, e.g. "sohib fc"
  name_key text primary key check (name_key = lower(name_key) and char_length(name_key) between 1 and 40),
  name text not null check (char_length(name) between 1 and 40),
  logo_path text not null check (logo_path ~ '^[a-z0-9-]+\.webp$'),
  updated_at timestamptz not null default now()
);
create trigger team_logos_updated_at before update on public.team_logos
  for each row execute function public.set_updated_at();

alter table public.team_logos enable row level security;
create policy "team logos: public read" on public.team_logos
  for select to anon, authenticated using (true);
create policy "team logos: admin manages" on public.team_logos
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
grant select on public.team_logos to anon;
grant select, insert, update, delete on public.team_logos to authenticated;

-- Logo files: public to read, only admins upload. Max 1 MB, images only (no SVG, for safety).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-logos', 'team-logos', true, 1048576, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do nothing;

create policy "team logos files: admin reads" on storage.objects
  for select to authenticated using (bucket_id = 'team-logos' and (select private.is_admin()));
create policy "team logos files: admin uploads" on storage.objects
  for insert to authenticated with check (bucket_id = 'team-logos' and (select private.is_admin()));
create policy "team logos files: admin updates" on storage.objects
  for update to authenticated using (bucket_id = 'team-logos' and (select private.is_admin()));
create policy "team logos files: admin deletes" on storage.objects
  for delete to authenticated using (bucket_id = 'team-logos' and (select private.is_admin()));
