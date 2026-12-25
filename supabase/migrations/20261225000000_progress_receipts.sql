-- Candidate only. The gateway derives the tier by replaying actions from zero.
update public.game_xp_rules r set enabled=true, verification_tier='progress_v1',
  base_xp=p.first_xp,step_xp=p.increment,cap_xp=p.ceiling,min_seconds=p.minimum
from (values ('whack-a-bug',2,0,10,20),('wizards-mana',4,4,12,0),
             ('community-garden',4,4,12,0),('ferret-life',5,5,15,0)) p(game,first_xp,increment,ceiling,minimum)
where r.game_id=p.game and not enabled and verification_tier='pending_verifier'
  and base_xp=0 and step_xp=0 and cap_xp=0;

create function public.progress_event(p_user uuid,p_game text,p_attempt uuid,p_action text,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  r public.game_xp_rules%rowtype;
  a public.reward_attempts%rowtype;
  stamp timestamptz;
  play_day text;
  elapsed int;
  whack boolean:=p_game='whack-a-bug';
  slot int;
  target jsonb;
  hits jsonb;
  tier int;
  awarded int:=0;
  spent int;
  ref text;
  source text:='progress_v1:'||p_game;
begin
  if p_game is null or p_user is null or p_game not in
    ('whack-a-bug','wizards-mana','community-garden','ferret-life') then raise exception 'Unsupported game'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text||p_game,0));
  select * into r from public.game_xp_rules where game_id=p_game and enabled
    and verification_tier='progress_v1' for share;
  if not found then raise exception 'Disabled rule'; end if;
  stamp:=clock_timestamp();
  play_day:=(stamp at time zone 'UTC')::date::text;
  if p_action='start' then
    if (select count(*) from public.reward_attempts where user_id=p_user and game_id=p_game
        and created_at>stamp-interval '1 minute')>=12 then raise exception 'Too many starts'; end if;
    -- A replacement cancels the previous attempt, including in another tab.
    update public.reward_attempts set redeemed_at=stamp where user_id=p_user and game_id=p_game
      and game_version='progress-v1' and redeemed_at is null;
    insert into public.reward_attempts(user_id,game_id,level_number,game_version,replay_challenge,created_at,expires_at)
      values(p_user,p_game,1,'progress-v1',p_payload,stamp,stamp+
        case when whack then interval '1 minute' else interval '2 hours' end)
      returning * into a;
    return jsonb_build_object('attempt_id',a.id,'challenge',p_payload);
  end if;
  select * into a from public.reward_attempts where id=p_attempt and user_id=p_user and game_id=p_game
    and game_version='progress-v1' for update;
  if not found or stamp>=a.expires_at or stamp<a.created_at then raise exception 'Invalid attempt'; end if;
  if a.redeemed_at is not null then return jsonb_build_object('status','closed','awarded_xp',0); end if;
  elapsed:=floor(extract(epoch from stamp-a.created_at)*1000);
  if whack then
    if (a.created_at at time zone 'UTC')::date::text<>play_day then raise exception 'Day changed'; end if;
    hits:=coalesce(a.replay_challenge->'hits','[]'::jsonb);
    if p_action='hit' then
      slot:=(p_payload->>'slot')::int;
      target:=a.replay_challenge->'targets'->slot;
      if slot is null or slot<0 or target is null or target->'lane' is distinct from p_payload->'lane'
        or elapsed<(target->>'at')::int or elapsed>=(target->>'until')::int
        or hits @> jsonb_build_array(slot) or jsonb_array_length(hits)>=5 then
        return jsonb_build_object('accepted',false);
      end if;
      update public.reward_attempts set replay_challenge=jsonb_set(a.replay_challenge,'{hits}',hits||jsonb_build_array(slot))
        where id=a.id;
      return jsonb_build_object('accepted',true);
    end if;
    if elapsed<20000 or jsonb_array_length(hits)<>5 then raise exception 'Unqualified round'; end if;
    tier:=1;
    ref:=play_day||':'||a.id::text;
  else
    tier:=(p_payload->>'tier')::int;
    if tier is null or tier not in (1,2) or (p_payload->>'ms') is null
      or (p_payload->>'ms')::int not between 1 and elapsed+100 then raise exception 'Invalid proof time'; end if;
    ref:='milestone:'||tier;
  end if;
  if p_action is distinct from 'complete' then raise exception 'Invalid action'; end if;
  select coalesce(sum(amount),0) into spent from public.xp_ledger
    where user_id=p_user and source_key=source and (not whack or source_ref like play_day||':%');
  -- A full valid history can recover a missed first receipt.
  for i in 1..tier loop
    if spent+r.base_xp+(i-1)*r.step_xp>r.cap_xp then exit; end if;
    insert into public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
      values(p_user,p_game,source,case when whack then ref else 'milestone:'||i end,
        r.base_xp+(i-1)*r.step_xp,1) on conflict(user_id,source_key,source_ref) do nothing;
    if found then
      awarded:=awarded+r.base_xp+(i-1)*r.step_xp;
      spent:=spent+r.base_xp+(i-1)*r.step_xp;
    end if;
  end loop;
  if whack or tier=2 then
    update public.reward_attempts set redeemed_at=stamp where id=a.id;
  end if;
  return jsonb_build_object('status','complete','awarded_xp',awarded,'tier',tier);
end $$;
revoke all on function public.progress_event(uuid,text,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.progress_event(uuid,text,uuid,text,jsonb) to service_role;
