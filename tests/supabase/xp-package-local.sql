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
