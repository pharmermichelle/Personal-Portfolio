-- Disposable staging review. No production deployment or reward writes.
create schema arcade_referral_private;
revoke all on schema arcade_referral_private from public, anon, authenticated, service_role;

create table arcade_referral_private.policy (
  singleton boolean primary key default true check (singleton),
  expiry interval not null check (expiry > interval '0' and expiry <= interval '7 days'),
  retention interval not null check (retention >= expiry and retention <= interval '90 days'),
  issuance_limit integer not null check (issuance_limit between 1 and 20),
  require_confirmed_email boolean not null,
  require_new_account boolean not null,
  rewards_enabled boolean not null default false,
  reward_amount integer not null default 0 check (reward_amount between 0 and 100)
);
alter table arcade_referral_private.policy enable row level security;
insert into arcade_referral_private.policy
  (expiry, retention, issuance_limit, require_confirmed_email, require_new_account)
values (interval '7 days', interval '30 days', 5, true, true);

create table arcade_referral_private.invites (
  token_digest text primary key check (token_digest ~ '^[a-f0-9]{64}$'),
  issuer uuid not null references auth.users(id) on delete cascade,
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null,
  check (expires_at > issued_at and expires_at <= issued_at + interval '7 days')
);
create table arcade_referral_private.attributions (
  invitee uuid primary key references auth.users(id) on delete cascade,
  token_digest text references arcade_referral_private.invites on delete set null,
  consented_at timestamptz not null default now()
);
alter table arcade_referral_private.invites enable row level security;
alter table arcade_referral_private.attributions enable row level security;
revoke all on all tables in schema arcade_referral_private from public, anon, authenticated, service_role;

create function public.arcade_referral_accept(token_digest text, consent boolean)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  subject uuid := auth.uid();
begin
  if subject is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)
     or consent is distinct from true or token_digest !~ '^[a-f0-9]{64}$' then
    return false;
  end if;
  insert into arcade_referral_private.attributions (invitee, token_digest)
    select subject, invite.token_digest
    from arcade_referral_private.invites invite
    join auth.users account on account.id = subject
    cross join arcade_referral_private.policy policy
    where invite.token_digest = arcade_referral_accept.token_digest
      and invite.issuer <> subject
      and invite.expires_at > now()
      and (not policy.require_new_account or account.created_at >= invite.issued_at)
      and (not policy.require_confirmed_email or account.email_confirmed_at is not null)
    on conflict (invitee) do nothing;
  return found;
end
$$;

create function public.arcade_referral_private_count()
returns bigint
language sql stable security definer set search_path = ''
as $$
  select count(*)
  from arcade_referral_private.attributions attribution
  join arcade_referral_private.invites invite using (token_digest)
  where invite.issuer = auth.uid()
    and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false)
$$;

revoke execute on function public.arcade_referral_accept(text,boolean), public.arcade_referral_private_count()
  from public, anon;
grant execute on function public.arcade_referral_accept(text,boolean), public.arcade_referral_private_count()
  to authenticated;

create function public.arcade_referral_issue(issuer_id uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  token text;
  config arcade_referral_private.policy%rowtype;
begin
  if issuer_id is null or not exists (
    select 1 from auth.users where id = issuer_id and email_confirmed_at is not null
  ) then
    return null;
  end if;
  select * into strict config from arcade_referral_private.policy;
  perform pg_advisory_xact_lock(hashtextextended('arcade-referral:' || issuer_id::text, 0));
  if (select count(*) from arcade_referral_private.invites
      where issuer = issuer_id and issued_at > now() - interval '1 day') >= config.issuance_limit then
    return null;
  end if;
  token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into arcade_referral_private.invites (token_digest, issuer, expires_at)
  values (encode(sha256(convert_to(token,'UTF8')),'hex'), issuer_id, now() + config.expiry);
  return token;
end
$$;
revoke execute on function public.arcade_referral_issue(uuid) from public, anon, authenticated;
grant execute on function public.arcade_referral_issue(uuid) to service_role;

-- Unlink the referral on withdrawal while retaining a spent claim for this account.
create function public.arcade_referral_withdraw()
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then
    return false;
  end if;
  update arcade_referral_private.attributions set token_digest=null
    where invitee=auth.uid() and token_digest is not null;
  return found;
end
$$;

-- Trusted maintenance removes old invitations and unlinks them through the FK.
create function public.arcade_referral_prune()
returns bigint
language sql volatile security definer set search_path = ''
as $$
  with expired as (
    delete from arcade_referral_private.invites
    using arcade_referral_private.policy policy
    where issued_at <= now() - policy.retention and expires_at <= now()
    returning 1
  )
  select count(*) from expired
$$;

revoke execute on function public.arcade_referral_withdraw(), public.arcade_referral_prune()
  from public, anon, authenticated;
grant execute on function public.arcade_referral_withdraw() to authenticated;
grant execute on function public.arcade_referral_prune() to service_role;
