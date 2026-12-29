-- Allow the "contact" section (owner name, address, email, Instagram, hours) in site_content.
-- Additive: existing rows stay valid.
alter table public.site_content drop constraint site_content_key_check;
alter table public.site_content add constraint site_content_key_check
  check (key in ('hero', 'club_intro', 'club_facts', 'sponsors', 'past_partners', 'gallery', 'join', 'contact'));
