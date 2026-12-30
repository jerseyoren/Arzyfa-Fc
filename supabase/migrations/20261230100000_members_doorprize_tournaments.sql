-- =====================================================================
-- 1) Admins can add an existing member directly (no form, no payment).
-- 2) Attendance list per season, for the ranking page.
-- 3) Doorprize draws: one win per member per match.
-- 4) Small eFootball / EA FC tournaments attached to a match.
-- ADDITIVE ONLY, so it's safe for the running site.
-- =====================================================================

-- ---------- 1) Add a member by hand ----------
-- Contact details of long-standing members aren't always known.
alter table public.member_contacts alter column whatsapp drop not null;
alter table public.member_contacts alter column birth_date drop not null;
alter table public.member_contacts alter column city drop not null;

create function public.admin_add_member(
  p_display_name text,
  p_full_name text,
  p_position public.football_position,
  p_dominant_foot public.dominant_foot,
  p_status public.member_status,
  p_is_public boolean,
  p_whatsapp text default null,
  p_birth_date date default null,
  p_city text default null
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_profile public.profiles;
  same_name text;
  new_number integer;
  base_slug text;
begin
  if not private.is_admin() then
    raise exception 'Hanya admin yang boleh menambah member' using errcode = '42501';
  end if;

  -- One at a time, so a double click can't use up two member numbers
  perform pg_advisory_xact_lock(hashtext('admin_add_member'));
  select member_code into same_name from public.profiles where lower(display_name) = lower(p_display_name) limit 1;
  if same_name is not null then
    raise exception 'Nama tampil "%" sudah dipakai member %. Kalau orangnya berbeda, bedakan nama tampilnya.', p_display_name, same_name;
  end if;

  new_number := nextval('public.member_number_seq');
  base_slug := coalesce(nullif(public.slugify(p_display_name), ''), 'pemain');
  if exists (select 1 from public.profiles where slug = base_slug) then
    base_slug := base_slug || '-' || new_number;
  end if;

  insert into public.profiles (member_number, slug, display_name, position, dominant_foot, status, is_public)
  values (new_number, base_slug, p_display_name, p_position, p_dominant_foot, p_status, p_is_public)
  returning * into new_profile;

  insert into public.member_contacts (profile_id, full_name, whatsapp, birth_date, city)
  values (new_profile.id, p_full_name, p_whatsapp, p_birth_date, p_city);

  return new_profile;
end;
$$;
revoke all on function public.admin_add_member(text, text, public.football_position, public.dominant_foot, public.member_status, boolean, text, date, text) from public, anon;
grant execute on function public.admin_add_member(text, text, public.football_position, public.dominant_foot, public.member_status, boolean, text, date, text) to authenticated;

-- ---------- 2) Which matches each ranked player attended ----------
-- Same rules as annual_leaderboard: present, completed match, public member.
create function public.season_attendance(p_year integer)
returns table (profile_id uuid, match_id uuid, match_date date, format public.match_format, teams text[], venue text)
language sql
stable
security definer
set search_path = ''
as $$
  select a.profile_id, m.id, m.match_date, m.format,
         array(select t.name from public.match_teams t where t.match_id = m.id order by t.position),
         m.venue
  from public.match_attendance a
  join public.matches m on m.id = a.match_id
  join public.profiles p on p.id = a.profile_id
  where a.status = 'present'
    and m.status = 'completed'
    and m.match_date >= make_date(p_year, 1, 1)
    and m.match_date < make_date(p_year + 1, 1, 1)
    and p.is_public
    and p.status in ('approved', 'active')
  order by m.match_date desc, m.id, a.profile_id;
$$;
revoke all on function public.season_attendance(integer) from public;
grant execute on function public.season_attendance(integer) to anon, authenticated;

-- ---------- 3) Doorprize ----------
create table public.doorprize_draws (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  prize text check (prize is null or char_length(prize) between 1 and 80),
  drawn_by uuid references auth.users (id) on delete set null,
  drawn_at timestamptz not null default now(),
  -- A name can win only once per match
  unique (match_id, profile_id)
);
create index doorprize_draws_profile_idx on public.doorprize_draws (profile_id);
alter table public.doorprize_draws enable row level security;
create policy "doorprize: admin reads" on public.doorprize_draws
  for select to authenticated using ((select private.is_admin()));
create policy "doorprize: admin deletes" on public.doorprize_draws
  for delete to authenticated using ((select private.is_admin()));
revoke all on public.doorprize_draws from anon, authenticated;
-- No insert: winners can only come from draw_doorprize() below
grant select, delete on public.doorprize_draws to authenticated;

create function public.draw_doorprize(p_match_id uuid, p_prize text default null)
returns table (draw_id uuid, profile_id uuid, display_name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  winner uuid;
  new_id uuid;
begin
  if not private.is_admin() then
    raise exception 'Hanya admin yang boleh memutar doorprize' using errcode = '42501';
  end if;
  perform 1 from public.matches m where m.id = p_match_id for update;
  if not found then
    raise exception 'Pertandingan tidak ditemukan';
  end if;

  -- Random UUIDs come from the secure random generator: every name has an equal chance
  select a.profile_id into winner
  from public.match_attendance a
  where a.match_id = p_match_id
    and a.status = 'present'
    and not exists (select 1 from public.doorprize_draws d where d.match_id = p_match_id and d.profile_id = a.profile_id)
  order by gen_random_uuid()
  limit 1;
  if winner is null then
    raise exception 'Tidak ada nama yang bisa diundi';
  end if;

  insert into public.doorprize_draws (match_id, profile_id, prize, drawn_by)
  values (p_match_id, winner, nullif(trim(p_prize), ''), auth.uid())
  returning id into new_id;

  return query select new_id, p.id, p.display_name from public.profiles p where p.id = winner;
end;
$$;
revoke all on function public.draw_doorprize(uuid, text) from public, anon;
grant execute on function public.draw_doorprize(uuid, text) to authenticated;

-- ---------- 4) eFootball / EA FC tournaments ----------
create table public.esports_tournaments (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  game text not null check (game in ('efootball', 'eafc')),
  size integer not null check (size in (14, 16, 21, 28, 32)),
  -- [{"name": "...", "profileId": "uuid" | null}] in drawn order
  players jsonb not null check (jsonb_typeof(players) = 'array' and jsonb_array_length(players) = size),
  -- {"round-match": {"a": 2, "b": 1, "w": 0}}
  results jsonb not null default '{}'::jsonb check (jsonb_typeof(results) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index esports_tournaments_match_idx on public.esports_tournaments (match_id);
create trigger esports_tournaments_updated_at before update on public.esports_tournaments
  for each row execute function public.set_updated_at();
alter table public.esports_tournaments enable row level security;
create policy "tournaments: admin manages" on public.esports_tournaments
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
revoke all on public.esports_tournaments from anon, authenticated;
grant select, insert, update, delete on public.esports_tournaments to authenticated;

-- Visitors read tournaments only through this function: members who are hidden
-- from the public site appear as "Member Arzyfa".
create function public.public_tournaments(p_limit integer default 20)
returns table (id uuid, name text, game text, players text[], results jsonb, match_date date, venue text)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.name, t.game,
         array(
           select case
                    when e.item ->> 'profileId' is null then e.item ->> 'name'
                    when p.is_public and p.status in ('approved', 'active') then p.display_name
                    else 'Member Arzyfa'
                  end
           from jsonb_array_elements(t.players) with ordinality as e(item, ord)
           left join public.profiles p on p.id = (e.item ->> 'profileId')::uuid
           order by e.ord
         ),
         t.results, m.match_date, m.venue
  from public.esports_tournaments t
  join public.matches m on m.id = t.match_id
  order by m.match_date desc, t.created_at desc
  limit least(greatest(p_limit, 1), 50);
$$;
revoke all on function public.public_tournaments(integer) from public;
grant execute on function public.public_tournaments(integer) to anon, authenticated;
