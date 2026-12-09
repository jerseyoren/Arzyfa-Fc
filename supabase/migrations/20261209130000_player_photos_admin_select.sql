-- Supabase Storage needs SELECT permission when replacing/overwriting files.
-- Admins may read the player-photos folder (the public can already see it via public URLs).
create policy "player photos: admin reads" on storage.objects
  for select to authenticated using (bucket_id = 'player-photos' and (select private.is_admin()));
