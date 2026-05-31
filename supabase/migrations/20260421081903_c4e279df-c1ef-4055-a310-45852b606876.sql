
-- Fix function search_path
create or replace function public.tg_set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin new.updated_at = now(); return new; end $$;

-- Restrict storage.objects SELECT to owner-only (files still publicly accessible via public bucket URL)
drop policy if exists "videos_read_public" on storage.objects;
drop policy if exists "thumb_read_public" on storage.objects;
drop policy if exists "avatars_read_public" on storage.objects;

create policy "videos_list_own" on storage.objects for select
  using (bucket_id = 'videos' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "thumb_list_own" on storage.objects for select
  using (bucket_id = 'thumbnails' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "avatars_list_own" on storage.objects for select
  using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
