-- Migration 002. Apply once on a fresh project or the v1 schema at 8a1beeb.
-- Preserve v1 notifications and runs. Old claims cannot establish click provenance.
begin;
do $$ begin
 if to_regclass('public.notifications') is not null and to_regclass('public.scraper_runs') is not null and to_regclass('public.claimed_games') is not null and to_regclass('public.free_games') is not null and to_regclass('public.offers') is null then
 alter table notifications rename to legacy_notifications;
 alter table scraper_runs rename to legacy_scraper_runs;
 revoke all on legacy_notifications,legacy_scraper_runs,free_games,claimed_games from anon,authenticated;
 end if;
end $$;
create table games(
 id uuid primary key default gen_random_uuid(), title text not null, slug text unique not null,
 itad_id text, steam_app_id bigint, image_url text, genres text[] default '{}',
 match_key text not null, edition text not null, needs_review boolean default false,
 created_at timestamptz default now()
);
create index by_title on games(match_key);
create index by_steam on games(steam_app_id);
create index by_itad on games(itad_id);
create table offers(
 id uuid primary key default gen_random_uuid(), game_id uuid not null references games,
 platform text not null,source text not null, external_id text not null,
 deal_type text not null check(deal_type in ('free_claim','discount')),
 sale_price numeric not null check(sale_price>=0), normal_price numeric,
 currency text not null, region text not null,discount_percent int not null check(discount_percent between 1 and 100),
 store_url text not null,starts_at timestamptz,ends_at timestamptz,
 last_seen_at timestamptz not null default now(), is_active boolean not null default true,
 check((deal_type='free_claim')=(sale_price=0)),check(normal_price is null or normal_price>sale_price),
 unique(source,external_id,region)
);
create index current_prices on offers(region,currency,game_id,sale_price) where is_active;
create table price_lows(game_id uuid references games,lowest_price numeric not null,currency text,region text,shop text,recorded_at timestamptz default now(),primary key(game_id,currency,region,shop));
-- Maintain the lowest price actually observed, never claim an all-time low.
create function update_low() returns trigger language plpgsql set search_path=public as $$
begin
 insert into price_lows values(new.game_id,new.sale_price,new.currency,new.region,new.platform,now())
 on conflict(game_id,currency,region,shop) do update set lowest_price=excluded.lowest_price,recorded_at=now()
 where excluded.lowest_price<price_lows.lowest_price;
 return new;
end $$;
create trigger record_low after insert or update of sale_price on offers for each row execute function update_low();
create table click_events(
 id uuid primary key default gen_random_uuid(),user_id uuid references auth.users on delete cascade,
 offer_id uuid not null references offers,clicked_at timestamptz default now(), session_id uuid not null,
 sale_price numeric, normal_price numeric,currency text,consumed_at timestamptz,
 logged_redirect boolean not null default false
);
create index pending on click_events(user_id,clicked_at desc) where consumed_at is null;
create table library_items(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users on delete cascade,
 game_id uuid not null references games,offer_id uuid references offers,platform text not null,
 acquisition text not null check(acquisition in ('claimed_free','bought_via_site')),
 price_paid numeric,normal_price numeric,currency text,created_at timestamptz default now(),unique(user_id,game_id,platform)
);
-- One transaction consumes one real redirect. A raw client click cannot qualify.
create function confirm_click(owner_id uuid,event_id uuid,dismiss boolean) returns boolean
language plpgsql security invoker set search_path=public as $$
declare c click_events%rowtype;
begin
 update click_events set consumed_at=now() where id=event_id and user_id=owner_id
 and logged_redirect and consumed_at is null returning * into c;
 if not found then return false; end if;
 if not dismiss then
 insert into library_items(user_id,game_id,offer_id,platform,acquisition,price_paid,normal_price,currency)
 select owner_id,game_id,id,platform,case when c.sale_price=0 then 'claimed_free' else 'bought_via_site' end,c.sale_price,c.normal_price,c.currency
 from offers where id=c.offer_id on conflict(user_id,game_id,platform) do nothing;
 end if;
 return true;
end $$;
revoke execute on function confirm_click(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function confirm_click(uuid,uuid,boolean) to service_role;
create table watchlist(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users on delete cascade,game_id uuid not null references games,
 target_price numeric check(target_price>=0),min_discount int check(min_discount between 1 and 100),platforms text[] not null,
 region text not null,currency text not null,unique(user_id,game_id),check(target_price is not null or min_discount is not null)
);
create table if not exists user_settings(user_id uuid primary key references auth.users on delete cascade,region text not null default 'IN',platforms text[] not null default '{steam,epic,gog}',push_enabled boolean not null default false,email_enabled boolean not null default false,expiry_reminders boolean not null default true,digest_enabled boolean not null default false,telegram_chat_id text,discord_webhook_url text,quiet_start int not null default 0,quiet_end int not null default 0);
alter table user_settings add column currency text not null default 'INR';
update user_settings set currency=case region when 'US' then 'USD' when 'GB' then 'GBP' when 'DE' then 'EUR' when 'CA' then 'CAD' when 'AU' then 'AUD' else 'INR' end;
create table if not exists push_subscriptions(user_id uuid not null references auth.users on delete cascade,endpoint text primary key,keys jsonb not null);
alter table push_subscriptions add column id uuid unique default gen_random_uuid(), add column created_at timestamptz default now();
create table notifications(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users on delete cascade,offer_id uuid not null references offers,type text not null,sent_via text[] default '{}',sent_at timestamptz default now(),read_at timestamptz,unique(user_id,offer_id,type));
create table scraper_runs(id uuid primary key default gen_random_uuid(),source text not null,region text,started_at timestamptz,duration_ms int,status text,offers_found int,error text);
-- Deny by default. Only service workers see run details or read click history.
do $$ declare t text; begin
 foreach t in array array['games','offers','price_lows','library_items','watchlist','user_settings','push_subscriptions','notifications','scraper_runs','click_events'] loop
 execute format('alter table %I enable row level security',t);
 execute format('revoke all on %I from anon,authenticated',t);
 execute format('grant all on %I to service_role',t);
 end loop;
 -- Catalog, pricing and observed lows are public and service-written.
 foreach t in array array['games','offers','price_lows'] loop
 execute format('grant select on %I to anon,authenticated',t);
 execute format('create policy public_read on %I for select using(true)',t);
 end loop;
 -- Keep user data private and prevent ownership reassignment on writes.
 foreach t in array array['library_items','watchlist','user_settings','push_subscriptions','notifications'] loop
 execute format('create policy own_rows on %I to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id)',t);
 end loop;
end $$;
grant select,insert,update,delete on watchlist,user_settings,push_subscriptions to authenticated;
-- Only the confirmation RPC can add acquisitions. Owners can remove their entries.
grant select,delete on library_items to authenticated;
-- Workers reserve alerts. Owners may mark their own alerts read.
grant select,update(read_at) on notifications to authenticated;
-- Allow untrusted analytics events without granting read or trusted redirect fields.
grant insert(user_id,offer_id,session_id) on click_events to anon,authenticated;
create policy log_click on click_events for insert with check((user_id is null or auth.uid()=user_id) and not logged_redirect);
commit;
-- Migration 003. Publish a complete source/market snapshot atomically.
begin;
create function publish_snapshot(feed text,market text,stamp timestamptz,rows_json jsonb)
returns void language plpgsql security invoker set search_path=public as $$
declare r jsonb; g games; o offers; gid uuid;
begin
 perform pg_advisory_xact_lock(hashtext(feed||market));
 if exists(select 1 from offers where source=feed and region=market and last_seen_at>stamp) then return; end if;
 update offers set is_active=false where source=feed and region=market and is_active;
 for r in select * from jsonb_array_elements(rows_json) loop
 g:=jsonb_populate_record(null::games,r->'game');
 o:=jsonb_populate_record(null::offers,r->'offer');
 insert into games(title,slug,steam_app_id,itad_id,image_url,genres,match_key,edition,needs_review)
 values(g.title,g.slug,g.steam_app_id,g.itad_id,g.image_url,g.genres,g.match_key,g.edition,g.needs_review)
 on conflict(slug) do update set steam_app_id=coalesce(games.steam_app_id,excluded.steam_app_id),
 itad_id=coalesce(games.itad_id,excluded.itad_id),genres=excluded.genres returning id into gid;
 insert into offers(game_id,source,region,platform,external_id,deal_type,sale_price,normal_price,currency,discount_percent,store_url,starts_at,ends_at,last_seen_at)
 values(gid,feed,market,o.platform,o.external_id,o.deal_type,o.sale_price,o.normal_price,o.currency,o.discount_percent,o.store_url,o.starts_at,o.ends_at,stamp)
 on conflict(source,external_id,region) do update set sale_price=excluded.sale_price,normal_price=excluded.normal_price,discount_percent=excluded.discount_percent,
 starts_at=excluded.starts_at,ends_at=excluded.ends_at,store_url=excluded.store_url,last_seen_at=stamp,is_active=true
 where offers.game_id=excluded.game_id;
 if not found then raise exception 'Offer identity changed. Review mapping.'; end if;
 end loop;
end $$;
revoke execute on function publish_snapshot(text,text,timestamptz,jsonb) from public,anon,authenticated;
grant execute on function publish_snapshot(text,text,timestamptz,jsonb) to service_role;
commit;

-- Migration 004. Supabase Auth owns emails and identities. Keep only private app metadata here.
begin;
create table public.profiles(
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 last_login_at timestamptz, onboarded_at timestamptz
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public,anon,authenticated;
grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;
-- The signed-in owner can see their profile. Only the authenticated server callback writes it.
create policy profile_owner on public.profiles for select to authenticated using(auth.uid()=user_id);
insert into public.profiles(user_id,onboarded_at) select user_id,now() from public.user_settings;
commit;
