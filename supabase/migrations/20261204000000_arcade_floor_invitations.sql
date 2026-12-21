-- Optional discovery only. Does not enable the room or grant beta access.
begin;
set local lock_timeout='5s';

-- Bind both ends to this visit. Leaving, blocking or unfriending invalidates the offer.
create unlogged table floor_private.invitations (
  link uuid primary key references floor_private.connections(token) on delete cascade,
  ticket uuid unique not null default gen_random_uuid(),
  sender uuid not null references floor_private.players(handle) on delete cascade,
  recipient uuid not null references floor_private.players(handle) on delete cascade,
  game text not null,
  expires timestamptz not null,
  check (sender<>recipient)
);
create table floor_private.invite_limits (
  account uuid primary key references floor_private.beta(account) on delete cascade,
  sent timestamptz[] not null check(cardinality(sent) between 1 and 5)
);
-- A distinct, optional lease. No title, activity ledger, score or account history.
create unlogged table floor_private.playing (
  account uuid primary key references floor_private.beta(account) on delete cascade,
  capability uuid not null default gen_random_uuid(),
  active boolean not null default false,
  expires timestamptz not null
);
alter table floor_private.invitations enable row level security;
alter table floor_private.invite_limits enable row level security;
alter table floor_private.playing enable row level security;
revoke all on floor_private.invitations, floor_private.invite_limits, floor_private.playing
  from public, anon, authenticated, service_role;

create function floor_private.reset_playing() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    delete from floor_private.playing where account=new.owner;
  else
    delete from floor_private.playing;
  end if;
  return new;
end $$;
revoke all on function floor_private.reset_playing() from public,anon,authenticated;
create trigger floor_reentry after insert on floor_private.players
for each row execute function floor_private.reset_playing();
create trigger floor_stop_playing after update on floor_private.settings
for each row when (not new.enabled) execute function floor_private.reset_playing();

create function public.arcade_game_status(tab_id uuid, operation text)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  me uuid:=auth.uid();
  result uuid;
  floor_tab uuid;
begin
  if not public.arcade_floor_eligible() then raise exception 'Unavailable'; end if;
  perform pg_advisory_xact_lock(6113000);
  perform from floor_private.settings where enabled for share;
  if not found then raise exception 'Unavailable'; end if;
  if operation='prepare' then
    perform from floor_private.players where owner=me and tab=tab_id
      and seen>clock_timestamp()-interval '20 seconds' for share;
    if not found then raise exception 'Unavailable'; end if;
    insert into floor_private.playing(account,expires) values(me,clock_timestamp()+interval '30 seconds')
      on conflict(account) do update set active=false,capability=excluded.capability,expires=excluded.expires
      returning capability into result;
  elsif operation='playing' then
    update floor_private.playing set active=true,expires=clock_timestamp()+interval '45 seconds'
      where account=me and capability=tab_id and expires>clock_timestamp()
        and expires<clock_timestamp()+interval '31 seconds' returning capability into result;
    -- pagehide is best-effort. Retire the old floor lease even if navigation
    -- interrupted leave. A new floor join already invalidates this capability.
    if result is not null then
      select tab into floor_tab from floor_private.players
        where owner=me and seen>clock_timestamp()-interval '20 seconds';
      if found then
        perform public.arcade_floor(me,'leave',floor_tab,0,0,'down',false);
      end if;
    end if;
  elsif operation='stop' then
    delete from floor_private.playing where account=me and capability=tab_id returning capability into result;
  end if;
  if result is null then raise exception 'Unavailable'; end if;
  return result;
end $$;

-- List decorates the existing authorized friend response during the normal floor sync.
-- Send uses a relationship token. Responses require the exact one-time ticket.
create function public.arcade_game_invites(tab_id uuid, operation text,
  target_token uuid default null, game_key text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid:=auth.uid();
  mine uuid;
  other uuid;
  pending floor_private.invitations;
  recent timestamptz[];
  friends jsonb;
  accepted text;
  stamp timestamptz;
begin
  if not public.arcade_floor_eligible() or operation is null or
    operation not in ('list','send','accept','decline','cancel') then raise exception 'Unavailable'; end if;
  -- This locks membership, checks consent, tab ownership, room switch and both block directions.
  friends:=public.arcade_friends(tab_id,'list');
  stamp:=clock_timestamp();
  select handle into mine from floor_private.players
    where owner=me and tab=tab_id and seen>stamp-interval '20 seconds';
  if not found then raise exception 'Unavailable'; end if;
  if operation='send' then
    if game_key is null or game_key not in (
      'simon-says','2048','minesweeper','word-scramble','hangman',
      'reaction-time','five-dice-challenge','memory-match','four-in-a-row','heads-or-tails',
      'freecell','snowbound','solitaire','higher-or-lower','rock-paper-scissors',
      'tic-tac-toe','backyard-cornhole','brick-blitz','neon-pong','grass-snake',
      'claws-vs-paws','cut-the-cheese','fallen-grid','revive-nature','rink-putt',
      'hockey-gear-rush','survive-2026','acorn-ascent','bugged-out','coastline-cruiser',
      'lemon-pound-cake','wizards-mana','whack-a-bug','ferret-life','inbox-hero',
      'community-garden','plinko'
    ) then raise exception 'Unavailable'; end if;
    select (f->>'handle')::uuid into other from jsonb_array_elements(friends) f
      where f->>'state'='friend' and f->>'token'=target_token::text;
    if other is null then raise exception 'Unavailable'; end if;
    select array(select t from unnest(sent) t where t>stamp-interval '10 minutes')
      into recent from floor_private.invite_limits where account=me;
    if cardinality(recent)>=5 or recent[cardinality(recent)]>stamp-interval '10 seconds'
      then raise exception 'Invite limit'; end if;
    delete from floor_private.invitations where link=target_token and expires<=stamp;
    insert into floor_private.invitations(link,sender,recipient,game,expires)
      values(target_token,mine,other,game_key,stamp+interval '2 minutes') on conflict do nothing;
    if not found then raise exception 'Unavailable'; end if;
    insert into floor_private.invite_limits values(me,array_append(recent,stamp))
      on conflict(account) do update set sent=excluded.sent;
  elsif operation<>'list' then
    delete from floor_private.invitations i
      where i.ticket=target_token and i.expires>stamp
        and case when operation='cancel' then i.sender=mine else i.recipient=mine end
        and exists(select from jsonb_array_elements(friends) f
          where f->>'token'=i.link::text and f->>'state'='friend'
            and (f->>'handle')::uuid=case when i.sender=mine then i.recipient else i.sender end)
      returning i.* into pending;
    if not found then raise exception 'Unavailable'; end if;
    if operation='accept' then accepted:=pending.game; end if;
  end if;
  return jsonb_build_object('accepted',accepted,'stamp',stamp,'friends',(
    select coalesce(jsonb_agg(f || jsonb_build_object(
      'playing',p.account is not null and f->>'handle' is null,
      'invite',case when i.ticket is not null then jsonb_build_object(
        'ticket',i.ticket,'game',i.game,'incoming',i.recipient=mine,'expires',i.expires) end
    ) order by ord),'[]'::jsonb)
    from jsonb_array_elements(friends) with ordinality as items(f,ord)
    join floor_private.connections c on c.token=(f->>'token')::uuid
    left join floor_private.invitations i on i.link=c.token and c.accepted
      and i.expires>stamp and f->>'handle' is not null
    left join floor_private.playing p on c.accepted and p.active and p.expires>stamp
      and p.account=case when c.sender=me then c.recipient else c.sender end
  ));
end $$;
revoke all on function public.arcade_game_status(uuid,text),
  public.arcade_game_invites(uuid,text,uuid,text) from public,anon;
grant execute on function public.arcade_game_status(uuid,text),
  public.arcade_game_invites(uuid,text,uuid,text) to authenticated;
select cron.schedule('arcade-invite-expiration','* * * * *',
  $$delete from floor_private.invitations where expires<=now();
    delete from floor_private.playing where expires<=now();
    delete from floor_private.invite_limits where sent[cardinality(sent)]<=now()-interval '10 minutes';$$);
notify pgrst,'reload schema';
commit;
