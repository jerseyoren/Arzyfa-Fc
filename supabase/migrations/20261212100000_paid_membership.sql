-- =====================================================================
-- Paid membership registration.
--
--   membership_settings   season, open/closed, terms (single row)
--   membership_categories Premium / Middle / Bottom / Renewal (price, package contents)
--   payment_methods       QRIS, Virtual Account, e-wallet + service fee (paid by the registrant)
--   registrations         + category, jersey, renewal number, price & payment status
--
-- Price is ALWAYS taken from this table on the server, never from the browser.
-- Payment status changes only on the server (Midtrans notification, verified),
-- never from the public form.
-- Compatible with the code that's already running (columns added, rules loosened).
-- =====================================================================

-- ---------- Settings (one row) ----------
create table public.membership_settings (
  id boolean primary key default true check (id),
  season text not null default '2025–2026' check (char_length(season) between 2 and 20),
  registration_open boolean not null default true,
  terms text[] not null default '{}',
  updated_at timestamptz not null default now()
);
create trigger membership_settings_updated_at before update on public.membership_settings
  for each row execute function public.set_updated_at();

insert into public.membership_settings (season, terms) values (
  '2025–2026',
  array[
    'Sesuaikan dengan budget yang kamu miliki.',
    'Member akan diperbarui saat pembuatan jersey baru tahun depan.',
    'Arzyfa FC berhak memutus status member jika member melakukan tindak kejahatan yang melanggar undang-undang yang berlaku di Indonesia.'
  ]
);

-- ---------- Categories ----------
create table public.membership_categories (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9-]{2,30}$'),
  name text not null check (char_length(name) between 2 and 40),
  price integer not null check (price between 1000 and 100000000),
  includes text[] not null default '{}',
  includes_jersey boolean not null default true,
  is_renewal boolean not null default false,
  active boolean not null default true,
  sort_order smallint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint membership_categories_renewal_no_jersey check (not (is_renewal and includes_jersey))
);
create trigger membership_categories_updated_at before update on public.membership_categories
  for each row execute function public.set_updated_at();

insert into public.membership_categories (code, name, price, includes, includes_jersey, is_renewal, sort_order) values
  ('premium', 'Premium', 339900, array['Jersey', 'Celana', 'Lanyard', 'E-Money', 'Loyalty Card', 'Pin', 'Sticker', 'Keychain'], true, false, 1),
  ('middle', 'Middle', 289200, array['Jersey', 'Celana', 'Member Card', 'Lanyard', 'Sticker', 'Loyalty Card'], true, false, 2),
  ('bottom', 'Bottom', 228700, array['Jersey saja', 'Member Card', 'Lanyard', 'Sticker', 'Loyalty Card'], true, false, 3),
  ('renewal', 'Renewal', 163200, array['Member Card', 'Lanyard', 'Sticker', 'Loyalty Card'], false, true, 4);

-- ---------- Payment methods & service fees ----------
create table public.payment_methods (
  code text primary key check (code in ('qris', 'bca_va', 'bni_va', 'bri_va', 'mandiri_bill', 'gopay', 'shopeepay')),
  label text not null check (char_length(label) between 2 and 40),
  fee_percent numeric(5, 2) not null default 0 check (fee_percent between 0 and 10),
  fee_flat integer not null default 0 check (fee_flat between 0 and 100000),
  active boolean not null default true,
  sort_order smallint not null default 1
);

-- Fees are ESTIMATES: adjust them to the Midtrans rates in the admin dashboard
insert into public.payment_methods (code, label, fee_percent, fee_flat, sort_order) values
  ('qris', 'QRIS (semua e-wallet & m-banking)', 0.70, 0, 1),
  ('bca_va', 'Transfer BCA (Virtual Account)', 0, 4000, 2),
  ('bni_va', 'Transfer BNI (Virtual Account)', 0, 4000, 3),
  ('bri_va', 'Transfer BRI (Virtual Account)', 0, 4000, 4),
  ('mandiri_bill', 'Transfer Mandiri (Bill Payment)', 0, 4000, 5),
  ('gopay', 'GoPay', 2.00, 0, 6),
  ('shopeepay', 'ShopeePay', 2.00, 0, 7);

-- ---------- Registrations: new columns ----------
create type public.payment_status as enum ('unpaid', 'pending', 'paid', 'expired', 'failed', 'cancelled');
create type public.jersey_type as enum ('player', 'gk');

alter table public.registrations
  add column season text,
  add column category_id uuid references public.membership_categories (id) on delete restrict,
  add column category_name text,
  add column jersey_type public.jersey_type,
  add column jersey_size text check (jersey_size is null or jersey_size in ('XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL')),
  add column jersey_name text check (jersey_name is null or char_length(jersey_name) between 1 and 12),
  add column jersey_number smallint check (jersey_number is null or jersey_number between 0 and 99),
  add column renewal_member_code text check (renewal_member_code is null or renewal_member_code ~ '^ARZYFA-[0-9]{5}$'),
  add column payment_method text references public.payment_methods (code),
  add column amount integer check (amount is null or amount >= 0),
  add column service_fee integer check (service_fee is null or service_fee >= 0),
  add column total_amount integer check (total_amount is null or total_amount >= 0),
  add column payment_status public.payment_status not null default 'unpaid',
  add column payment_order_id text unique,
  add column paid_at timestamptz;

-- Renewal doesn't need full personal data or a photo (the member already exists)
alter table public.registrations
  alter column birth_date drop not null,
  alter column city drop not null,
  alter column position drop not null,
  alter column dominant_foot drop not null,
  alter column photo_path drop not null;

alter table public.registrations
  add constraint registrations_new_member_complete check (
    renewal_member_code is not null
    or (birth_date is not null and city is not null and position is not null and dominant_foot is not null and photo_path is not null)
  ),
  add constraint registrations_jersey_complete check (
    jersey_type is null
    or (jersey_size is not null and jersey_name is not null and jersey_number is not null)
  ),
  add constraint registrations_paid_has_time check (payment_status <> 'paid' or paid_at is not null);

create index registrations_payment_status_idx on public.registrations (payment_status, created_at desc);

-- The public form may NOT set payment status/time (only the server via Midtrans)
drop policy "registrations: anyone can submit" on public.registrations;
create policy "registrations: anyone can submit" on public.registrations
  for insert to anon, authenticated
  with check (
    status = 'pending'
    and profile_id is null and reviewed_by is null and reviewed_at is null and review_note is null
    and payment_status = 'unpaid' and paid_at is null and payment_order_id is null
  );

-- ---------- Security (RLS) ----------
alter table public.membership_settings enable row level security;
alter table public.membership_categories enable row level security;
alter table public.payment_methods enable row level security;

create policy "membership settings: public read" on public.membership_settings for select to anon, authenticated using (true);
create policy "membership settings: admin manages" on public.membership_settings
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "membership categories: public read active" on public.membership_categories
  for select to anon, authenticated using (active);
create policy "membership categories: admin manages" on public.membership_categories
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "payment methods: public read active" on public.payment_methods
  for select to anon, authenticated using (active);
create policy "payment methods: admin manages" on public.payment_methods
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

grant select on public.membership_settings, public.membership_categories, public.payment_methods to anon;
grant select, insert, update, delete on public.membership_settings, public.membership_categories, public.payment_methods to authenticated;

-- ---------- Renewal: check whether a member number exists (yes/no only, no data leaked) ----------
create or replace function public.member_code_exists(p_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where member_code = upper(trim(p_code)));
$$;
revoke all on function public.member_code_exists(text) from public;
grant execute on function public.member_code_exists(text) to anon, authenticated;

-- ---------- Approval: Renewal reactivates the existing member (no new number) ----------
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

  -- Renewal: the member already exists → just reactivate
  if reg.renewal_member_code is not null then
    update public.profiles set status = 'active'
    where member_code = reg.renewal_member_code
    returning * into new_profile;
    if not found then
      raise exception 'Nomor member % tidak ditemukan', reg.renewal_member_code;
    end if;
    update public.registrations
    set status = 'approved', profile_id = new_profile.id, reviewed_by = auth.uid(), reviewed_at = now()
    where id = reg.id;
    return new_profile;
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
