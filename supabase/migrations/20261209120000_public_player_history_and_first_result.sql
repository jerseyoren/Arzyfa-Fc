-- =====================================================================
-- 1) Public function for the player profile page: recent COMPLETED matches
--    the player ATTENDED (present). Public visitors can't read
--    match_attendance directly; this function returns only a safe summary.
-- 2) The first real result, from the club: Sohib FC 9–8 Arzyfa FC.
-- =====================================================================

create or replace function public.player_recent_matches(p_profile_id uuid, p_limit integer default 6)
returns table (
  match_id uuid,
  match_date date,
  opponent_name text,
  venue text
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.id, m.match_date, m.opponent_name, m.venue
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

-- First real result (Sunday, 15 November 2026). Arzyfa is the away team.
insert into public.matches (opponent_name, match_date, venue, match_type, status, is_home, goals_for, goals_against)
values ('Sohib FC', date '2026-11-15', 'Lapangan Annisa Pratama', 'Pertandingan', 'completed', false, 8, 9);
