-- Disposable PostgreSQL only. Mock Supabase auth for contract smoke tests.
create role authenticated nologin;
create role anon nologin;
create schema auth;
grant usage on schema auth to authenticated;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.user_id',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('is_anonymous',coalesce(nullif(current_setting('test.is_anonymous',true),'')::boolean,false)) $$;
create table public.xp_ledger (
 id uuid primary key default gen_random_uuid(),user_id uuid not null,game_id text not null,
 source_key text not null,source_ref text not null,amount int not null,rule_version int not null,
 created_at timestamptz default now(),unique(user_id,source_key,source_ref)
);
-- Minimal production-shaped reward rule fixture. These rows exist only in disposable CI.
create table public.game_xp_rules (
 game_id text primary key, reward_type text not null default 'daily_completion',
 base_xp int not null, step_xp int not null default 0, cap_xp int not null,
 min_seconds int not null default 0, enabled boolean not null,
 verification_tier text not null
);
insert into public.game_xp_rules(game_id,base_xp,cap_xp,enabled,verification_tier)
 values ('inbox-hero',10,10,true,'verified'),('lemon-pound-cake',12,12,true,'verified');
\ir ../supabase/migrations/20261209010000_inbox_proof.sql
\ir ../supabase/migrations/20261209020000_cake_proof.sql
set role authenticated;
set test.user_id='00000000-0000-4000-8000-000000000001';
do $$
declare r jsonb;
begin
 r:=public.retro_inbox_proof('11111111-1111-4111-8111-111111111111',0,null);
 if r->>'status'<>'ready' then raise exception 'Inbox start failed: %',r; end if;
 r:=public.retro_inbox_proof('11111111-1111-4111-8111-111111111111',2,'approve');
 if r->>'status'<>'sequence_error' then raise exception 'Inbox out-of-order accepted: %',r; end if;
 r:=public.retro_cake_proof('22222222-2222-4222-8222-222222222222',0,'start',0);
 if r->>'status'<>'ready' then raise exception 'Cake start failed: %',r; end if;
 r:=public.retro_cake_proof('22222222-2222-4222-8222-222222222222',1,'buy',1);
 if r->>'status'<>'insufficient_points' then raise exception 'Free Cake upgrade: %',r; end if;
 r:=public.retro_cake_proof('22222222-2222-4222-8222-222222222222',1,'spawn',0);
 if r->>'status'<>'played' then raise exception 'Cake spawn failed: %',r; end if;
 r:=public.retro_cake_proof('22222222-2222-4222-8222-222222222222',1,'spawn',0);
 if r->>'status'<>'played' then raise exception 'Cake replay failed: %',r; end if;
end $$;
set test.user_id='00000000-0000-4000-8000-000000000002';
do $$
begin
 begin
  perform public.retro_inbox_proof('11111111-1111-4111-8111-111111111111',0,null);
  raise exception 'Cross-user Inbox access accepted';
 exception when insufficient_privilege or invalid_authorization_specification then null; end;
 begin
  perform public.retro_cake_proof('22222222-2222-4222-8222-222222222222',0,'start',0);
  raise exception 'Cross-user Cake access accepted';
 exception when insufficient_privilege or invalid_authorization_specification then null; end;
end $$;
set test.is_anonymous='true';
do $$
begin
 begin
  perform public.retro_cake_proof('33333333-3333-4333-8333-333333333333',0,'start',0);
  raise exception 'Anonymous account accepted';
 exception when insufficient_privilege or invalid_authorization_specification then null; end;
end $$;
reset role;
select 'proof migration smoke tests passed' as result;

reset test.is_anonymous;
-- Complete a ten-turn Inbox run by looking up the private test fixture's server-selected items.
reset role;
set test.user_id='00000000-0000-4000-8000-000000000001';
do $$
declare rid uuid:='44444444-4444-4444-8444-444444444444'; receipt jsonb; labels text[]:=array['approve','delete','moderate']; item int; act text; i int;
begin
 receipt:=public.retro_inbox_proof(rid,0,null);
 update retro_proof_private.inbox_runs set started_at=clock_timestamp()-interval '20 seconds' where run_id=rid;
 for i in 1..10 loop
  item:=(receipt->>'item')::int;
  act:=case when item<12 then 'approve' when item<23 then 'delete' else 'moderate' end;
  receipt:=public.retro_inbox_proof(rid,i,act);
  if (receipt->>'correct')::int<>i then raise exception 'Inbox score incorrect at %: %',i,receipt; end if;
 end loop;
 if receipt->>'status'<>'complete' or (receipt->>'awarded_xp')::int<>10 then raise exception 'Inbox completion failed: %',receipt; end if;
 if (select count(*) from public.xp_ledger where user_id=current_setting('test.user_id')::uuid and game_id='inbox-hero')<>1 then raise exception 'Inbox award ledger incorrect'; end if;
 update retro_proof_private.inbox_runs set play_day=play_day-1 where run_id=rid;
 if public.retro_inbox_proof(rid,0,null)->>'status' is distinct from 'day_changed' then raise exception 'Inbox stale start reopened'; end if;
 receipt:=public.retro_inbox_proof(rid,10,act);
 if (receipt->>'status')<>'complete' or (receipt->>'awarded_xp')::int<>10 then raise exception 'Inbox rollover replay not idempotent'; end if;
end $$;
-- A second completed run on the same UTC day cannot mint another award.
do $$
declare rid uuid:='55555555-5555-4555-8555-555555555555'; receipt jsonb; item int; act text; i int;
begin
 receipt:=public.retro_inbox_proof(rid,0,null);
 update retro_proof_private.inbox_runs set started_at=clock_timestamp()-interval '20 seconds' where run_id=rid;
 for i in 1..10 loop
  item:=(receipt->>'item')::int;
  act:=case when item<12 then 'approve' when item<23 then 'delete' else 'moderate' end;
  receipt:=public.retro_inbox_proof(rid,i,act);
 end loop;
 if (receipt->>'awarded_xp')::int<>0 then raise exception 'Inbox duplicate daily XP awarded: %',receipt; end if;
end $$;
-- Simulate earned Cake points via fixture, but verify all nine purchases and the daily ledger through the real RPC.
do $$
declare rid uuid:='66666666-6666-4666-8666-666666666666'; receipt jsonb; target int; category int; level int;
begin
 receipt:=public.retro_cake_proof(rid,0,'start',0);
 update retro_proof_private.cake_runs set points=200,started_at=clock_timestamp()-interval '60 seconds' where run_id=rid;
 for target in 1..9 loop
  category:=((target-1)/3)+1;level:=((target-1)%3)+1;
  receipt:=public.retro_cake_proof(rid,target,'buy',target);
  if receipt->>'status' not in ('played','complete') then raise exception 'Cake purchase failed at %: %',target,receipt; end if;
 end loop;
 if receipt->>'status'<>'complete' or (receipt->>'awarded_xp')::int<>12 then raise exception 'Cake completion XP failed: %',receipt; end if;
 update retro_proof_private.cake_runs set play_day=play_day-1 where run_id=rid;
 if public.retro_cake_proof(rid,9,'buy',9) is distinct from receipt then raise exception 'Cake rollover replay changed receipt'; end if;
 if public.retro_cake_proof(rid,0,'start',0)->>'status' is distinct from 'day_changed' then raise exception 'Cake stale start reopened'; end if;
 if (select count(*) from public.xp_ledger where game_id='lemon-pound-cake' and user_id=current_setting('test.user_id')::uuid)<>1 then raise exception 'Cake ledger incorrect'; end if;
end $$;
select 'extended proof award and daily dedup tests passed' as result;

-- Earn every point through real spawn/tap/resolve RPCs. Only the private test
-- clock is advanced to keep CI fast; no points or upgrades are injected.
-- A separate fixture account completes twice to verify the UTC daily limit.
set test.user_id='00000000-0000-4000-8000-000000000003';
do $$
declare
 rid uuid; receipt jsonb; replay jsonb; spawn_receipt jsonb;
 seq int; earned int; next_upgrade int; cost int; passer int;
 run_number int; cycles int; interaction text; sheriff_count int;
begin
 for run_number in 1..2 loop
  rid:=gen_random_uuid(); seq:=0; earned:=0; next_upgrade:=1;
  cycles:=0; sheriff_count:=0;
  perform setseed(0.42);
  receipt:=public.retro_cake_proof(rid,seq,'start',0);
  if receipt->>'status' is distinct from 'ready' then raise exception 'Timed Cake start: %',receipt; end if;
  update retro_proof_private.cake_runs set started_at=clock_timestamp()-interval '31 seconds' where run_id=rid;
  while next_upgrade<=9 loop
   cost:=case ((next_upgrade-1)%3)+1 when 1 then 5 when 2 then 15 else 30 end;
   if earned>=cost then
    seq:=seq+1;
    receipt:=public.retro_cake_proof(rid,seq,'buy',next_upgrade);
    if receipt->>'status' is distinct from (case when next_upgrade=9 then 'complete' else 'played' end)
      or (receipt->>'points')::int is distinct from earned-cost
    then raise exception 'Earned Cake purchase %: %',next_upgrade,receipt; end if;
    earned:=(receipt->>'points')::int;
    replay:=public.retro_cake_proof(rid,seq,'buy',next_upgrade);
    if replay is distinct from receipt then raise exception 'Cake purchase receipt changed on retry: %, %',receipt,replay; end if;
    next_upgrade:=next_upgrade+1;
    continue;
   end if;
   cycles:=cycles+1;
   if cycles>900 then raise exception 'Cake passer loop exceeded bounded test budget'; end if;
   seq:=seq+1;
   spawn_receipt:=public.retro_cake_proof(rid,seq,'spawn',0);
   if spawn_receipt->>'status' is distinct from 'played' then raise exception 'Timed Cake spawn: %',spawn_receipt; end if;
   passer:=(spawn_receipt->>'passer')::int;
   if passer is distinct from cycles or (spawn_receipt->>'points')::int is distinct from earned
     or (spawn_receipt->>'resolve_at')::timestamptz-(spawn_receipt->>'server_now')::timestamptz is distinct from interval '4 seconds'
     or (spawn_receipt->>'next_spawn')::timestamptz-(spawn_receipt->>'server_now')::timestamptz is distinct from interval '4.2 seconds'
   then raise exception 'Cake spawn contract: %',spawn_receipt; end if;
   replay:=public.retro_cake_proof(rid,seq,'spawn',0);
   if replay is distinct from spawn_receipt then raise exception 'Cake spawn retry changed receipt'; end if;
   if cycles=1 then
    replay:=public.retro_cake_proof(rid,seq+1,'spawn',0);
    if replay->>'status' is distinct from 'passer_pending' then raise exception 'Pending passer bypass: %',replay; end if;
    replay:=public.retro_cake_proof(rid,seq+1,'resolve',passer+1);
    if replay->>'status' is distinct from 'invalid_passer' then raise exception 'Forged passer accepted: %',replay; end if;
    replay:=public.retro_cake_proof(rid,seq+1,'resolve',passer);
    if replay->>'status' is distinct from 'too_soon' then raise exception 'Early resolve accepted: %',replay; end if;
   end if;
   if (spawn_receipt->>'sheriff')::boolean then
    sheriff_count:=sheriff_count+1; interaction:='tap';
   else
    interaction:='resolve';
    update retro_proof_private.cake_runs set resolve_at=clock_timestamp()-interval '1 millisecond' where run_id=rid;
   end if;
   seq:=seq+1;
   receipt:=public.retro_cake_proof(rid,seq,interaction,passer);
   if receipt->>'status' is distinct from 'played' or
     ((receipt->>'points')::int-earned) not between 0 and 2 or
     (interaction='tap' and (receipt->>'points')::int is distinct from earned+2)
   then raise exception 'Timed Cake interaction: %',receipt; end if;
   earned:=(receipt->>'points')::int;
   replay:=public.retro_cake_proof(rid,seq,interaction,passer);
   if replay is distinct from receipt then raise exception 'Cake interaction retry changed receipt'; end if;
   if cycles=1 then
    replay:=public.retro_cake_proof(rid,seq+1,'spawn',0);
    if replay->>'status' is distinct from 'spawn_too_soon' then raise exception 'Spawn cooldown bypass: %',replay; end if;
   end if;
   update retro_proof_private.cake_runs set next_spawn=clock_timestamp()-interval '1 millisecond' where run_id=rid;
  end loop;
  if sheriff_count=0 or (receipt->>'awarded_xp')::int is distinct from (case run_number when 1 then 12 else 0 end)
  then raise exception 'Timed Cake completion/daily dedup: %',receipt; end if;
  replay:=public.retro_cake_proof(rid,seq+1,'spawn',0);
  if replay->>'status' is distinct from 'sequence_error' then raise exception 'Finished Cake accepted unrelated request: %',replay; end if;
 end loop;
 if (select count(*) from public.xp_ledger where game_id='lemon-pound-cake' and user_id=current_setting('test.user_id')::uuid)<>1
 or (select sum(amount) from public.xp_ledger where game_id='lemon-pound-cake' and user_id=current_setting('test.user_id')::uuid)<>12
 then raise exception 'Timed Cake duplicate or missing ledger XP'; end if;
end $$;
select 'Cake earned-point passer loop and terminal receipt replay passed' as result;

-- Every condition is exercised with an independent account so daily dedup
-- cannot conceal a bad award. Only disposable fixture state is changed.
do $$
declare
 mode text; uid uuid; inbox_id uuid; cake_id uuid; receipt jsonb;
 inbox_final jsonb; cake_final jsonb; i int; item int; act text;
 expected_inbox int; expected_cake int; ledger_count int;
begin
 foreach mode in array array['missing','disabled','pending','zero_base','zero_cap','capped','above_hard_limit'] loop
  uid:=gen_random_uuid(); inbox_id:=gen_random_uuid(); cake_id:=gen_random_uuid();
  perform set_config('test.user_id',uid::text,false);
  delete from public.game_xp_rules where game_id in ('inbox-hero','lemon-pound-cake');
  if mode<>'missing' then
   insert into public.game_xp_rules(game_id,base_xp,cap_xp,enabled,verification_tier)
   values
    ('inbox-hero',case mode when 'zero_base' then 0 when 'above_hard_limit' then 99 else 10 end,
      case mode when 'zero_cap' then 0 when 'capped' then 3 when 'above_hard_limit' then 99 else 10 end,
      mode<>'disabled',case mode when 'pending' then 'pending_verifier' else 'verified' end),
    ('lemon-pound-cake',case mode when 'zero_base' then 0 when 'above_hard_limit' then 99 else 12 end,
      case mode when 'zero_cap' then 0 when 'capped' then 4 when 'above_hard_limit' then 99 else 12 end,
      mode<>'disabled',case mode when 'pending' then 'pending_verifier' else 'verified' end);
  end if;
  expected_inbox:=case mode when 'capped' then 3 when 'above_hard_limit' then 10 else 0 end;
  expected_cake:=case mode when 'capped' then 4 when 'above_hard_limit' then 12 else 0 end;
  receipt:=public.retro_inbox_proof(inbox_id,0,null);
  if receipt->>'status' is distinct from 'ready' then raise exception 'Rule test Inbox start %: %',mode,receipt; end if;
  update retro_proof_private.inbox_runs set started_at=clock_timestamp()-interval '20 seconds' where run_id=inbox_id;
  for i in 1..10 loop
   item:=(receipt->>'item')::int;
   act:=case when item<12 then 'approve' when item<23 then 'delete' else 'moderate' end;
   receipt:=public.retro_inbox_proof(inbox_id,i,act);
  end loop;
  inbox_final:=receipt;
  if receipt->>'status' is distinct from 'complete' or (receipt->>'awarded_xp')::int is distinct from expected_inbox
  then raise exception 'Rule test Inbox %: expected %, got %',mode,expected_inbox,receipt; end if;
  receipt:=public.retro_cake_proof(cake_id,0,'start',0);
  if receipt->>'status' is distinct from 'ready' then raise exception 'Rule test Cake start %: %',mode,receipt; end if;
  -- Fixture funds isolate rule gating. Earlier earned-point test covers gameplay.
  update retro_proof_private.cake_runs set points=200,started_at=clock_timestamp()-interval '60 seconds' where run_id=cake_id;
  for i in 1..9 loop
   receipt:=public.retro_cake_proof(cake_id,i,'buy',i);
   if receipt->>'status' is distinct from (case when i=9 then 'complete' else 'played' end)
   then raise exception 'Rule test Cake purchase %, %: %',mode,i,receipt; end if;
  end loop;
  cake_final:=receipt;
  if (receipt->>'awarded_xp')::int is distinct from expected_cake
  then raise exception 'Rule test Cake %: expected %, got %',mode,expected_cake,receipt; end if;
  select count(*) into ledger_count from public.xp_ledger where user_id=uid;
  if ledger_count is distinct from (case when expected_inbox>0 then 2 else 0 end)
     or (select coalesce(sum(amount),0) from public.xp_ledger where user_id=uid and game_id='inbox-hero') is distinct from expected_inbox::bigint
     or (select coalesce(sum(amount),0) from public.xp_ledger where user_id=uid and game_id='lemon-pound-cake') is distinct from expected_cake::bigint
  then raise exception 'Rule test ledger mismatch %',mode; end if;
  -- Enabling a rule later must not retroactively award an already terminal run.
  insert into public.game_xp_rules(game_id,base_xp,cap_xp,enabled,verification_tier)
   values ('inbox-hero',10,10,true,'verified'),('lemon-pound-cake',12,12,true,'verified')
   on conflict(game_id) do update set base_xp=excluded.base_xp,cap_xp=excluded.cap_xp,enabled=true,verification_tier='verified';
  if public.retro_inbox_proof(inbox_id,10,act) is distinct from inbox_final
     or public.retro_cake_proof(cake_id,9,'buy',9) is distinct from cake_final
     or (select count(*) from public.xp_ledger where user_id=uid) is distinct from ledger_count::bigint
  then raise exception 'Rule test terminal retry changed receipt or ledger %',mode; end if;
 end loop;
end $$;
select 'Missing, disabled, pending, zero and capped reward rules; terminal replay passed' as result;
