-- Staged only. No access until an operator explicitly enables the room.
begin;
create schema floor_private;
revoke all on schema floor_private from public, anon, authenticated;
create table floor_private.settings (enabled boolean not null);
insert into floor_private.settings values(false);
create table floor_private.players (
  owner uuid primary key references auth.users on delete cascade,
  tab uuid not null,
  handle uuid unique not null default gen_random_uuid(),
  pose jsonb not null,
  seen timestamptz not null
);
create table floor_private.blocks (
  owner uuid references auth.users on delete cascade,
  target uuid references auth.users on delete cascade,
  primary key(owner,target)
);
alter table floor_private.players enable row level security;
alter table floor_private.blocks enable row level security;
alter table floor_private.settings enable row level security;

-- One private inbox per tab. Never authorize client broadcasts, even if a
-- broader permissive policy is added later. Only the RPC sends as owner.
create policy floor_receive on realtime.messages for select to authenticated
using (extension='broadcast' and realtime.topic() like 'floor:' || auth.uid()::text || ':%');
create policy floor_isolate on realtime.messages as restrictive for select to anon, authenticated
using (topic not like 'floor:%' or
  (topic=realtime.topic() and extension='broadcast' and topic like 'floor:' || auth.uid()::text || ':%'));
create policy floor_no_send on realtime.messages as restrictive for insert to anon, authenticated
with check (topic not like 'floor:%');

create view floor_private.visible as
select p.owner, p.handle, p.tab, p.seen,
  p.pose || jsonb_build_object('id',p.handle,'name',a.username,'avatar',
    case when a.avatar_key in ('chrome-byte','zorp-scout','neon-fin','mega-moss','tape-ghost',
      'disco-orbit','circuit-newt','astro-moth','jelly-jolt') then a.avatar_key else 'chrome-byte' end,
    'gear',coalesce((select jsonb_object_agg(e.slot,e.cosmetic_id)
      from public.equipped_cosmetics e join public.player_inventory i using(user_id,cosmetic_id)
      join public.cosmetic_catalog c on c.cosmetic_id=e.cosmetic_id and c.kind=e.slot
      where e.user_id=p.owner and c.is_active and e.slot in ('hat','shirt','pants','frame')),'{}'::jsonb)) as card
from floor_private.players p join public.profiles a on a.id=p.owner
where a.username is not null and p.seen > statement_timestamp()-interval '20 seconds';

create function public.arcade_floor(expected_user uuid, action text, tab_id uuid, px int, py int, facing text,
  walking boolean, blocked_id uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  stamp timestamptz := statement_timestamp();
  previous floor_private.players;
  recipient record;
  pose_data jsonb;
  message jsonb;
  result jsonb := '[]';
begin
  if me is null or me is distinct from expected_user or coalesce(auth.jwt()->>'is_anonymous','false') <> 'false'
    or not exists(select from floor_private.settings where enabled)
    or tab_id is null or action is null or action not in ('join','move','sync','leave','block')
  then raise exception 'Floor unavailable'; end if;
  -- Serialize membership changes and fanout in this small, capped room.
  perform pg_advisory_xact_lock(6113000);
  select * into previous from floor_private.players where owner=me;
  if action='join' then
    delete from floor_private.players where seen <= stamp-interval '20 seconds';
    if exists(select from floor_private.players where owner=me)
      or (select count(*) from floor_private.players)>=8
      or not exists(select from public.profiles where id=me and username is not null)
    then raise exception 'Floor unavailable'; end if;
  elsif previous.tab is distinct from tab_id or previous.seen <= stamp-interval '20 seconds'
    then raise exception 'Session expired';
  end if;

  if action='leave' then
    delete from floor_private.players where owner=me;
    message := jsonb_build_object('id',previous.handle,'left',true);
  elsif action='block' then
    select * into strict recipient from floor_private.visible where handle=blocked_id and owner<>me;
    insert into floor_private.blocks values(me,recipient.owner) on conflict do nothing;
    if found then
      perform realtime.send(jsonb_build_object('id',previous.handle,'left',true),'player',
        'floor:'||recipient.owner||':'||recipient.tab,true);
    end if;
    return result;
  else
    if (px between 45 and 1285 and py between 120 and 1155 and
        facing in ('left','right','up','down') and walking is not null) is not true
    then raise exception 'Invalid pose'; end if;
    pose_data := jsonb_build_object('x',px,'y',py,'face',facing,'moving',walking);
    if action='join' then
      insert into floor_private.players(owner,tab,pose,seen) values(me,tab_id,pose_data,stamp);
    else
      if stamp-previous.seen < interval '150 milliseconds'
        or (previous.pose=pose_data and stamp-previous.seen < interval '5 seconds')
      then return null; end if;
      update floor_private.players set pose=pose_data,seen=stamp where owner=me;
    end if;
    select card into strict message from floor_private.visible where owner=me;
  end if;

  for recipient in select * from floor_private.visible v where v.owner<>me
    and not exists(select from floor_private.blocks b where
      (b.owner=me and b.target=v.owner) or (b.target=me and b.owner=v.owner))
  loop
    perform realtime.send(message,'player','floor:'||recipient.owner||':'||recipient.tab,true);
    if action in ('join','sync') then result := result || recipient.card; end if;
  end loop;
  return result;
end $$;
revoke all on function public.arcade_floor(uuid,text,uuid,int,int,text,boolean,uuid) from public,anon;
grant execute on function public.arcade_floor(uuid,text,uuid,int,int,text,boolean,uuid) to authenticated;
commit;
