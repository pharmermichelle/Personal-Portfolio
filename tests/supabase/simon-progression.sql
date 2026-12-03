-- Run only in an isolated stack after applying the migration. All fixtures roll back.
BEGIN;
DO $$
BEGIN
  IF current_setting('retro.test_only', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'This fixture requires the isolated local database';
  END IF;
END;
$$;

CREATE FUNCTION pg_temp.simon_clear(player uuid, run_id uuid, target integer)
RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE
  result jsonb;
  cues integer[];
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub',player)::text,true);
  FOR n IN 1..target LOOP
    result := public.retro_simon_progress('prepare',run_id,n);
    IF result->>'status' <> 'ready' THEN RAISE EXCEPTION 'Round could not be prepared: %', result; END IF;
    SELECT array_agg(value::integer ORDER BY ord) INTO cues
      FROM jsonb_array_elements_text(result->'sequence') WITH ORDINALITY AS x(value,ord);
    UPDATE simon_private.runs SET ready_at=clock_timestamp() - interval '1 second'
      WHERE user_id=player AND simon_private.runs.run_id=simon_clear.run_id;
    result := public.retro_simon_progress('submit',run_id,n,cues);
    IF result->>'status' <> 'cleared' THEN RAISE EXCEPTION 'Round could not be cleared: %', result; END IF;
  END LOOP;
  RETURN result;
END;
$$;

DO $$
DECLARE
  player uuid := gen_random_uuid();
  other_player uuid := gen_random_uuid();
  first_run uuid := gen_random_uuid();
  replay uuid := gen_random_uuid();
  current_utc date := (clock_timestamp() AT TIME ZONE 'UTC')::date;
  expected integer[] := ARRAY[2,5,3,4,0,3];
  milestones integer[] := ARRAY[10,15,18,22,20,25];
  result jsonb;
BEGIN
  INSERT INTO auth.users(id) VALUES (player),(other_player);
  FOR i IN 1..cardinality(milestones) LOOP
    result := pg_temp.simon_clear(player, CASE WHEN i=1 THEN first_run ELSE gen_random_uuid() END, milestones[i]);
    IF (result->>'run_xp')::integer <> expected[i] THEN
      RAISE EXCEPTION 'Round % expected % XP, got %', milestones[i],expected[i],result;
    END IF;
  END LOOP;

  result := pg_temp.simon_clear(player,replay,25);
  IF result->>'run_xp' <> '0' OR result->>'daily_xp' <> '17'
    OR result->>'lifetime_best' <> '25' THEN RAISE EXCEPTION 'Equal replay or totals: %', result; END IF;
  result := public.retro_simon_progress('submit',first_run,10);
  IF result->>'run_xp' <> '2' OR result->>'daily_xp' <> '17' THEN
    RAISE EXCEPTION 'Retry did not recover confirmed run totals: %', result;
  END IF;
  IF (SELECT sum(amount) FROM public.xp_ledger WHERE user_id=player AND game_id='simon-says') <> 17 THEN
    RAISE EXCEPTION 'Ledger does not match the reward contract';
  END IF;

  PERFORM set_config('request.jwt.claims',json_build_object('sub',other_player)::text,true);
  result := public.retro_simon_progress('record');
  IF result->>'lifetime_best' <> '0' OR result->>'daily_xp' <> '0' THEN RAISE EXCEPTION 'Account isolation'; END IF;
  IF (public.retro_simon_progress('submit',first_run,10)->>'status') <> 'run_required' THEN
    RAISE EXCEPTION 'A foreign run could be submitted';
  END IF;
  IF has_function_privilege('anon','public.retro_simon_progress(text,uuid,integer,integer[])','execute')
     OR has_table_privilege('authenticated','simon_private.runs','select') THEN
    RAISE EXCEPTION 'Private progression API permissions';
  END IF;

  INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
    VALUES(other_player,'simon-says','classic_daily_play_v1','simon-says:'||current_utc,2,1);
  result := pg_temp.simon_clear(other_player,gen_random_uuid(),10);
  IF result->>'run_xp' <> '0' OR result->>'daily_xp' <> '2' THEN RAISE EXCEPTION 'Legacy base paid twice'; END IF;

  UPDATE simon_private.daily SET play_day=current_utc-1 WHERE user_id=player;
  UPDATE simon_private.runs SET play_day=current_utc-1 WHERE user_id=player;
  UPDATE public.xp_ledger SET source_ref=replace(source_ref,current_utc::text,(current_utc-1)::text)
    WHERE user_id=player AND game_id='simon-says';
  PERFORM set_config('request.jwt.claims',json_build_object('sub',player)::text,true);
  result := public.retro_simon_progress('record');
  IF result->>'daily_best' <> '0' OR result->>'daily_xp' <> '0' OR result->>'lifetime_best' <> '25' THEN
    RAISE EXCEPTION 'UTC rollover did not preserve lifetime best: %', result;
  END IF;
  IF (public.retro_simon_progress('submit',first_run,10)->>'status') <> 'day_changed' THEN
    RAISE EXCEPTION 'An old run survived the UTC boundary';
  END IF;
  result := pg_temp.simon_clear(player,gen_random_uuid(),10);
  IF result->>'run_xp' <> '2' OR result->>'lifetime_best' <> '25' THEN
    RAISE EXCEPTION 'New-day requalification failed: %', result;
  END IF;

  replay := gen_random_uuid();
  result := public.retro_simon_progress('prepare',replay,1);
  IF public.retro_simon_progress('submit',replay,1,ARRAY[(result->'sequence'->>0)::integer])->>'status' <> 'too_soon' THEN
    RAISE EXCEPTION 'Minimum playback duration was bypassed';
  END IF;
  UPDATE simon_private.runs SET ready_at=clock_timestamp() - interval '1 second' WHERE run_id=replay;
  IF public.retro_simon_progress('submit',replay,1,ARRAY[((result->'sequence'->>0)::integer+1)%4])->>'status' <> 'lost' THEN
    RAISE EXCEPTION 'Incorrect response did not end the run';
  END IF;
END;
$$;
ROLLBACK;
