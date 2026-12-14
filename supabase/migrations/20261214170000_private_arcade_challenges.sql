-- Review only. Provision a dedicated non-owner pool login separately.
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
