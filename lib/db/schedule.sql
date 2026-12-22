-- After verifying your production domain, save fga_origin (https, no trailing slash)
-- and fga_cron (matching CRON_SECRET) in Supabase Vault. Never paste secrets into SQL.
begin;
create extension if not exists pg_cron;
create extension if not exists pg_net;
do $$
begin
 if not exists(select 1 from vault.decrypted_secrets where name='fga_origin' and decrypted_secret ~ '^https://[A-Za-z0-9.-]+$')
 or not exists(select 1 from vault.decrypted_secrets where name='fga_cron' and length(decrypted_secret)>=32)
 then raise exception 'Check fga_origin and fga_cron in Vault'; end if;
end $$;
select cron.schedule('freegamealert-'||job, cadence, format($job$
 select net.http_get(
 url := (select decrypted_secret from vault.decrypted_secrets where name='fga_origin') || %L,
 headers := jsonb_build_object('Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='fga_cron')),
 timeout_milliseconds := 90000);
$job$, '/api/cron/'||job)) from (values
 ('sync-free','0 * * * *'),('sync-deals','10 */4 * * *'),('price-alerts','30 */4 * * *')
) as jobs(job,cadence);
commit;