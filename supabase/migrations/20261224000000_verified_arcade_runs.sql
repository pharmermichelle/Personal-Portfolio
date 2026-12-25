-- Only the authenticated Edge gateway creates challenges and submits replay results.
alter table public.reward_attempts add column replay_challenge jsonb;

-- Preserve the existing Inbox/Cake proof policies and ledger identities.
-- Only convert the untouched pending rules in this undeployed candidate.
update public.game_xp_rules r
   set enabled=true, verification_tier='daily_replay_v1',
       base_xp=v.amount, cap_xp=v.amount, min_seconds=v.minimum
  from (values ('inbox-hero',10,10),('lemon-pound-cake',12,30)) v(game,amount,minimum)
 where r.game_id=v.game and r.reward_type='ending' and not r.enabled
   and r.verification_tier='pending_verifier' and r.base_xp=0 and r.cap_xp=0 and r.step_xp=0;

create function public.start_arcade_replay(p_user uuid, p_game text, p_challenge jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare token uuid;
begin
  if p_user is null or p_game is null or p_game not in
    ('solitaire','freecell','plinko','neon-dispatch','snowbound','inbox-hero','lemon-pound-cake') or p_challenge is null then
    raise exception 'Unsupported challenge';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text||p_game,0));
  if (select count(*) from public.reward_attempts where user_id=p_user and game_id=p_game
      and created_at>clock_timestamp()-interval '1 minute') >= 12 then
    raise exception 'Challenge limit reached';
  end if;
  insert into public.reward_attempts(user_id,game_id,level_number,game_version,replay_challenge)
    values(p_user,p_game,1,'replay-v1',p_challenge) returning id into token;
  return token;
end $$;

create function public.claim_arcade_replay(p_user uuid,p_game text,p_attempt uuid,p_active_ms integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  a public.reward_attempts%rowtype;
  stamp timestamptz;
  elapsed integer;
  day_key text;
  daily_amount integer:=2;
  daily_source text:='classic_daily_play_v1';
  gained integer := 0;
  threshold integer;
  seconds integer;
begin
  if p_game is null or p_game not in ('solitaire','freecell','plinko','neon-dispatch','snowbound','inbox-hero','lemon-pound-cake')
    or p_active_ms is null or p_active_ms not between 0 and 1800000 then
    raise exception 'Invalid replay';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text||p_game,0));
  select * into a from public.reward_attempts where id=p_attempt and user_id=p_user
    and game_id=p_game and game_version='replay-v1' and replay_challenge is not null for update;
  stamp:=clock_timestamp();
  if not found or a.expires_at<=stamp then raise exception 'Invalid or expired attempt'; end if;
  if a.redeemed_at is not null then
    return jsonb_build_object('status','already_claimed','awarded_xp',0);
  end if;
  elapsed:=floor(extract(epoch from stamp-a.created_at)*1000);
  if p_active_ms>elapsed+250 then raise exception 'Impossible duration'; end if;
  if p_game <> 'snowbound' then
    day_key:=(stamp at time zone 'UTC')::date::text;
    if (a.created_at at time zone 'UTC')::date::text<>day_key then raise exception 'Day changed'; end if;
    if elapsed<10000 then
      return jsonb_build_object('status','too_soon','retry_ms',10000-elapsed,'awarded_xp',0);
    end if;
    if p_game in ('inbox-hero','lemon-pound-cake') then
      select base_xp into daily_amount from public.game_xp_rules
       where game_id=p_game and enabled and verification_tier='daily_replay_v1'
         and reward_type='ending' and base_xp>0 and cap_xp=base_xp
         and elapsed>=min_seconds*1000 for share;
      if not found or p_active_ms < (case when p_game='inbox-hero' then 36000 else 30000 end)
        then raise exception 'Daily reward unavailable'; end if;
      daily_source:=case when p_game='inbox-hero' then 'inbox_proof_daily_v1'
                         else 'cake_proof_daily_v1' end;
    end if;
    insert into public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
      values(p_user,p_game,daily_source,p_game||':'||day_key,daily_amount,1)
      on conflict(user_id,source_key,source_ref) do nothing returning amount into gained;
  else
    -- Same first run and subsequent personal record thresholds as Grass Snake.
    seconds:=p_active_ms/1000;
    select case when count(*)=0 then 10 else greatest(60,(max((replay_challenge->>'seconds')::int)/10+1)*10) end
      into threshold from public.reward_attempts where user_id=p_user and game_id=p_game
      and game_version='replay-v1' and redeemed_at is not null;
    insert into public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
      select p_user,p_game,'snowbound:survival','second-'||n,1,1
      from generate_series(threshold,seconds,10) n
      on conflict(user_id,source_key,source_ref) do nothing;
    get diagnostics gained=row_count;
  end if;
  update public.reward_attempts set redeemed_at=stamp,
    replay_challenge=jsonb_build_object('seconds',seconds) where id=a.id;
  return jsonb_build_object('status','complete','awarded_xp',coalesce(gained,0));
end $$;
revoke all on function public.start_arcade_replay(uuid,text,jsonb),
 public.claim_arcade_replay(uuid,text,uuid,integer) from public,anon,authenticated;
grant execute on function public.start_arcade_replay(uuid,text,jsonb),
 public.claim_arcade_replay(uuid,text,uuid,integer) to service_role;

-- Commit the aim before revealing randomness. A retried request must match.
create function public.lock_plinko_drop(p_user uuid,p_attempt uuid,p_seq integer,p_aim integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  challenge jsonb;
  aims jsonb;
begin
  if p_seq is null or p_seq not between 0 and 4 or p_aim is null or p_aim not between 11 and 339 then
    raise exception 'Invalid release';
  end if;
  select replay_challenge into challenge from public.reward_attempts
    where id=p_attempt and user_id=p_user and game_id='plinko' and game_version='replay-v1'
    and redeemed_at is null and expires_at>clock_timestamp() for update;
  if not found then raise exception 'Invalid attempt'; end if;
  aims:=coalesce(challenge->'aims','[]'::jsonb);
  if jsonb_array_length(aims)=p_seq then
    update public.reward_attempts set replay_challenge=jsonb_set(challenge,'{aims}',aims||to_jsonb(p_aim))
      where id=p_attempt;
  elsif (aims->>p_seq)::int is distinct from p_aim then
    raise exception 'Invalid release order or changed aim';
  end if;
  return jsonb_build_object('seed',challenge->'seeds'->p_seq);
end $$;
revoke all on function public.lock_plinko_drop(uuid,uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.lock_plinko_drop(uuid,uuid,integer,integer) to service_role;
