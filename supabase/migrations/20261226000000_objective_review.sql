-- Review only. No game rule is enabled by this migration.
create function public.objective_event(p_user uuid,p_game text,p_attempt uuid,p_action text,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  r public.game_xp_rules%rowtype;
  a public.reward_attempts%rowtype;
  stamp timestamptz;
  tier int;
  awarded int:=0;
  source text:='objective_v1:'||p_game;
begin
  if p_game is null or p_user is null or p_game not in
    ('claws-vs-paws','revive-nature','survive-2026') then raise exception 'Unsupported game'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text||p_game,0));
  select * into r from public.game_xp_rules where game_id=p_game and enabled
    and verification_tier='objective_v1' and base_xp=4 and step_xp=0 and cap_xp=12 for share;
  if not found then raise exception 'Disabled rule'; end if;
  stamp:=clock_timestamp();
  if exists(select from public.xp_ledger where user_id=p_user and source_key=source and source_ref='first:3') then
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
  tier:=(p_payload->>'tier')::int;
  if p_action is distinct from 'complete' or tier is null or tier not between 1 and 3
    or (p_payload->>'ms') is null or (p_payload->>'ms')::int not between 1 and floor(extract(epoch from stamp-a.created_at)*1000)
    then raise exception 'Invalid receipt'; end if;
  -- Three permanent keys also bound any UTC day to 12. Recover missed tiers atomically.
  for i in 1..tier loop
    insert into public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
      values(p_user,p_game,source,'first:'||i,r.base_xp,1)
      on conflict(user_id,source_key,source_ref) do nothing;
    if found then awarded:=awarded+r.base_xp; end if;
  end loop;
  if tier=3 then
    update public.reward_attempts set redeemed_at=stamp where id=a.id;
  end if;
  return jsonb_build_object('status','complete','awarded_xp',awarded,'tier',tier);
end $$;
revoke all on function public.objective_event(uuid,text,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.objective_event(uuid,text,uuid,text,jsonb) to service_role;
