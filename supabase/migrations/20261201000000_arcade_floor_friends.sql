-- Requires the disabled Phase 1 migration. No changes to eligibility or activation.
begin;
set local lock_timeout='5s';

create table floor_private.connections (
  token uuid primary key default gen_random_uuid(),
  sender uuid not null references auth.users(id) on delete cascade,
  recipient uuid not null references auth.users(id) on delete cascade,
  accepted boolean not null default false,
  check (sender <> recipient)
);
create unique index one_floor_pair on floor_private.connections
  (least(sender,recipient),greatest(sender,recipient));
create index floor_sent on floor_private.connections(sender);
create index floor_received on floor_private.connections(recipient);

-- Keep only the last five send times per sender, independent of cancellation.
create table floor_private.request_limits (
  account uuid primary key references auth.users(id) on delete cascade,
  sent timestamptz[] not null
);
alter table floor_private.connections enable row level security;
alter table floor_private.request_limits enable row level security;
revoke all on floor_private.connections, floor_private.request_limits from public, anon, authenticated;

-- Also applies when blocking through the original floor RPC.
create function floor_private.disconnect_pair() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  delete from floor_private.connections
    where (sender=new.owner and recipient=new.target)
       or (sender=new.target and recipient=new.owner);
  return new;
end $$;
create trigger floor_block_disconnect after insert on floor_private.blocks
for each row execute function floor_private.disconnect_pair();

-- target_token is a live floor handle for send, a relationship token otherwise.
-- The authenticated session and tab determine the caller. Never return account IDs.
create function public.arcade_friends(tab_id uuid, operation text, target_token uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  mine floor_private.players;
  other uuid;
  link floor_private.connections;
  recent timestamptz[];
  live floor_private.players;
begin
  if not public.arcade_floor_eligible() or operation is null or
     operation not in ('list','send','accept','decline','cancel','remove','block')
  then raise exception 'Unavailable'; end if;

  -- Share the room lock with joins, exits and both directions of blocking.
  perform pg_advisory_xact_lock(6113000);
  perform 1 from floor_private.settings where enabled for share;
  if not found then raise exception 'Unavailable'; end if;
  select * into mine from floor_private.players
    where owner=me and tab=tab_id and seen>clock_timestamp()-interval '20 seconds' for share;
  if not found then raise exception 'Unavailable'; end if;

  if operation <> 'list' then
    if operation='send' then
      select owner into other from floor_private.visible where handle=target_token;
    else
      select * into link from floor_private.connections
        where token=target_token and me in (sender,recipient) for update;
      other := case when link.sender=me then link.recipient else link.sender end;
    end if;
    if other is null or other=me or not exists(select from floor_private.beta where account=other)
      or exists(select from floor_private.blocks where
        (owner=me and target=other) or (owner=other and target=me))
    then raise exception 'Unavailable'; end if;

    if operation='send' then
      select array(select t from unnest(sent) t where t>clock_timestamp()-interval '10 minutes')
        into recent from floor_private.request_limits where account=me;
      if cardinality(recent)>=5 then raise exception 'Request limit'; end if;
      insert into floor_private.connections(sender,recipient) values(me,other)
        on conflict do nothing;
      if not found then raise exception 'Unavailable'; end if;
      insert into floor_private.request_limits(account,sent)
        values(me,array_append(recent,clock_timestamp()))
        on conflict(account) do update set sent=excluded.sent;
    elsif operation='block' then
      insert into floor_private.blocks values(me,other);
      select * into live from floor_private.players where owner=other;
      if found then
        perform realtime.send(jsonb_build_object('id',mine.handle,'left',true),'player',
          'floor:'||other||':'||live.tab,true);
      end if;
    elsif operation='accept' and not link.accepted and link.recipient=me then
      update floor_private.connections set accepted=true where token=link.token;
    elsif (operation='remove' and link.accepted)
       or (operation='decline' and not link.accepted and link.recipient=me)
       or (operation='cancel' and not link.accepted and link.sender=me) then
      delete from floor_private.connections where token=link.token;
    else
      raise exception 'Unavailable';
    end if;
  end if;

  return (select coalesce(jsonb_agg(jsonb_build_object(
    'token',c.token,'name',p.username,'handle',v.handle,
    'state',case when c.accepted then 'friend' when c.sender=me then 'sent' else 'received' end
  ) order by lower(p.username)), '[]'::jsonb)
  from floor_private.connections c
  join floor_private.beta b on b.account=case when c.sender=me then c.recipient else c.sender end
  join public.profiles p on p.id=b.account
  left join floor_private.visible v on v.owner=b.account
  where me in (c.sender,c.recipient) and p.username is not null
    and not exists(select from floor_private.blocks where
      (owner=me and target=b.account) or (owner=b.account and target=me)));
end $$;
revoke all on function public.arcade_friends(uuid,text,uuid) from public, anon;
grant execute on function public.arcade_friends(uuid,text,uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
