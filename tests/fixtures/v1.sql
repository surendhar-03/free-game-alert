-- Fresh Supabase project only. Atomic so existing tables abort setup safely.
begin;
create table free_games(id uuid primary key default gen_random_uuid(), title text not null,platform text not null,region text not null,description text,image_url text,store_url text not null,original_price numeric,currency text,free_start timestamptz not null,free_end timestamptz,last_seen timestamptz default now(),unique(title,platform,region,free_start));
create index active on free_games(region,last_seen);
create table user_settings(user_id uuid primary key references auth.users on delete cascade,region text not null default 'IN',platforms text[] not null default '{steam,epic,gog}',push_enabled boolean not null default false,email_enabled boolean not null default false,expiry_reminders boolean not null default true,digest_enabled boolean not null default false,telegram_chat_id text,discord_webhook_url text,quiet_start int not null default 0,quiet_end int not null default 0);
create table notifications(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users on delete cascade,game_id uuid not null references free_games on delete cascade,type text not null,sent_via text[] default '{}',sent_at timestamptz default now(),is_read boolean default false,unique(user_id,game_id,type));
create table claimed_games(user_id uuid references auth.users on delete cascade,game_id uuid references free_games on delete cascade,claimed_at timestamptz default now(),primary key(user_id,game_id));
create table push_subscriptions(user_id uuid not null references auth.users on delete cascade,endpoint text primary key,keys jsonb not null);
create table scraper_runs(id bigint generated always as identity primary key, finished_at timestamptz default now(),platform text,region text,success boolean,error text,duration_ms int,game_count int);
alter table free_games enable row level security;
alter table user_settings enable row level security;
alter table notifications enable row level security;
alter table push_subscriptions enable row level security;
alter table claimed_games enable row level security;
alter table scraper_runs enable row level security;
revoke all on free_games,user_settings,notifications,push_subscriptions,claimed_games,scraper_runs from anon,authenticated;
grant all on free_games,user_settings,notifications,push_subscriptions,claimed_games,scraper_runs to service_role;
grant select on free_games to anon,authenticated;
grant select,insert,update,delete on user_settings,claimed_games,push_subscriptions to authenticated;
grant select,update(is_read) on notifications to authenticated;
-- Everyone sees offers. Only service role can ingest them or access scraper logs.
create policy catalog on free_games for select using(true);
-- Owners can edit preferences without transferring ownership.
create policy preferences on user_settings to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
-- Owners manage only their own devices.
create policy devices on push_subscriptions to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
-- Owners manage only their own library entries.
create policy library on claimed_games to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
-- Grants restrict users to reading their own history and updating read state only.
create policy history on notifications to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
commit;
