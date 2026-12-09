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
