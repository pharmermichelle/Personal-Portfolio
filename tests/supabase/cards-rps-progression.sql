BEGIN;
DO $$
DECLARE
  player uuid := gen_random_uuid();
  alternate uuid := gen_random_uuid();
  today date := (clock_timestamp() AT TIME ZONE 'UTC')::date;
  game text;
  test_run uuid;
  result jsonb;
  first_move jsonb;
  scores integer[] := ARRAY[3,3,2,8];
  expected_xp integer[];
  i integer;
BEGIN
  IF current_setting('retro.test_only',true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'Use the isolated local database';
  END IF;
  INSERT INTO auth.users(id) VALUES (player),(alternate);
  IF has_function_privilege('anon','public.retro_classic_match_progress(text,text,uuid,integer,integer)','EXECUTE')
    OR has_table_privilege('authenticated','classic_match_private.runs','SELECT') THEN
    RAISE EXCEPTION 'Account proof is exposed';
  END IF;

  FOREACH game IN ARRAY ARRAY['higher-or-lower','rock-paper-scissors'] LOOP
    expected_xp := ARRAY[2,0,0,CASE WHEN game='higher-or-lower' THEN 3 ELSE 2 END];
    test_run := gen_random_uuid();
    SET LOCAL ROLE authenticated;
    PERFORM set_config('request.jwt.claims',json_build_object('sub',player)::text,true);
    result := public.retro_classic_match_progress(game,'start',test_run);
    IF result->>'status' IS DISTINCT FROM 'ready' OR
      (game='higher-or-lower' AND (result->>'current_card' IS NULL OR result ? 'deck')) THEN
      RAISE EXCEPTION 'Unexpected start: %',result;
    END IF;
    IF public.retro_classic_match_progress(game,'complete',test_run)->>'status' IS DISTINCT FROM 'incomplete'
      OR public.retro_classic_match_progress(game,'play',test_run,2,1)->>'status' IS DISTINCT FROM 'wrong_turn' THEN
      RAISE EXCEPTION 'Invalid sequencing accepted';
    END IF;
    first_move := public.retro_classic_match_progress(game,'play',test_run,1,1);
    IF first_move->>'status' IS DISTINCT FROM 'played'
      OR public.retro_classic_match_progress(game,'play',test_run,1,1) IS DISTINCT FROM first_move THEN
      RAISE EXCEPTION 'Move retry redrew an outcome';
    END IF;
    RESET ROLE;

    FOR i IN 1..array_length(scores,1) LOOP
      test_run := gen_random_uuid();
      INSERT INTO classic_match_private.runs(user_id,game_id,run_id,play_day,started_at,turns,score) VALUES
        (player,game,test_run,today,clock_timestamp()-interval '1 minute',10,scores[i]);
      SET LOCAL ROLE authenticated;
      result := public.retro_classic_match_progress(game,'complete',test_run);
      IF (result->>'run_xp')::integer IS DISTINCT FROM expected_xp[i]
        OR (result->>'daily_best')::integer IS DISTINCT FROM (CASE WHEN i=4 THEN 8 ELSE 3 END)
        OR public.retro_classic_match_progress(game,'complete',test_run) IS DISTINCT FROM result THEN
        RAISE EXCEPTION 'Unexpected award or duplicate for % attempt %: %',game,i,result;
      END IF;
      RESET ROLE;
    END LOOP;

    UPDATE classic_match_private.records SET play_day=today-1 WHERE user_id=player AND game_id=game;
    UPDATE public.xp_ledger SET source_ref=replace(source_ref,today::text,(today-1)::text)
      WHERE user_id=player AND game_id=game;
    SET LOCAL ROLE authenticated;
    result := public.retro_classic_match_progress(game,'record');
    IF result->>'daily_best' IS NOT NULL OR result->>'lifetime_best' IS DISTINCT FROM '8'
      OR result->>'daily_xp' IS DISTINCT FROM '0' THEN
      RAISE EXCEPTION 'Daily rollover lost lifetime record or retained daily credit: %',result;
    END IF;
    -- An existing timing-era ledger row still owns the current day's base reward.
    RESET ROLE;
    test_run := gen_random_uuid();
    INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
      VALUES (player,game,'classic_daily_play_v1',game||':'||today,2,1);
    INSERT INTO classic_match_private.runs(user_id,game_id,run_id,play_day,started_at,turns,score) VALUES
      (player,game,test_run,today,clock_timestamp()-interval '1 minute',10,6);
    SET LOCAL ROLE authenticated;
    result := public.retro_classic_match_progress(game,'complete',test_run);
    -- The legacy base receipt remains unique, but new verified score bands can still earn XP.
    IF result->>'run_xp' IS DISTINCT FROM (CASE WHEN game='higher-or-lower' THEN '2' ELSE '1' END)
      OR result->>'daily_xp' IS DISTINCT FROM (CASE WHEN game='higher-or-lower' THEN '4' ELSE '3' END)
      OR result->>'daily_best' IS DISTINCT FROM '6' OR result->>'lifetime_best' IS DISTINCT FROM '8' THEN
      RAISE EXCEPTION 'Cutover failed to preserve existing awards or records: %',result;
    END IF;
    -- Legacy tabs remain supported; an existing base receipt must not be awarded twice.
    result := public.retro_classic_daily_xp(game,'start');
    IF result->>'status' IS DISTINCT FROM 'already_awarded'
      OR result->>'awarded_xp' IS DISTINCT FROM '0' THEN
      RAISE EXCEPTION 'Legacy route duplicated a current-day base receipt for %: %',game,result;
    END IF;
    PERFORM set_config('request.jwt.claims',json_build_object('sub',alternate)::text,true);
    result := public.retro_classic_match_progress(game,'record');
    IF result->>'lifetime_best' IS NOT NULL
      OR public.retro_classic_match_progress(game,'complete',test_run)->>'status' IS DISTINCT FROM 'start_required' THEN
      RAISE EXCEPTION 'Cross-account data visible: %',result;
    END IF;
    RESET ROLE;
  END LOOP;
END;
$$;
ROLLBACK;
