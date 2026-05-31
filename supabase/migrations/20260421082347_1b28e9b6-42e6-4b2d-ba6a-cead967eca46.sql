
create or replace function public.count_user_video_likes(uid uuid)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::bigint
  from public.likes l
  join public.videos v on v.id = l.video_id
  where v.user_id = uid;
$$;

grant execute on function public.count_user_video_likes(uuid) to authenticated, anon;
