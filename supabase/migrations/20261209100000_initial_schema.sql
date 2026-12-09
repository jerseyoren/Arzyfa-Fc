-- =====================================================================
-- ARZYFA FC: initial database schema
--
-- Tables:
--   registrations     sign-up form submissions (status pending → approved/rejected)
--   profiles          club members: PUBLIC data only (name, position, photo, member number)
--   member_contacts   members' PRIVATE data (WhatsApp, date of birth, city), 1:1 with profiles
--   matches           matches (upcoming / completed / cancelled) + results
--   match_rsvps       members' attendance plans (going / not going / waiting list)
--   match_attendance  ACTUAL attendance confirmed by an admin (present / absent)
--   user_roles        login account roles (super_admin / admin / member)
--
-- Main security rules (Row Level Security):
--   - public visitors may only SUBMIT registrations, never read them
--   - private data (WhatsApp, date of birth) is readable only by the member themselves and admins
--   - only admins approve registrations, manage matches, and confirm attendance
--   - the ranking is ALWAYS computed from match_attendance (never stored as a total)
-- =====================================================================

-- ---------- Types ----------
create type public.registration_status as enum ('pending', 'approved', 'rejected');
create type public.member_status as enum ('approved', 'active', 'inactive');
create type public.match_status as enum ('upcoming', 'completed', 'cancelled');
create type public.rsvp_status as enum ('going', 'not_going', 'waiting_list');
create type public.attendance_status as enum ('present', 'absent');
create type public.football_position as enum ('GK', 'DEF', 'MID', 'FWD');
create type public.dominant_foot as enum ('kanan', 'kiri', 'dua-duanya');
create type public.app_role as enum ('super_admin', 'admin', 'member');

-- ---------- Helper: updated_at is filled in automatically ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- Roles ----------
create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- Is the logged-in user an admin? (security definer: may read user_roles without being blocked by RLS)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role in ('admin', 'super_admin')
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'super_admin'
  );
$$;

-- ---------- Members ----------
-- Member numbers come from a sequence: never duplicated and never reused,
-- even if a member is deleted. (A number can be skipped if a transaction fails; that's normal.)
create sequence public.member_number_seq as integer start with 1 minvalue 1;

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  member_number integer not null unique,
  member_code text generated always as ('ARZYFA-' || lpad(member_number::text, 5, '0')) stored,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_name text not null check (char_length(display_name) between 2 and 80),
  position public.football_position not null,
  dominant_foot public.dominant_foot not null,
  photo_path text,
  status public.member_status not null default 'approved',
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create index profiles_status_idx on public.profiles (status);

create table public.member_contacts (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 3 and 80),
  whatsapp text not null check (whatsapp ~ '^628[0-9]{8,11}$'),
  birth_date date not null check (birth_date > date '1900-01-01'),
  city text not null check (char_length(city) between 2 and 60),
  updated_at timestamptz not null default now()
);
create trigger member_contacts_updated_at before update on public.member_contacts
  for each row execute function public.set_updated_at();

-- ---------- Registrations ----------
create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 3 and 80),
  whatsapp text not null check (whatsapp ~ '^628[0-9]{8,11}$'),
  birth_date date not null check (birth_date > date '1900-01-01'),
  city text not null check (char_length(city) between 2 and 60),
  position public.football_position not null,
  dominant_foot public.dominant_foot not null,
  reason text check (reason is null or char_length(reason) <= 500),
  photo_path text not null check (photo_path ~ '^pending/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  status public.registration_status not null default 'pending',
  profile_id uuid references public.profiles (id) on delete set null,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Approved = must be linked to a profile; pending = never reviewed yet
  constraint registrations_approved_has_profile check (status <> 'approved' or profile_id is not null),
  constraint registrations_pending_unreviewed check (status <> 'pending' or (reviewed_at is null and profile_id is null))
);
create trigger registrations_updated_at before update on public.registrations
  for each row execute function public.set_updated_at();
create index registrations_status_created_idx on public.registrations (status, created_at desc);
-- A single WhatsApp number can only have ONE registration waiting to be processed (prevents double submissions)
create unique index registrations_one_pending_per_whatsapp on public.registrations (whatsapp) where status = 'pending';

-- ---------- Matches ----------
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  opponent_name text not null check (char_length(opponent_name) between 2 and 80),
  match_date date not null,
  start_time time,
  end_time time,
  venue text not null check (char_length(venue) between 2 and 120),
  match_type text not null default 'Sparring' check (char_length(match_type) between 2 and 40),
  competition text check (competition is null or char_length(competition) <= 80),
  player_quota integer check (player_quota is null or player_quota between 1 and 60),
  notes text check (notes is null or char_length(notes) <= 1000),
  status public.match_status not null default 'upcoming',
  is_home boolean not null default true,
  goals_for integer check (goals_for is null or goals_for >= 0),
  goals_against integer check (goals_against is null or goals_against >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint matches_time_order check (start_time is null or end_time is null or end_time > start_time),
  constraint matches_score_pair check ((goals_for is null) = (goals_against is null)),
  constraint matches_score_only_when_completed check (status = 'completed' or goals_for is null)
);
create trigger matches_updated_at before update on public.matches
  for each row execute function public.set_updated_at();
create index matches_date_idx on public.matches (match_date desc);
create index matches_status_date_idx on public.matches (status, match_date);

-- ---------- RSVP (attendance plans; NEVER counted toward the ranking) ----------
create table public.match_rsvps (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  status public.rsvp_status not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (match_id, profile_id)
);
create trigger match_rsvps_updated_at before update on public.match_rsvps
  for each row execute function public.set_updated_at();
create index match_rsvps_profile_idx on public.match_rsvps (profile_id);

-- ---------- ACTUAL attendance (confirmed by an admin; this is the ranking's source) ----------
create table public.match_attendance (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  status public.attendance_status not null,
  confirmed_by uuid references auth.users (id) on delete set null,
  confirmed_at timestamptz not null default now(),
  -- One member, one record per match: no duplicates
  unique (match_id, profile_id)
);
create index match_attendance_profile_idx on public.match_attendance (profile_id);

-- =====================================================================
-- Admin actions (run as a single transaction, permission-checked inside)
-- =====================================================================

create or replace function public.slugify(value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(both '-' from regexp_replace(lower(value), '[^a-z0-9]+', '-', 'g'));
$$;

-- Approve a registration: create the member profile + its private data + a new member number.
create or replace function public.approve_registration(p_registration_id uuid)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  reg public.registrations;
  new_profile public.profiles;
  new_number integer;
  base_slug text;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang boleh menyetujui pendaftaran' using errcode = '42501';
  end if;

  -- Lock the row so two admins can't approve at the same moment
  select * into reg from public.registrations where id = p_registration_id for update;
  if not found then
    raise exception 'Pendaftaran tidak ditemukan';
  end if;
  if reg.status <> 'pending' then
    raise exception 'Pendaftaran ini sudah diproses (status: %)', reg.status;
  end if;

  new_number := nextval('public.member_number_seq');
  base_slug := coalesce(nullif(public.slugify(reg.full_name), ''), 'pemain');
  if exists (select 1 from public.profiles where slug = base_slug) then
    base_slug := base_slug || '-' || new_number;
  end if;

  insert into public.profiles (member_number, slug, display_name, position, dominant_foot, photo_path, status)
  values (new_number, base_slug, reg.full_name, reg.position, reg.dominant_foot, reg.photo_path, 'approved')
  returning * into new_profile;

  insert into public.member_contacts (profile_id, full_name, whatsapp, birth_date, city)
  values (new_profile.id, reg.full_name, reg.whatsapp, reg.birth_date, reg.city);

  update public.registrations
  set status = 'approved', profile_id = new_profile.id, reviewed_by = auth.uid(), reviewed_at = now()
  where id = reg.id;

  return new_profile;
end;
$$;

create or replace function public.reject_registration(p_registration_id uuid, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang boleh menolak pendaftaran' using errcode = '42501';
  end if;
  update public.registrations
  set status = 'rejected', review_note = p_note, reviewed_by = auth.uid(), reviewed_at = now()
  where id = p_registration_id and status = 'pending';
  if not found then
    raise exception 'Pendaftaran tidak ditemukan atau sudah diproses';
  end if;
end;
$$;

-- =====================================================================
-- Public ranking: computed directly from match_attendance
--   only completed matches, only "present", only that calendar year,
--   equal totals share a rank (rank(): 1-2-2-4)
-- =====================================================================
create or replace function public.annual_leaderboard(p_year integer)
returns table (
  rank bigint,
  profile_id uuid,
  slug text,
  display_name text,
  "position" public.football_position,
  photo_path text,
  total bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with totals as (
    select a.profile_id, count(*) as total
    from public.match_attendance a
    join public.matches m on m.id = a.match_id
    where a.status = 'present'
      and m.status = 'completed'
      and m.match_date >= make_date(p_year, 1, 1)
      and m.match_date < make_date(p_year + 1, 1, 1)
    group by a.profile_id
  )
  select rank() over (order by t.total desc) as rank,
         p.id, p.slug, p.display_name, p.position, p.photo_path, t.total
  from totals t
  join public.profiles p on p.id = t.profile_id
  where p.is_public and p.status in ('approved', 'active')
  order by t.total desc, p.display_name;
$$;

create or replace function public.ranking_years()
returns setof integer
language sql
stable
security definer
set search_path = ''
as $$
  select distinct extract(year from m.match_date)::integer as year
  from public.matches m
  where m.status = 'completed'
    and exists (select 1 from public.match_attendance a where a.match_id = m.id and a.status = 'present')
  order by year desc;
$$;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.user_roles enable row level security;
alter table public.profiles enable row level security;
alter table public.member_contacts enable row level security;
alter table public.registrations enable row level security;
alter table public.matches enable row level security;
alter table public.match_rsvps enable row level security;
alter table public.match_attendance enable row level security;

-- user_roles: see your own roles; only super_admin can manage roles
create policy "roles: read own" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "roles: super admin manages" on public.user_roles
  for all to authenticated using ((select public.is_super_admin())) with check ((select public.is_super_admin()));

-- profiles: public may read ACTIVE & public members; members read their own; admins all
create policy "profiles: public read" on public.profiles
  for select to anon, authenticated using (is_public and status in ('approved', 'active'));
create policy "profiles: read own" on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy "profiles: admin manages" on public.profiles
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- member_contacts (PRIVATE): only the member themselves and admins
create policy "contacts: read own" on public.member_contacts
  for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = (select auth.uid())));
create policy "contacts: admin manages" on public.member_contacts
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- registrations: anyone may SUBMIT (pending status only), only admins may read/change
create policy "registrations: anyone can submit" on public.registrations
  for insert to anon, authenticated
  with check (status = 'pending' and profile_id is null and reviewed_by is null and reviewed_at is null and review_note is null);
create policy "registrations: admin reads" on public.registrations
  for select to authenticated using ((select public.is_admin()));
create policy "registrations: admin updates" on public.registrations
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "registrations: admin deletes" on public.registrations
  for delete to authenticated using ((select public.is_admin()));

-- matches: schedule & results are public; only admins manage
create policy "matches: public read" on public.matches
  for select to anon, authenticated using (true);
create policy "matches: admin manages" on public.matches
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- match_rsvps: members manage their own RSVP for UPCOMING matches; admins all
create policy "rsvps: read own" on public.match_rsvps
  for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = (select auth.uid())) or (select public.is_admin()));
create policy "rsvps: member writes own" on public.match_rsvps
  for insert to authenticated
  with check (
    exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = (select auth.uid()) and p.status = 'active')
    and exists (select 1 from public.matches m where m.id = match_id and m.status = 'upcoming')
  );
create policy "rsvps: member updates own" on public.match_rsvps
  for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.matches m where m.id = match_id and m.status = 'upcoming'));
create policy "rsvps: admin manages" on public.match_rsvps
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- match_attendance: ONLY admins write; members see their own; the public sees totals via annual_leaderboard()
create policy "attendance: read own" on public.match_attendance
  for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = (select auth.uid())));
create policy "attendance: admin manages" on public.match_attendance
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- =====================================================================
-- Table access for the API (explicit, as narrow as needed).
-- This project does NOT auto-grant access to new tables, so it's given here.
-- Row Level Security above still limits WHICH ROWS may be touched.
-- =====================================================================
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- Public visitors (not logged in)
grant insert on public.registrations to anon;
grant select on public.profiles to anon;
grant select on public.matches to anon;

-- Logged-in users (RLS decides: own data, or everything for admins)
grant select, insert, update, delete on
  public.user_roles,
  public.profiles,
  public.member_contacts,
  public.registrations,
  public.matches,
  public.match_rsvps,
  public.match_attendance
to authenticated;

-- Functions: approve/reject only for logged-in users (permission checked again inside)
revoke execute on function public.approve_registration(uuid) from public, anon;
revoke execute on function public.reject_registration(uuid, text) from public, anon;
grant execute on function public.approve_registration(uuid) to authenticated;
grant execute on function public.reject_registration(uuid, text) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_super_admin() to anon, authenticated;
grant execute on function public.annual_leaderboard(integer) to anon, authenticated;
grant execute on function public.ranking_years() to anon, authenticated;

-- =====================================================================
-- Photo storage
--   registration-photos (PRIVATE): public may only UPLOAD into pending/, not read
--   player-photos (PUBLIC read): only admins upload
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('registration-photos', 'registration-photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('player-photos', 'player-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "registration photos: anyone uploads to pending" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'registration-photos' and (storage.foldername(name))[1] = 'pending');
create policy "registration photos: admin reads" on storage.objects
  for select to authenticated using (bucket_id = 'registration-photos' and (select public.is_admin()));
create policy "registration photos: admin deletes" on storage.objects
  for delete to authenticated using (bucket_id = 'registration-photos' and (select public.is_admin()));

create policy "player photos: admin uploads" on storage.objects
  for insert to authenticated with check (bucket_id = 'player-photos' and (select public.is_admin()));
create policy "player photos: admin updates" on storage.objects
  for update to authenticated using (bucket_id = 'player-photos' and (select public.is_admin()));
create policy "player photos: admin deletes" on storage.objects
  for delete to authenticated using (bucket_id = 'player-photos' and (select public.is_admin()));
