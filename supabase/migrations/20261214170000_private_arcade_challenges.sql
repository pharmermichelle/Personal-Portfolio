-- Review only. Provision a dedicated non-owner pool login separately.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema arcade_verify;
revoke all on schema arcade_verify from public, anon, authenticated;
create role arcade_verify_worker nologin;
grant usage on schema arcade_verify to arcade_verify_worker;

create table arcade_verify.active (
  owner uuid references auth.users(id) on delete cascade,
  game text not null,
  challenge uuid not null unique,
  started timestamptz not null,
  sequence integer not null check (sequence between 0 and 4096),
  state jsonb not null check (pg_column_size(state)<32768),
  request jsonb not null,
  response jsonb not null,
  primary key(owner,game)
);
create table arcade_verify.results (
  id uuid primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  game text not null,
  category text not null,
  version integer not null default 1,
  score integer not null check (score>=0),
  outcome jsonb not null,
  completed boolean not null default true check (completed),
  verified_at timestamptz not null default clock_timestamp()
);
create index verified_personal_best on arcade_verify.results(owner,game,score desc);
create table arcade_verify.budget (
  owner uuid primary key references auth.users(id) on delete cascade,
  since timestamptz not null,
  starts integer not null,
  actions integer not null
);
revoke all on all tables in schema arcade_verify from public, anon, authenticated;
grant select,insert,update on arcade_verify.active,arcade_verify.budget to arcade_verify_worker;
grant select,insert on arcade_verify.results to arcade_verify_worker;

-- Custom settings alone are writable by the pool login. Authenticate the
-- owner AND the current full transaction ID with a separate Edge-only key.
create role arcade_verify_guard nologin noinherit;
create table arcade_verify.binding (
  singleton boolean primary key default true check(singleton),
  secret text not null check(secret ~ '^[a-f0-9]{64}$'),
  enabled boolean not null default false
);
alter table arcade_verify.binding enable row level security;
alter table arcade_verify.binding force row level security;
revoke all on arcade_verify.binding from public,anon,authenticated,arcade_verify_worker;
create policy manage_binding on arcade_verify.binding to current_user using (true);
create policy guard_read on arcade_verify.binding for select to arcade_verify_guard using (true);
grant usage on schema arcade_verify,extensions to arcade_verify_guard;
grant select on arcade_verify.binding to arcade_verify_guard;
grant execute on function extensions.hmac(text,text,text) to arcade_verify_guard;

-- Static, zero-argument predicate. The guard has no access to game records.
create function arcade_verify.bound_owner() returns uuid
language sql stable security definer set search_path=pg_catalog,pg_temp
as $guard$
  select nullif(current_setting('arcade_verify.owner',true),'')::uuid
  from arcade_verify.binding
  where enabled and current_setting('arcade_verify.proof',true) =
    encode(extensions.hmac('v1:' || current_setting('arcade_verify.owner',true)
      || ':' || pg_current_xact_id()::text,secret,'sha256'),'hex')
$guard$;
revoke all on function arcade_verify.bound_owner() from public,anon,authenticated;
grant execute on function arcade_verify.bound_owner() to arcade_verify_worker;
grant arcade_verify_guard to current_user;
grant create on schema arcade_verify to arcade_verify_guard;
alter function arcade_verify.bound_owner() owner to arcade_verify_guard;
revoke create on schema arcade_verify from arcade_verify_guard;
revoke arcade_verify_guard from current_user;

alter table arcade_verify.active enable row level security;
alter table arcade_verify.active force row level security;
alter table arcade_verify.results enable row level security;
alter table arcade_verify.results force row level security;
alter table arcade_verify.budget enable row level security;
alter table arcade_verify.budget force row level security;
create policy worker_active on arcade_verify.active to arcade_verify_worker
  using (owner=(select arcade_verify.bound_owner()));
create policy worker_results on arcade_verify.results to arcade_verify_worker
  using (owner=(select arcade_verify.bound_owner()));
create policy worker_budget on arcade_verify.budget to arcade_verify_worker
  using (owner=(select arcade_verify.bound_owner()));
