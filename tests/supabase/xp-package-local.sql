\set ON_ERROR_STOP on
-- The first fixture applies the Inbox and Cake migrations in version order.
\ir ../inbox-cake-postgres-smoke.sql
reset role;
create table auth.users (id uuid primary key);
insert into auth.users values
  ('11111111-1111-4111-8111-111111111111'),
  ('22222222-2222-4222-8222-222222222222');
create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),
                  nullif(current_setting('test.user_id',true),''))::uuid
$$;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,
                  jsonb_build_object('is_anonymous',coalesce(nullif(current_setting('test.is_anonymous',true),'')::boolean,false)))
$$;

create temporary table initial_proof_ledger as select * from public.xp_ledger;
insert into public.game_xp_rules(game_id,enabled,verification_tier,base_xp,cap_xp)
values ('whack-a-bug',false,'pending_verifier',0,0);

\ir ../../supabase/migrations/20261210165412_whack_proof.sql
\ir whack-proof-local-behavior.sql

do $$
begin
  if exists (
    (select * from initial_proof_ledger except select * from public.xp_ledger where game_id <> 'whack-a-bug')
    union all
    (select * from public.xp_ledger where game_id <> 'whack-a-bug' except select * from initial_proof_ledger)
  ) then
    raise exception 'Whack migration or gameplay changed earlier proof ledger rows';
  end if;
end $$;

-- Exercise effective privileges after the entire ordered package is installed.
do $$
declare
  rpc regprocedure;
  private_table regclass;
  client_role name;
begin
  foreach rpc in array array[
    'public.retro_inbox_proof(uuid,integer,text)'::regprocedure,
    'public.retro_cake_proof(uuid,integer,text,integer)'::regprocedure,
    'public.retro_whack_proof(uuid,text,text)'::regprocedure
  ] loop
    if not has_function_privilege('authenticated', rpc, 'EXECUTE')
       or has_function_privilege('anon', rpc, 'EXECUTE') then
      raise exception 'Unexpected client RPC grants on %', rpc;
    end if;
  end loop;

  foreach private_table in array array[
    'retro_proof_private.inbox_runs'::regclass,
    'retro_proof_private.cake_runs'::regclass,
    'whack_proof_private.runs'::regclass,
    'whack_proof_private.hits'::regclass
  ] loop
    foreach client_role in array array['anon'::name, 'authenticated'::name] loop
      if has_table_privilege(client_role, private_table, 'SELECT,INSERT,UPDATE,DELETE')
         or has_any_column_privilege(client_role, private_table, 'SELECT,INSERT,UPDATE') then
        raise exception 'Unexpected direct access to % by %', private_table, client_role;
      end if;
    end loop;
  end loop;

  if exists (
    select 1 from pg_class
    where oid in ('whack_proof_private.runs'::regclass, 'whack_proof_private.hits'::regclass)
      and not relrowsecurity
  ) then
    raise exception 'Whack proof table RLS disabled';
  end if;

  if not exists (
    select 1
    from pg_index i
    where i.indrelid = 'public.xp_ledger'::regclass
      and i.indisunique and i.indisvalid and i.indimmediate
      and i.indpred is null and i.indnkeyatts = 3
      and array(
        select a.attname::text
        from unnest(i.indkey) with ordinality as key(attnum, position)
        join pg_attribute a on a.attrelid = i.indrelid and a.attnum = key.attnum
        where key.position <= i.indnkeyatts
        order by a.attname::text
      ) = array['source_key', 'source_ref', 'user_id']
  ) then
    raise exception 'Missing immediate unique XP ledger grant index';
  end if;
end $$;
