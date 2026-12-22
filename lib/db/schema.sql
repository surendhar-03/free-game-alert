-- Run this in your Supabase SQL editor to set up the database

-- Free games table (cached from scrapers)
create table if not exists free_games (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  platform    text not null check (platform in ('epic', 'steam', 'gog', 'prime')),
  image_url   text,
  store_url   text not null,
  original_price text,
  free_start  timestamptz not null,
  free_end    timestamptz not null,
  created_at  timestamptz default now(),
  unique (title, platform, free_start)
);

-- User settings (one row per user)
create table if not exists user_settings (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid references auth.users(id) on delete cascade,
  platforms          text[] default array['epic','steam','gog','prime'],
  push_enabled       boolean default true,
  email_enabled      boolean default true,
  expiry_reminders   boolean default true,
  email              text,
  push_subscription  jsonb,
  created_at         timestamptz default now(),
  updated_at         timestamptz default now(),
  unique (user_id)
);

-- Sent notifications (to avoid duplicates)
create table if not exists notifications (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid references auth.users(id) on delete cascade,
  game_id   uuid references free_games(id) on delete cascade,
  type      text not null check (type in ('new_game', 'expiry_reminder')),
  sent_via  text[] default array[]::text[],
  sent_at   timestamptz default now(),
  unique (user_id, game_id, type)
);

-- Index for fast lookups
create index on free_games (platform);
create index on free_games (free_end);
create index on notifications (user_id, game_id);

-- Auto-update updated_at on user_settings
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger user_settings_updated_at
  before update on user_settings
  for each row execute function update_updated_at();
