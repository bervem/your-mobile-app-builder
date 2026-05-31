
-- ============================================================
-- ENUMS
-- ============================================================
create type public.app_role as enum ('admin', 'moderator', 'user');
create type public.notification_type as enum ('follow', 'like', 'comment', 'new_video');

-- ============================================================
-- PROFILES
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text,
  bio text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- ============================================================
-- USER ROLES (separate table — security best practice)
-- ============================================================
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null default 'user',
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
alter table public.user_roles enable row level security;

-- security definer function to check roles without RLS recursion
create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- ============================================================
-- VIDEOS
-- ============================================================
create table public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  tags text[] default '{}',
  file_url text not null,
  thumbnail_url text,
  duration_seconds numeric,
  views bigint not null default 0,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.videos enable row level security;
create index idx_videos_user on public.videos(user_id);
create index idx_videos_created on public.videos(created_at desc);
create index idx_videos_views on public.videos(views desc);

-- ============================================================
-- LIKES
-- ============================================================
create table public.likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, video_id)
);
alter table public.likes enable row level security;
create index idx_likes_video on public.likes(video_id);
create index idx_likes_user on public.likes(user_id);

-- ============================================================
-- COMMENTS (threaded)
-- ============================================================
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  text text not null check (length(text) between 1 and 1000),
  created_at timestamptz not null default now()
);
alter table public.comments enable row level security;
create index idx_comments_video on public.comments(video_id);
create index idx_comments_parent on public.comments(parent_id);

-- ============================================================
-- FOLLOWS
-- ============================================================
create table public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references auth.users(id) on delete cascade,
  followed_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (follower_id, followed_id),
  check (follower_id <> followed_id)
);
alter table public.follows enable row level security;
create index idx_follows_follower on public.follows(follower_id);
create index idx_follows_followed on public.follows(followed_id);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete cascade,
  type notification_type not null,
  video_id uuid references public.videos(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.notifications enable row level security;
create index idx_notifications_user on public.notifications(user_id, created_at desc);

-- ============================================================
-- VIDEO VIEWS (history)
-- ============================================================
create table public.video_views (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  watched_at timestamptz not null default now()
);
alter table public.video_views enable row level security;
create index idx_views_user on public.video_views(user_id, watched_at desc);

-- ============================================================
-- SAVED VIDEOS
-- ============================================================
create table public.saved_videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, video_id)
);
alter table public.saved_videos enable row level security;

-- ============================================================
-- REPORTS
-- ============================================================
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid references public.videos(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  reason text not null check (length(reason) between 1 and 500),
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;

-- ============================================================
-- RLS POLICIES
-- ============================================================

-- profiles: pubblicamente visibili, edit solo proprietario
create policy "profiles_select_all" on public.profiles for select using (true);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

-- user_roles: utente vede i propri ruoli, admin gestisce tutti
create policy "user_roles_select_own" on public.user_roles for select using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));
create policy "user_roles_admin_all" on public.user_roles for all using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- videos: pubblici visibili a tutti, privati solo proprietario
create policy "videos_select_public_or_own" on public.videos for select using (is_public = true or auth.uid() = user_id);
create policy "videos_insert_own" on public.videos for insert with check (auth.uid() = user_id);
create policy "videos_update_own" on public.videos for update using (auth.uid() = user_id);
create policy "videos_delete_own" on public.videos for delete using (auth.uid() = user_id);

-- likes
create policy "likes_select_all" on public.likes for select using (true);
create policy "likes_insert_own" on public.likes for insert with check (auth.uid() = user_id);
create policy "likes_delete_own" on public.likes for delete using (auth.uid() = user_id);

-- comments
create policy "comments_select_all" on public.comments for select using (true);
create policy "comments_insert_own" on public.comments for insert with check (auth.uid() = user_id);
create policy "comments_update_own" on public.comments for update using (auth.uid() = user_id);
create policy "comments_delete_own" on public.comments for delete using (auth.uid() = user_id);

-- follows
create policy "follows_select_all" on public.follows for select using (true);
create policy "follows_insert_own" on public.follows for insert with check (auth.uid() = follower_id);
create policy "follows_delete_own" on public.follows for delete using (auth.uid() = follower_id);

-- notifications
create policy "notifications_select_own" on public.notifications for select using (auth.uid() = user_id);
create policy "notifications_update_own" on public.notifications for update using (auth.uid() = user_id);
create policy "notifications_delete_own" on public.notifications for delete using (auth.uid() = user_id);
-- inserts done by triggers (bypass via security definer)

-- video_views
create policy "views_select_own" on public.video_views for select using (auth.uid() = user_id);
create policy "views_insert_own" on public.video_views for insert with check (auth.uid() = user_id);
create policy "views_delete_own" on public.video_views for delete using (auth.uid() = user_id);

-- saved_videos
create policy "saved_select_own" on public.saved_videos for select using (auth.uid() = user_id);
create policy "saved_insert_own" on public.saved_videos for insert with check (auth.uid() = user_id);
create policy "saved_delete_own" on public.saved_videos for delete using (auth.uid() = user_id);

-- reports
create policy "reports_insert_authenticated" on public.reports for insert with check (auth.uid() = reporter_id);
create policy "reports_select_admin" on public.reports for select using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'moderator'));
create policy "reports_update_admin" on public.reports for update using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'moderator'));

-- ============================================================
-- TRIGGERS
-- ============================================================

-- updated_at helper
create or replace function public.tg_set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger profiles_set_updated before update on public.profiles
  for each row execute function public.tg_set_updated_at();
create trigger videos_set_updated before update on public.videos
  for each row execute function public.tg_set_updated_at();

-- auto create profile + default role on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  final_username text;
  suffix int := 0;
begin
  base_username := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1)), '[^a-z0-9_]', '', 'g'));
  if base_username = '' or base_username is null then base_username := 'user'; end if;
  final_username := base_username;
  while exists (select 1 from public.profiles where username = final_username) loop
    suffix := suffix + 1;
    final_username := base_username || suffix::text;
  end loop;

  insert into public.profiles (id, username, display_name)
  values (new.id, final_username, coalesce(new.raw_user_meta_data->>'display_name', final_username));

  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- notification triggers
create or replace function public.tg_notify_on_like()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  select user_id into v_owner from public.videos where id = new.video_id;
  if v_owner is not null and v_owner <> new.user_id then
    insert into public.notifications(user_id, actor_id, type, video_id)
    values (v_owner, new.user_id, 'like', new.video_id);
  end if;
  return new;
end $$;
create trigger likes_notify after insert on public.likes
  for each row execute function public.tg_notify_on_like();

create or replace function public.tg_notify_on_comment()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  select user_id into v_owner from public.videos where id = new.video_id;
  if v_owner is not null and v_owner <> new.user_id then
    insert into public.notifications(user_id, actor_id, type, video_id, comment_id)
    values (v_owner, new.user_id, 'comment', new.video_id, new.id);
  end if;
  return new;
end $$;
create trigger comments_notify after insert on public.comments
  for each row execute function public.tg_notify_on_comment();

create or replace function public.tg_notify_on_follow()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications(user_id, actor_id, type)
  values (new.followed_id, new.follower_id, 'follow');
  return new;
end $$;
create trigger follows_notify after insert on public.follows
  for each row execute function public.tg_notify_on_follow();

create or replace function public.tg_notify_followers_on_video()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_public then
    insert into public.notifications(user_id, actor_id, type, video_id)
    select f.follower_id, new.user_id, 'new_video', new.id
    from public.follows f
    where f.followed_id = new.user_id;
  end if;
  return new;
end $$;
create trigger videos_notify_followers after insert on public.videos
  for each row execute function public.tg_notify_followers_on_video();

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================
insert into storage.buckets (id, name, public) values
  ('videos', 'videos', true),
  ('thumbnails', 'thumbnails', true),
  ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- storage policies — read public, write only own folder (folder = user uid)
create policy "videos_read_public" on storage.objects for select
  using (bucket_id = 'videos');
create policy "videos_insert_own" on storage.objects for insert
  with check (bucket_id = 'videos' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "videos_update_own" on storage.objects for update
  using (bucket_id = 'videos' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "videos_delete_own" on storage.objects for delete
  using (bucket_id = 'videos' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "thumb_read_public" on storage.objects for select
  using (bucket_id = 'thumbnails');
create policy "thumb_insert_own" on storage.objects for insert
  with check (bucket_id = 'thumbnails' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "thumb_update_own" on storage.objects for update
  using (bucket_id = 'thumbnails' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "thumb_delete_own" on storage.objects for delete
  using (bucket_id = 'thumbnails' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "avatars_read_public" on storage.objects for select
  using (bucket_id = 'avatars');
create policy "avatars_insert_own" on storage.objects for insert
  with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "avatars_update_own" on storage.objects for update
  using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "avatars_delete_own" on storage.objects for delete
  using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
