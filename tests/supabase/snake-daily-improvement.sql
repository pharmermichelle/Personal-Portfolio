BEGIN;
DO $$
DECLARE
 player uuid:=gen_random_uuid();
 other_player uuid:=gen_random_uuid();
 attempt uuid;
 legacy_attempt uuid;
 day_utc date:=(clock_timestamp() AT TIME ZONE 'UTC')::date;
 times integer[]:=ARRAY[20,45,95,95,70,125];
 expected integer[]:=ARRAY[0,0,2,0,0,1];
 result jsonb;
 i integer;
BEGIN
 IF current_setting('retro.test_only',true) IS DISTINCT FROM 'on' THEN
  RAISE EXCEPTION 'Use the isolated database';
 END IF;
 INSERT INTO auth.users(id) VALUES(player),(other_player);
 INSERT INTO public.snake_run_records(user_id,best_seconds,completed_runs) VALUES(player,150,2);
 INSERT INTO public.reward_attempts(user_id,game_id,game_version,level_number,created_at)
  VALUES(player,'grass-snake','v1',1,clock_timestamp()-interval '3 minutes') RETURNING id INTO legacy_attempt;
 BEGIN
  PERFORM public.claim_snake_checkpoint_v2(player,legacy_attempt,60,1,true);
  RAISE EXCEPTION 'Legacy challenge reached v2 rewards';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM='Legacy challenge reached v2 rewards' THEN RAISE; END IF;
 END;
 result:=public.claim_snake_checkpoint(player,legacy_attempt,60,1,true);
 IF result->>'daily_awarded_xp' IS NOT NULL OR EXISTS (SELECT FROM public.snake_daily_records WHERE user_id=player) THEN
  RAISE EXCEPTION 'Legacy reward contract changed';
 END IF;

 IF has_table_privilege('authenticated','public.snake_daily_records','SELECT')
 OR has_function_privilege('anon','public.claim_snake_checkpoint_v2(uuid,uuid,integer,integer,boolean)','EXECUTE') THEN
  RAISE EXCEPTION 'Private record privileges changed';
 END IF;
 FOR i IN 1..cardinality(times) LOOP
  INSERT INTO public.reward_attempts(user_id,game_id,game_version,level_number,created_at)
   VALUES(player,'grass-snake','v2',1,clock_timestamp()-interval '3 minutes') RETURNING id INTO attempt;
  result:=public.claim_snake_checkpoint_v2(player,attempt,times[i],1,true);
  IF (result->>'daily_awarded_xp')::integer IS DISTINCT FROM expected[i]
    OR (result->>'awarded_xp')::integer IS DISTINCT FROM expected[i]
    OR (result->>'best_seconds')::integer IS DISTINCT FROM 150 THEN
   RAISE EXCEPTION 'Unexpected daily reward at step %: %',i,result;
  END IF;
 END LOOP;
 IF public.claim_snake_checkpoint_v2(player,attempt,125,1,true) IS DISTINCT FROM result THEN
  RAISE EXCEPTION 'Final retry did not return the stored receipt';
 END IF;
 BEGIN
  PERFORM public.claim_snake_checkpoint_v2(player,attempt,120,1,true);
  RAISE EXCEPTION 'Changed final input accepted';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM='Changed final input accepted' THEN RAISE; END IF;
 END;
 BEGIN
  PERFORM public.claim_snake_checkpoint_v2(other_player,attempt,125,1,true);
  RAISE EXCEPTION 'Cross-account retry accepted';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM='Cross-account retry accepted' THEN RAISE; END IF;
 END;
 IF (SELECT sum(amount) FROM public.xp_ledger WHERE user_id=player AND source_key='grass-snake:daily-improvement')<>3 THEN
  RAISE EXCEPTION 'Unexpected daily XP sum';
 END IF;
 UPDATE public.snake_daily_records SET utc_day=day_utc-1 WHERE user_id=player;
 INSERT INTO public.reward_attempts(user_id,game_id,game_version,level_number,created_at)
  VALUES(player,'grass-snake','v2',1,clock_timestamp()-interval '3 minutes') RETURNING id INTO attempt;
 result:=public.claim_snake_checkpoint_v2(player,attempt,60,1,true);
 IF result->>'daily_awarded_xp' IS DISTINCT FROM '0' OR result->>'daily_best_seconds' IS DISTINCT FROM '60' THEN
  RAISE EXCEPTION 'Fresh UTC day failed: %',result;
 END IF;
 INSERT INTO public.reward_attempts(user_id,game_id,game_version,level_number,created_at)
  VALUES(other_player,'grass-snake','v2',1,clock_timestamp()-interval '3 minutes') RETURNING id INTO attempt;
 result:=public.claim_snake_checkpoint_v2(other_player,attempt,30,1,true);
 IF result->>'daily_awarded_xp' IS DISTINCT FROM '0' OR result->>'awarded_xp' IS DISTINCT FROM '3' THEN
  RAISE EXCEPTION 'First-run lifetime reward changed: %',result;
 END IF;
 INSERT INTO public.reward_attempts(user_id,game_id,game_version,level_number,created_at)
  VALUES(other_player,'grass-snake','v2',1,clock_timestamp()-interval '3 minutes') RETURNING id INTO attempt;
 result:=public.claim_snake_checkpoint_v2(other_player,attempt,65,1,true);
 IF result->>'daily_awarded_xp' IS DISTINCT FROM '0' OR result->>'awarded_xp' IS DISTINCT FROM '1' THEN
  RAISE EXCEPTION 'Lifetime and daily milestone double-awarded: %',result;
 END IF;
END;
$$;
ROLLBACK;
