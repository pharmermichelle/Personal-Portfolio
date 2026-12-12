\set ON_ERROR_STOP on
-- Run against a fresh disposable database.
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to authenticated;

\ir ../../supabase/migrations/20261117161255_create_portfolio_player_accounts_foundation.sql
\ir ../../supabase/migrations/20261117183623_retro_hub_phase1_client_privilege_hardening.sql

insert into auth.users values
  ('00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000002');
insert into public.game_scores (user_id, game_id, score, is_verified, created_at) values
  ('00000000-0000-0000-0000-000000000001', 'memory-match', 800, true, '2026-12-09 01:00:00+00'),
  ('00000000-0000-0000-0000-000000000001', 'memory-match', 900, true, '2026-12-09 02:00:00+00'),
  ('00000000-0000-0000-0000-000000000001', 'memory-match', 1000, false, '2026-12-09 03:00:00+00'),
  ('00000000-0000-0000-0000-000000000002', 'memory-match', 1200, true, '2026-12-09 04:00:00+00');
insert into public.game_saves (user_id, game_id, save_data) values
  ('00000000-0000-0000-0000-000000000001', 'memory-match', '{"progress": 4}'),
  ('00000000-0000-0000-0000-000000000002', 'memory-match', '{"progress": 7}');

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$
begin
  if (select array_agg(score order by score desc, created_at, id)
      from public.game_scores where game_id = 'memory-match' and is_verified)
      is distinct from array[900,800]::bigint[] then
    raise exception 'Account A must see only its verified history with the expected score ordering';
  end if;
  if exists (select 1 from public.game_scores where user_id = '00000000-0000-0000-0000-000000000002') then
    raise exception 'Account A can see account B score';
  end if;
  begin
    insert into public.game_scores (user_id,game_id,score,is_verified)
      values (auth.uid(),'memory-match',9999,true);
    raise exception 'Account A inserted a verified score';
  exception when insufficient_privilege then null;
  end;
  update public.game_saves set save_data = '{"progress":0}'
    where user_id = '00000000-0000-0000-0000-000000000002';
  if found then raise exception 'Account A overwrote account B save'; end if;
end $$;

set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$
begin
  if (select array_agg(score) from public.game_scores) is distinct from array[1200]::bigint[] then
    raise exception 'Account switch did not isolate account B';
  end if;
  if (select save_data from public.game_saves) is distinct from '{"progress":7}'::jsonb then
    raise exception 'Account B save changed';
  end if;
end $$;

reset request.jwt.claim.sub;
do $$
begin
  if exists (select 1 from public.game_scores) then
    raise exception 'Missing subject retained score access';
  end if;
end $$;
reset role;
set role anon;
do $$
begin
  begin
    perform 1 from public.game_scores;
    raise exception 'Guest can read private scores';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
