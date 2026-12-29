-- Separate Phase 4 installation. No change to invitations or the room switch.
begin;
set local lock_timeout='5s';

-- Volatile rate state survives tab changes without recording reactions or recipients.
create unlogged table floor_private.emote_limits (
  account uuid primary key references floor_private.beta(account) on delete cascade,
  expires timestamptz[] not null check (cardinality(expires) between 1 and 10)
);
alter table floor_private.emote_limits enable row level security;
revoke all on floor_private.emote_limits from public, anon, authenticated, service_role;

create function public.arcade_emote(tab_id uuid, preset text)
returns void language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  sender uuid;
  recipient record;
  stamp timestamptz;
  pending timestamptz[];
begin
  if not public.arcade_floor_eligible() or preset is null or
    preset not in ('wave','thumbs_up','cheer','good_game','dance')
  then raise exception 'Unavailable'; end if;

  -- Same lock as presence and blocking. Never renew a lease by reacting.
  perform pg_advisory_xact_lock(6113000);
  perform 1 from floor_private.settings where enabled for share;
  if not found then raise exception 'Unavailable'; end if;
  stamp := clock_timestamp();
  select p.handle into sender from floor_private.players p
    join public.profiles a on a.id=p.owner
    where p.owner=me and p.tab=tab_id and p.seen>stamp-interval '20 seconds'
      and a.username is not null for share of p;
  if not found then raise exception 'Unavailable'; end if;

  delete from floor_private.emote_limits where expires[cardinality(expires)]<=stamp;
  select array(select t from unnest(expires) t where t>stamp order by t)
    into pending from floor_private.emote_limits where account=me;
  if cardinality(pending)>=10 then raise exception 'Minute limit'; end if;
  if pending[cardinality(pending)]>stamp+interval '57 seconds'
    then raise exception 'Cooldown'; end if;
  insert into floor_private.emote_limits(account,expires)
    values(me,array_append(pending,stamp+interval '1 minute'))
    on conflict(account) do update set expires=excluded.expires;

  for recipient in
    select v.owner,v.tab from floor_private.visible v
    where v.owner<>me and v.seen>stamp-interval '20 seconds'
      and not exists(select from floor_private.blocks b where
        (b.owner=me and b.target=v.owner) or (b.owner=v.owner and b.target=me))
  loop
    perform realtime.send(jsonb_build_object('id',sender,'emote',preset),
      'player','floor:'||recipient.owner||':'||recipient.tab,true);
  end loop;
end $$;
revoke all on function public.arcade_emote(uuid,text) from public,anon,service_role;
grant execute on function public.arcade_emote(uuid,text) to authenticated;
notify pgrst, 'reload schema';
commit;
