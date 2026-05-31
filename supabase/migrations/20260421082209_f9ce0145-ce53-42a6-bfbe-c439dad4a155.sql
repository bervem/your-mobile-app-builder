
create or replace function public.increment_video_views(vid uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.videos set views = views + 1 where id = vid;
$$;

grant execute on function public.increment_video_views(uuid) to authenticated, anon;
