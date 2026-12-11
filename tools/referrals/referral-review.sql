-- Disposable staging review. No production deployment or reward writes.
create schema arcade_referral_private;
revoke all on schema arcade_referral_private from public, anon, authenticated, service_role;

create table arcade_referral_private.invites (
  token_digest text primary key check (token_digest ~ '^[a-f0-9]{64}$'),
  issuer uuid not null references auth.users(id) on delete cascade,
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null,
  check (expires_at > issued_at and expires_at <= issued_at + interval '7 days')
);
create table arcade_referral_private.attributions (
  invitee uuid primary key references auth.users(id) on delete cascade,
  token_digest text not null references arcade_referral_private.invites on delete cascade,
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
    where invite.token_digest = arcade_referral_accept.token_digest
      and invite.issuer <> subject
      and invite.expires_at > now()
      and account.created_at >= invite.issued_at
      and account.email_confirmed_at is not null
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
begin
  if issuer_id is null or not exists (
    select 1 from auth.users where id = issuer_id and email_confirmed_at is not null
  ) then
    return null;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('arcade-referral:' || issuer_id::text, 0));
  if (select count(*) from arcade_referral_private.invites
      where issuer = issuer_id and issued_at > now() - interval '1 day') >= 5 then
    return null;
  end if;
  token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into arcade_referral_private.invites (token_digest, issuer, expires_at)
  values (encode(sha256(convert_to(token,'UTF8')),'hex'), issuer_id, now() + interval '7 days');
  return token;
end
$$;
revoke execute on function public.arcade_referral_issue(uuid) from public, anon, authenticated;
grant execute on function public.arcade_referral_issue(uuid) to service_role;
