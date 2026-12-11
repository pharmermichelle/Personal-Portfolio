\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users (id uuid primary key, created_at timestamptz not null, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
create function auth.jwt() returns jsonb language sql stable as $$
  select jsonb_build_object('is_anonymous',current_setting('test.guest',true) = 'true')
$$;
\ir ../../tools/referrals/referral-review.sql
insert into auth.users values
 ('00000000-0000-0000-0000-000000000001', now()-interval '1 day', now()),
 ('00000000-0000-0000-0000-000000000002', now()-interval '1 hour', now()),
 ('00000000-0000-0000-0000-000000000003', now()-interval '2 days', now()),
 ('00000000-0000-0000-0000-000000000004', now()-interval '1 hour', null),
 ('00000000-0000-0000-0000-000000000005', now()-interval '1 hour', now());
insert into arcade_referral_private.invites values
 (repeat('a',64),'00000000-0000-0000-0000-000000000001',now()-interval '4 hours',now()+interval '1 day'),
 (repeat('b',64),'00000000-0000-0000-0000-000000000001',now()-interval '4 hours',now()-interval '30 minutes'),
 (repeat('c',64),'00000000-0000-0000-0000-000000000002',now()-interval '4 hours',now()+interval '1 day');
set role authenticated;
do $$
begin
  if has_schema_privilege(current_user,'arcade_referral_private','usage')
     or has_function_privilege('anon','public.arcade_referral_accept(text,boolean)','execute') then
    raise exception 'Private rows or guest RPC execution exposed';
  end if;
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
  if public.arcade_referral_accept(repeat('a',64),true) then raise exception 'Self-referral accepted'; end if;
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
  if public.arcade_referral_accept(repeat('a',64),true) then raise exception 'Existing account accepted'; end if;
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',true);
  if public.arcade_referral_accept(repeat('a',64),true) then raise exception 'Unconfirmed account accepted'; end if;
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',true);
  if public.arcade_referral_accept(repeat('b',64),true) then raise exception 'Expired referral accepted'; end if;
  perform set_config('test.guest','true',true);
  if public.arcade_referral_accept(repeat('a',64),true) then raise exception 'Anonymous session accepted'; end if;
  perform set_config('test.guest','false',true);
  if public.arcade_referral_accept(repeat('a',64),false) then raise exception 'Consent ignored'; end if;
  if not public.arcade_referral_accept(repeat('a',64),true) then raise exception 'Eligible attribution missing'; end if;
  if public.arcade_referral_accept(repeat('a',64),true)
     or public.arcade_referral_accept(repeat('c',64),true) then raise exception 'Duplicate attribution'; end if;
  if public.arcade_referral_private_count() <> 0 then raise exception 'Other account stats exposed'; end if;
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
  if public.arcade_referral_private_count() <> 1 then raise exception 'Owner stats unavailable'; end if;
end $$;
reset role;
set role service_role;
do $$
declare
  issuer uuid := '00000000-0000-0000-0000-000000000002';
  first_token text;
  second_token text;
begin
  if has_function_privilege('authenticated','public.arcade_referral_issue(uuid)','execute') then
    raise exception 'Browser role can issue arbitrary invites';
  end if;
  first_token := public.arcade_referral_issue(issuer);
  second_token := public.arcade_referral_issue(issuer);
  if first_token is null or second_token is null or first_token = second_token then
    raise exception 'Server tokens were not distinct';
  end if;
  if public.arcade_referral_issue(issuer) is null or public.arcade_referral_issue(issuer) is null
     or public.arcade_referral_issue(issuer) is not null then
    raise exception 'Issuer quota failed';
  end if;
end $$;
