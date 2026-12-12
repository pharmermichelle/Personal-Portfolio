-- Isolated review artifact. No deployment or public scoreboard wiring.
create schema verified_attempt_private;
revoke all on schema verified_attempt_private from public, anon, authenticated, service_role;

create table verified_attempt_private.ttt_state (
  singleton boolean primary key default true check (singleton),
  revision bigint not null default 0 check (revision >= 0),
  payload text not null check (octet_length(payload) <= 16777216)
);
alter table verified_attempt_private.ttt_state enable row level security;
revoke all on table verified_attempt_private.ttt_state from public, anon, authenticated, service_role;
insert into verified_attempt_private.ttt_state (payload)
values ('{"attempts":[],"starts":[],"usedNonces":[],"latestTime":-1}');

create function public.ttt_attempt_read()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('revision', revision::text, 'payload', payload)
  from verified_attempt_private.ttt_state where singleton
$$;

create function public.ttt_attempt_commit(expected_revision text, next_payload text)
returns boolean language sql volatile security definer set search_path = ''
as $$
  with changed as (
    update verified_attempt_private.ttt_state
    set revision = revision + 1, payload = next_payload
    where singleton and revision::text = expected_revision
    returning 1
  )
  select exists(select 1 from changed)
$$;
revoke execute on function public.ttt_attempt_read(), public.ttt_attempt_commit(text,text)
  from public, anon, authenticated;
grant execute on function public.ttt_attempt_read(), public.ttt_attempt_commit(text,text) to service_role;
