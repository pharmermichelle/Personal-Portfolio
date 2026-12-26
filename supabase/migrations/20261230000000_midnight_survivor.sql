insert into public.badge_catalog(badge_id,game_id,title,description,icon_key,xp_reward)
values ('midnight-survivor','survive-2026','Midnight Survivor','Survive 120 verified active seconds in one run.','crown',0);
insert into public.cosmetic_catalog(cosmetic_id,title,description,kind,rarity,game_id,asset_key,unlock_rule,is_active)
values ('midnight-spark-crown','Midnight Spark Crown','Midnight enamel with gold stars.',
        'hat','rare','survive-2026','midnight-spark-crown','Earn Midnight Survivor',true);

-- Preserve objective policies. Only survival keeps its challenge open beyond the XP cap.
create or replace function public.objective_event(p_user uuid,p_game text,p_attempt uuid,p_action text,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  r public.game_xp_rules%rowtype;
  a public.reward_attempts%rowtype;
  stamp timestamptz;
  daily boolean:=p_game in ('bugged-out','coastline-cruiser');
  maximum int:=case when p_game='bugged-out' then 5 else 3 end;
  prefix text:='first:';
  fingerprint text:=p_payload->>'fingerprint';
  tier int;
  midnight boolean := p_game='survive-2026';
  unlocked boolean := false;
  awarded int:=0;
  source text:='objective_v1:'||p_game;
begin
  if p_game is null or p_user is null or p_game not in
    ('claws-vs-paws','revive-nature','survive-2026','bugged-out','coastline-cruiser') then raise exception 'Unsupported game'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text||p_game,0));
  select * into r from public.game_xp_rules where game_id=p_game and enabled
    and verification_tier='objective_v1' and base_xp=(case when daily then 2 else 4 end)
    and step_xp=0 and cap_xp=base_xp*maximum for share;
  if not found then raise exception 'Disabled rule'; end if;
  stamp:=clock_timestamp();
  if daily then prefix:=to_char(stamp at time zone 'UTC','YYYY-MM-DD')||':'; end if;
  if (not midnight or exists(select from public.earned_badges where user_id=p_user and badge_id='midnight-survivor'))
    and exists(select from public.xp_ledger where user_id=p_user and source_key=source and (source_ref=prefix||maximum or (daily and source_ref like prefix||maximum||':%'))) then
    return jsonb_build_object('status','closed','awarded_xp',0);
  end if;
  if p_action='start' then
    if (select count(*) from public.reward_attempts where user_id=p_user and game_id=p_game
        and created_at>stamp-interval '1 minute')>=6 then raise exception 'Too many starts'; end if;
    -- A replacement cancels the previous attempt, including in another tab.
    update public.reward_attempts set redeemed_at=stamp where user_id=p_user and game_id=p_game
      and game_version='objective-v1' and redeemed_at is null;
    insert into public.reward_attempts(user_id,game_id,level_number,game_version,replay_challenge,created_at,expires_at)
      values(p_user,p_game,1,'objective-v1',p_payload,stamp,stamp+
        interval '1 hour')
      returning * into a;
    return jsonb_build_object('attempt_id',a.id,'challenge',p_payload);
  end if;
  select * into a from public.reward_attempts where id=p_attempt and user_id=p_user and game_id=p_game
    and game_version='objective-v1' for update;
  if not found or stamp>=a.expires_at or stamp<a.created_at then raise exception 'Invalid attempt'; end if;
  if a.redeemed_at is not null then return jsonb_build_object('status','closed','awarded_xp',0); end if;
  if daily and (a.created_at at time zone 'UTC')::date<>(stamp at time zone 'UTC')::date
    then raise exception 'Day changed'; end if;
  tier:=(p_payload->>'tier')::int;
  if p_action is distinct from 'complete' or tier is null or tier not between 1 and (case when midnight then 4 else maximum end)
    or (midnight and (p_payload->>'ms')::int not between tier*30000 and tier*30000+32)
    or (p_payload->>'ms') is null or (p_payload->>'ms')::int not between 1 and floor(extract(epoch from stamp-a.created_at)*1000)
    then raise exception 'Invalid receipt'; end if;
  -- The fingerprint shares the award row. No extra per-frame or receipt writes.
  if daily then
    if fingerprint is null or fingerprint !~ '^[0-9a-f]{64}$' then raise exception 'Missing history'; end if;
    if exists(select from public.xp_ledger where user_id=p_user and source_key=source
      and split_part(source_ref,':',3)=fingerprint) then
      return jsonb_build_object('status','duplicate','awarded_xp',0);
    end if;
  end if;
  -- One key per tier within its approved period. Recover missed tiers atomically.
  for i in 1..least(tier,maximum) loop
    if daily and exists(select from public.xp_ledger where user_id=p_user and source_key=source
      and source_ref like prefix||i||':%') then continue; end if;
    insert into public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
      values(p_user,p_game,source,prefix||i||case when daily then ':'||fingerprint else '' end,r.base_xp,1)
      on conflict(user_id,source_key,source_ref) do nothing;
    if found then awarded:=awarded+r.base_xp; end if;
  end loop;
  if midnight and tier=4 then
    insert into public.earned_badges(user_id,badge_id) values(p_user,'midnight-survivor')
      on conflict do nothing;
    unlocked:=found;
    insert into public.player_inventory(user_id,cosmetic_id,source_key)
      values(p_user,'midnight-spark-crown','badge:midnight-survivor') on conflict do nothing;
  end if;
  if (midnight and tier=4) or (not midnight and tier=maximum) then
    update public.reward_attempts set redeemed_at=stamp where id=a.id;
  end if;
  return jsonb_build_object('status','complete','awarded_xp',awarded,'tier',tier) || case when unlocked then jsonb_build_object('midnight',true) else '{}'::jsonb end;
end $$;
revoke all on function public.objective_event(uuid,text,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.objective_event(uuid,text,uuid,text,jsonb) to service_role;
