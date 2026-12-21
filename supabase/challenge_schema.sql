-- Run this entire script once in your Supabase project:
-- SQL Editor -> New query -> Paste this -> Run
--
-- Also enable Anonymous Sign-Ins:
-- Authentication -> Sign In / Providers -> Anonymous Sign-Ins -> ON

create table if not exists public.challenge_servers (
  code text primary key check (code ~ '^[1-9][0-9]{3}$'),
  host_uid uuid not null default auth.uid(),
  server_name text not null check (char_length(server_name) between 1 and 60),
  created_at timestamptz not null default now()
);

create table if not exists public.challenge_players (
  server_code text not null references public.challenge_servers(code) on delete cascade,
  uid uuid not null default auth.uid(),
  artist_name text not null check (char_length(artist_name) between 1 and 80),
  artist_name_slug text check (
    artist_name_slug is null
    or (char_length(artist_name_slug) between 1 and 128 and artist_name_slug ~ '^[a-zA-Z0-9_-]+$')
  ),
  genre text not null default 'Pop' check (char_length(genre) <= 40),
  group_type text not null default 'Solo' check (char_length(group_type) <= 30),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 25000),
  net_worth bigint not null default 0 check (net_worth >= 0),
  total_followers bigint not null default 0 check (total_followers >= 0),
  total_album_sales bigint not null default 0 check (total_album_sales >= 0),
  total_single_sales bigint not null default 0 check (total_single_sales >= 0),
  total_spotify_streams bigint not null default 0 check (total_spotify_streams >= 0),
  hot100_entries integer not null default 0 check (hot100_entries >= 0),
  top_hot100_songs jsonb not null default '[]'::jsonb,
  top_albums jsonb not null default '[]'::jsonb,
  top_songs jsonb not null default '[]'::jsonb,
  top_music_video jsonb,
  career_year integer not null default 2024 check (career_year between 1900 and 3000),
  career_month integer not null default 0 check (career_month between 0 and 11),
  career_day integer not null default 1 check (career_day between 1 and 31),
  updated_at timestamptz not null default now(),
  primary key (server_code, uid),
  unique (server_code, artist_name_slug)
);

-- Membership helper to prevent recursive RLS checks
create or replace function public.is_challenge_member(p_code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.challenge_players cp
    where cp.server_code = p_code
      and cp.uid = auth.uid()
  );
$$;

revoke all on function public.is_challenge_member(text) from public;
grant execute on function public.is_challenge_member(text) to authenticated;

alter table public.challenge_servers enable row level security;
alter table public.challenge_players enable row level security;

drop policy if exists "challenge_servers_select" on public.challenge_servers;
create policy "challenge_servers_select"
  on public.challenge_servers
  for select
  to authenticated
  using (code ~ '^[1-9][0-9]{3}$');

drop policy if exists "challenge_servers_insert" on public.challenge_servers;
create policy "challenge_servers_insert"
  on public.challenge_servers
  for insert
  to authenticated
  with check (
    host_uid = auth.uid()
    and code ~ '^[1-9][0-9]{3}$'
    and char_length(server_name) between 1 and 60
  );

drop policy if exists "challenge_servers_delete" on public.challenge_servers;
create policy "challenge_servers_delete"
  on public.challenge_servers
  for delete
  to authenticated
  using (host_uid = auth.uid());

drop policy if exists "challenge_players_select" on public.challenge_players;
create policy "challenge_players_select"
  on public.challenge_players
  for select
  to authenticated
  using (
    uid = auth.uid()
    or public.is_challenge_member(server_code)
  );

drop policy if exists "challenge_players_insert" on public.challenge_players;
create policy "challenge_players_insert"
  on public.challenge_players
  for insert
  to authenticated
  with check (
    uid = auth.uid()
    and exists (
      select 1 from public.challenge_servers cs where cs.code = server_code
    )
  );

drop policy if exists "challenge_players_update" on public.challenge_players;
create policy "challenge_players_update"
  on public.challenge_players
  for update
  to authenticated
  using (uid = auth.uid())
  with check (
    uid = auth.uid()
    and exists (
      select 1 from public.challenge_servers cs where cs.code = server_code
    )
  );

drop policy if exists "challenge_players_delete" on public.challenge_players;
create policy "challenge_players_delete"
  on public.challenge_players
  for delete
  to authenticated
  using (uid = auth.uid());

-- Enable Realtime updates for Challenge Mode leaderboards
alter table public.challenge_players replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.challenge_players;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
