-- =====================================================================
-- Arzyfa FC match formats.
--
-- Previously one match was always "Arzyfa vs 1 opponent". Now:
--   matches       one match day/event, with a FORMAT
--   match_teams   2–8 participating teams (Arzyfa FC, opponents, or internal teams)
--   match_games   small games within an event (team A vs team B + score, optional stage)
--
-- Formats:
--   sparring            Arzyfa FC vs 1 opponent           (2 teams)
--   trofeo              Arzyfa FC + 2 opponents           (3 teams)
--   fourfeo             Arzyfa FC + 3 opponents           (4 teams)
--   internal_sparring   2 internal teams (e.g. Orange, Biru)
--   internal_trofeo     3 internal teams
--   internal_fourfeo    4 internal teams
--   internal_cup        Arzyfa Internal Cup (usually 4 teams, can be more)
--
-- Standings & champions are NOT stored: always computed from match_games.
-- Attendance (match_attendance) stays per event, so it still counts toward the ranking.
-- =====================================================================

create type public.match_format as enum (
  'sparring', 'trofeo', 'fourfeo',
  'internal_sparring', 'internal_trofeo', 'internal_fourfeo', 'internal_cup'
);

alter table public.matches add column format public.match_format not null default 'sparring';

-- ---------- Teams per event ----------
create table public.match_teams (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  -- true = the Arzyfa FC team in a match against outside teams
  is_arzyfa boolean not null default false,
  position smallint not null check (position between 1 and 8),
  unique (match_id, position),
  unique (match_id, name),
  -- so match_games can ensure both teams belong to the SAME event
  unique (id, match_id)
);
create index match_teams_match_idx on public.match_teams (match_id);

-- ---------- Small games within an event ----------
create table public.match_games (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  home_team_id uuid not null,
  away_team_id uuid not null,
  home_score integer not null check (home_score between 0 and 99),
  away_score integer not null check (away_score between 0 and 99),
  stage text check (stage is null or stage in ('Grup', 'Semifinal', 'Perebutan juara 3', 'Final')),
  game_order smallint not null default 1 check (game_order between 1 and 60),
  created_at timestamptz not null default now(),
  constraint match_games_different_teams check (home_team_id <> away_team_id),
  constraint match_games_home_team_same_match foreign key (home_team_id, match_id) references public.match_teams (id, match_id) on delete cascade,
  constraint match_games_away_team_same_match foreign key (away_team_id, match_id) references public.match_teams (id, match_id) on delete cascade
);
create index match_games_match_idx on public.match_games (match_id, game_order);

-- ---------- Move existing data (e.g. Sohib FC 9–8 Arzyfa FC) ----------
-- The home team (written first) gets position 1.
insert into public.match_teams (match_id, name, is_arzyfa, position)
select id, 'Arzyfa FC', true, case when is_home then 1 else 2 end from public.matches;

insert into public.match_teams (match_id, name, is_arzyfa, position)
select id, opponent_name, false, case when is_home then 2 else 1 end from public.matches;

insert into public.match_games (match_id, home_team_id, away_team_id, home_score, away_score, game_order)
select m.id, home.id, away.id,
       case when m.is_home then m.goals_for else m.goals_against end,
       case when m.is_home then m.goals_against else m.goals_for end,
       1
from public.matches m
join public.match_teams home on home.match_id = m.id and home.position = 1
join public.match_teams away on away.match_id = m.id and away.position = 2
where m.goals_for is not null and m.goals_against is not null;

-- The old columns are replaced by match_teams / match_games / format
alter table public.matches
  drop column opponent_name,
  drop column is_home,
  drop column goals_for,
  drop column goals_against,
  drop column match_type;

-- ---------- Security (RLS) ----------
alter table public.match_teams enable row level security;
alter table public.match_games enable row level security;

create policy "match teams: public read" on public.match_teams
  for select to anon, authenticated using (true);
create policy "match teams: admin manages" on public.match_teams
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "match games: public read" on public.match_games
  for select to anon, authenticated using (true);
create policy "match games: admin manages" on public.match_games
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

grant select on public.match_teams, public.match_games to anon;
grant select, insert, update, delete on public.match_teams, public.match_games to authenticated;

-- ---------- Player profile function: now returns format + teams ----------
drop function public.player_recent_matches(uuid, integer);

create function public.player_recent_matches(p_profile_id uuid, p_limit integer default 6)
returns table (
  match_id uuid,
  match_date date,
  format public.match_format,
  teams text[],
  venue text
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.id, m.match_date, m.format,
         array(select t.name from public.match_teams t where t.match_id = m.id order by t.position),
         m.venue
  from public.match_attendance a
  join public.matches m on m.id = a.match_id
  join public.profiles p on p.id = a.profile_id
  where a.profile_id = p_profile_id
    and a.status = 'present'
    and m.status = 'completed'
    and p.is_public
    and p.status in ('approved', 'active')
  order by m.match_date desc
  limit least(greatest(p_limit, 1), 20);
$$;

revoke all on function public.player_recent_matches(uuid, integer) from public;
grant execute on function public.player_recent_matches(uuid, integer) to anon, authenticated;
