-- =====================================================================
-- Hardening per the Supabase Security Advisor:
-- helper functions that don't need to be public move to a "private"
-- schema, which is NOT exposed through the API (/rest/v1/rpc).
-- =====================================================================

create schema if not exists private;
revoke all on schema private from public;
-- Needed so Row Level Security rules can call these functions
grant usage on schema private to anon, authenticated;

-- Move the admin check (the function ID stays the same, so existing RLS rules still use it)
alter function public.is_admin() set schema private;
alter function public.is_super_admin() set schema private;

revoke all on function private.is_admin() from public;
revoke all on function private.is_super_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;
grant execute on function private.is_super_admin() to anon, authenticated;

-- Update the functions that call the admin check by name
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
  if not private.is_admin() then
    raise exception 'Hanya admin yang boleh menyetujui pendaftaran' using errcode = '42501';
  end if;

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
  if not private.is_admin() then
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

-- Internal function created by Supabase's "Enable RLS automatically" option:
-- it doesn't need to be callable through the API.
do $$
begin
  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'rls_auto_enable'
  ) then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end;
$$;
