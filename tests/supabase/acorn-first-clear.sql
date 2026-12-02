BEGIN;
DO $$
DECLARE
  player uuid:=gen_random_uuid();
  attempt uuid;
  reply jsonb;
  branch integer;
BEGIN
  IF current_setting('retro.test_only',true) IS DISTINCT FROM 'on' THEN RAISE EXCEPTION 'Use isolated database'; END IF;
  INSERT INTO auth.users(id) VALUES(player);
  FOR branch IN 1..10 LOOP
    INSERT INTO public.reward_attempts(user_id,game_id,game_version,level_number,created_at)
      VALUES(player,'acorn-ascent','v2',branch,clock_timestamp()-interval '5 seconds') RETURNING id INTO attempt;
    SET LOCAL ROLE service_role;
    reply:=public.claim_verified_level(player,attempt,'acorn-ascent',branch);
    RESET ROLE;
    IF (reply->>'awarded_xp')::integer<>branch*2 OR (reply->>'badge_earned')::boolean IS DISTINCT FROM (branch=10)
       OR (reply->>'shirt_unlocked')::boolean IS DISTINCT FROM (branch=10) THEN
      RAISE EXCEPTION 'Unexpected first clear at branch %: %',branch,reply;
    END IF;
  END LOOP;
  INSERT INTO public.reward_attempts(user_id,game_id,game_version,level_number,created_at)
    VALUES(player,'acorn-ascent','v2',10,clock_timestamp()-interval '5 seconds') RETURNING id INTO attempt;
  SET LOCAL ROLE service_role;
  reply:=public.claim_verified_level(player,attempt,'acorn-ascent',10);
  RESET ROLE;
  IF reply->>'awarded_xp'<>'0' OR reply->>'badge_earned'<>'false' OR reply->>'shirt_unlocked'<>'false'
    OR (SELECT sum(amount) FROM public.xp_ledger WHERE user_id=player) IS DISTINCT FROM 110::bigint THEN
    RAISE EXCEPTION 'Replay changed existing ledger or rewards: %',reply;
  END IF;
END;
$$;
ROLLBACK;
