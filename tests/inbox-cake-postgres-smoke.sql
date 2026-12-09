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
 receipt:=public.retro_inbox_proof(rid,10,act);
 if (receipt->>'status')<>'complete' then raise exception 'Inbox replay not idempotent'; end if;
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
 if (select count(*) from public.xp_ledger where game_id='lemon-pound-cake' and user_id=current_setting('test.user_id')::uuid)<>1 then raise exception 'Cake ledger incorrect'; end if;
end $$;
select 'extended proof award and daily dedup tests passed' as result;
