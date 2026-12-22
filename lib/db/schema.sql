create table scraper_runs(id bigint generated always as identity primary key, started_at timestamptz default now(), platform text,region text,success boolean,error text,duration_ms int,game_count int);
alter table scraper_runs enable row level security; -- service role only
