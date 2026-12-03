BEGIN;
DO $$
DECLARE
  player uuid := gen_random_uuid();
  alternate uuid := gen_random_uuid();
  today date := (clock_timestamp() AT TIME ZONE 'UTC')::date;
  result jsonb;
BEGIN
  IF current_setting('retro.test_only',true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'This fixture requires the isolated local database';
  END IF;
  INSERT INTO auth.users(id) VALUES (player),(alternate);
  INSERT INTO retro_classics_private.coin_runs(user_id,run_id,play_day,score,completed) VALUES
    (player,gen_random_uuid(),today-1,9,true),
    (player,gen_random_uuid(),today,6,true),
    (player,gen_random_uuid(),today,10,false);
  INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version) VALUES
    (player,'heads-or-tails','classic_daily_play_v1','heads-or-tails:'||today,2,1),
    (player,'heads-or-tails','coin_daily_best_v1','heads-or-tails:'||today||':6',1,1),
    (player,'heads-or-tails','classic_daily_play_v1','heads-or-tails:'||(today-1),2,1);
  IF has_function_privilege('anon','public.retro_coin_record()','EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous access to private records';
  END IF;
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claims',json_build_object('sub',player)::text,true);
  result := public.retro_coin_record();
  IF result IS DISTINCT FROM '{"daily_best":6,"lifetime_best":9,"daily_xp":3}'::jsonb THEN
    RAISE EXCEPTION 'Incorrect Coin account summary: %', result;
  END IF;
  PERFORM set_config('request.jwt.claims',json_build_object('sub',alternate)::text,true);
  result := public.retro_coin_record();
  IF result IS DISTINCT FROM '{"daily_best":null,"lifetime_best":null,"daily_xp":0}'::jsonb THEN
    RAISE EXCEPTION 'Coin account isolation: %', result;
  END IF;
END;
$$;
ROLLBACK;
