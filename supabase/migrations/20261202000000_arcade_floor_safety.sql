-- Depends on floor presence and friends. Does not enable the beta or invite anyone.
begin;
set local lock_timeout='5s';

-- Existing blocks receive fresh opaque references. Neither party's ID leaves SQL.
alter table floor_private.blocks add column block_token uuid not null default gen_random_uuid() unique;

create table floor_private.reports (
  ticket uuid primary key default gen_random_uuid(),
  reporter uuid references auth.users(id) on delete set null,
  subject uuid references auth.users(id) on delete set null,
  reason text not null check (reason in ('username','harassment','impersonation','spam','exploit')),
  submitted timestamptz not null default clock_timestamp(),
  resolution text check (resolution in ('dismiss','resolve','revoke')),
  resolved timestamptz,
  investigation_ref text check (investigation_ref ~ '^[A-Za-z0-9_-]{1,64}$'),
  check (subject <> reporter),
  check ((resolution is null) = (resolved is null))
);
create index floor_report_window on floor_private.reports(reporter,submitted);
alter table floor_private.reports enable row level security;
revoke all on floor_private.reports from public, anon, authenticated, service_role;

-- Daily owner-only housekeeping. Never remove open cases or a documented hold.
create function floor_private.purge_resolved_reports() returns void
language sql security invoker set search_path='' as $$
  delete from floor_private.reports
    where resolved <= now() - interval '90 days' and investigation_ref is null
$$;
revoke all on function floor_private.purge_resolved_reports() from public, anon, authenticated, service_role;
do $$
begin
  if to_regprocedure('cron.schedule(text,text,text)') is null then
    create extension if not exists pg_cron;
  end if;
end $$;
select cron.schedule('arcade-floor-report-retention','17 3 * * *',
  'select floor_private.purge_resolved_reports()');

-- The review queue omits reporter identity and account IDs, even for the owner.
create view floor_private.report_queue with (security_invoker=true) as
select r.ticket, r.submitted, r.reason, p.username as reported_player,
       (b.account is not null) as still_invited
from floor_private.reports r
left join public.profiles p on p.id=r.subject
left join floor_private.beta b on b.account=r.subject
where r.resolved is null;
revoke all on floor_private.report_queue from public, anon, authenticated, service_role;

-- Only the database owner runs this from the SQL Editor. No browser admin API.
create function floor_private.resolve_report(case_id uuid, decision text)
returns void language plpgsql security invoker set search_path='' as $$
declare
  reported uuid;
begin
  if decision is null or decision not in ('dismiss','resolve','revoke')
    then raise exception 'Invalid decision'; end if;
  perform pg_advisory_xact_lock(6113000);
  update floor_private.reports set resolution=decision,resolved=clock_timestamp()
    where ticket=case_id and resolved is null returning subject into reported;
  if not found then raise exception 'No open report'; end if;
  if decision='revoke' then
    -- The existing foreign key removes the subject's lease immediately.
    delete from floor_private.beta where account=reported;
  end if;
end $$;
revoke all on function floor_private.resolve_report(uuid,text) from public, anon, authenticated, service_role;

create function public.arcade_safety(tab_id uuid, operation text,
  target_token uuid default null, reason_code text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  other uuid;
  cutoff timestamptz;
begin
  if not public.arcade_floor_eligible() or operation is null
    or operation not in ('blocked','unblock','report')
  then raise exception 'Unavailable'; end if;

  -- Serialize with friend changes, blocking and concurrent report submissions.
  perform pg_advisory_xact_lock(6113000);
  perform 1 from floor_private.settings where enabled for share;
  if not found then raise exception 'Unavailable'; end if;
  perform 1 from floor_private.players where owner=me and tab=tab_id
    and seen>clock_timestamp()-interval '20 seconds' for share;
  if not found then raise exception 'Unavailable'; end if;

  if operation='report' then
    if reason_code is null or reason_code not in ('username','harassment','impersonation','spam','exploit')
    then raise exception 'Unavailable'; end if;
    -- Only visible peers, the caller's own connections, or their own blocks.
    select candidate into other from (
      select v.owner as candidate from floor_private.visible v
      where v.handle=target_token and not exists (
        select from floor_private.blocks b where (b.owner=me and b.target=v.owner)
          or (b.owner=v.owner and b.target=me))
      union all
      select case when c.sender=me then c.recipient else c.sender end
        from floor_private.connections c where c.token=target_token and me in (c.sender,c.recipient)
      union all
      select b.target from floor_private.blocks b where b.owner=me and b.block_token=target_token
    ) candidates;
    if other is null or other=me then raise exception 'Unavailable'; end if;
    cutoff := clock_timestamp()-interval '1 hour';
    if (select count(*) from floor_private.reports where reporter=me and submitted>cutoff)>=3
       or exists(select from floor_private.reports where reporter=me and subject=other
                 and reason=reason_code and submitted>cutoff)
    then raise exception 'Report limit'; end if;
    insert into floor_private.reports(reporter,subject,reason) values(me,other,reason_code);
    -- No notification, case identifier or report status is returned.
    return '{}'::jsonb;
  end if;

  if operation='unblock' then
    delete from floor_private.blocks where owner=me and block_token=target_token;
    if not found then raise exception 'Unavailable'; end if;
    -- The Phase 2 block trigger already deleted any former connection.
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'token',b.block_token,'name',coalesce(p.username,'Player')) order by lower(p.username)), '[]'::jsonb)
    from floor_private.blocks b left join public.profiles p on p.id=b.target where b.owner=me);
end $$;
revoke all on function public.arcade_safety(uuid,text,uuid,text) from public, anon, service_role;
grant execute on function public.arcade_safety(uuid,text,uuid,text) to authenticated;
notify pgrst, 'reload schema';
commit;
