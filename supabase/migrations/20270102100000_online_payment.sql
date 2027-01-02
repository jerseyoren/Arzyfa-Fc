-- =====================================================================
-- Online payment (Fintar) for registrations.
--
-- Additive: new columns with defaults, no data is changed.
-- Payment status is written only by the server (secret key) after Fintar confirms it,
-- or by an admin in the dashboard. The public form cannot fill in any payment column.
-- =====================================================================

alter table public.registrations
  add column payment_url text check (payment_url is null or payment_url ~ '^https://'),
  add column payment_attempt smallint not null default 0 check (payment_attempt >= 0),
  -- true = Sandbox payment: no real money was received
  add column payment_test boolean not null default false;

drop policy "registrations: anyone can submit" on public.registrations;
create policy "registrations: anyone can submit" on public.registrations
  for insert to anon, authenticated
  with check (
    status = 'pending'
    and profile_id is null and reviewed_by is null and reviewed_at is null and review_note is null
    and payment_status = 'unpaid' and paid_at is null and payment_order_id is null
    and payment_url is null and payment_attempt = 0 and payment_test = false
  );

-- The server key may read registrations and change payment columns only
grant usage on schema public to service_role;
grant select on public.registrations to service_role;
grant update (payment_status, paid_at, payment_order_id, payment_url, payment_attempt, payment_test)
  on public.registrations to service_role;
