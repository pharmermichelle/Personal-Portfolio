BEGIN;
DO $$
DECLARE
  player uuid := gen_random_uuid();
  other_player uuid := gen_random_uuid();
  tournament uuid := gen_random_uuid();
  previous_tournament uuid := gen_random_uuid();
  today date := (clock_timestamp() AT TIME ZONE 'UTC')::date;
  result jsonb;
BEGIN
  IF current_setting('retro.test_only',true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'Use the isolated local database';
  END IF;
  INSERT INTO auth.users(id) VALUES (player),(other_player);
  INSERT INTO retro_classics_private.cornhole_throw_history(user_id,run_id,seq,angle,power,response) VALUES
    (player,tournament,1,0,50,jsonb_build_object('wins',2,'xp_day',today)),
    (player,previous_tournament,1,0,50,jsonb_build_object('wins',4,'xp_day',today-1));
  INSERT INTO retro_classics_private.cornhole_daily_matches(user_id,play_day,stage,run_id,attempt) VALUES
    (player,today,1,tournament,1),(player,today,2,tournament,2),(player,today-1,3,previous_tournament,3);
  INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version,created_at) VALUES
    (player,'backyard-cornhole','cornhole_points_v2',tournament||':1',4,2,today::timestamp AT TIME ZONE 'UTC'),
    (player,'backyard-cornhole','cornhole_placement_v2',tournament::text,2,2,today::timestamp AT TIME ZONE 'UTC'),
    (player,'backyard-cornhole','cornhole_points_v1',previous_tournament||':1',9,1,(today-1)::timestamp AT TIME ZONE 'UTC'),
    (player,'backyard-cornhole','cornhole_points_v2',previous_tournament||':2',3,2,today::timestamp AT TIME ZONE 'UTC');
  IF has_function_privilege('anon','public.retro_cornhole_record(uuid)','EXECUTE') THEN
    RAISE EXCEPTION 'Private Cornhole records are publicly accessible';
  END IF;
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claims',json_build_object('sub',player)::text,true);
  result := public.retro_cornhole_record(tournament);
  IF result IS DISTINCT FROM '{"daily_best":2,"lifetime_best":4,"daily_xp":9,"run_xp":6,"next_stage":3}'::jsonb THEN
    RAISE EXCEPTION 'Incorrect Cornhole summary: %',result;
  END IF;
  PERFORM set_config('request.jwt.claims',json_build_object('sub',other_player)::text,true);
  result := public.retro_cornhole_record(tournament);
  IF result IS DISTINCT FROM '{"daily_best":null,"lifetime_best":null,"daily_xp":0,"run_xp":0,"next_stage":1}'::jsonb THEN
    RAISE EXCEPTION 'Incorrect Cornhole account isolation: %',result;
  END IF;
END;
$$;
ROLLBACK;
