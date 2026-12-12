-- Run only in a fresh disposable PostgreSQL database.
\set ON_ERROR_STOP on
BEGIN;
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
\ir ../../supabase/migrations/20261117161255_create_portfolio_player_accounts_foundation.sql
\ir ../../supabase/migrations/20261118184542_acorn_ascent_reusable_xp_and_cosmetic_rewards.sql
\ir ../../supabase/migrations/20261121185312_retro_universal_game_xp_rules_and_server_claims.sql
\ir ../../supabase/migrations/20261121212549_cheese_ten_level_hat_unlock.sql
\ir ../../supabase/migrations/20261123175457_gear_rush_fifteen_level_wearables.sql

DO $$
DECLARE
  player uuid := gen_random_uuid();
  other_player uuid := gen_random_uuid();
  first_attempt uuid;
  second_attempt uuid;
  game record;
  receipt jsonb;
BEGIN
  INSERT INTO auth.users VALUES (player), (other_player);
  IF has_function_privilege('anon', 'public.claim_catalog_level(uuid,uuid,text,integer)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.claim_catalog_level(uuid,uuid,text,integer)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'public.claim_catalog_level(uuid,uuid,text,integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Reward function execution privileges differ from the server-only contract';
  END IF;
  FOR game IN SELECT * FROM (VALUES ('rink-putt', 10, 14), ('fallen-grid', 30, 18), ('hockey-gear-rush', 15, 15))
       AS expected(game_id, level_number, xp)
  LOOP
    INSERT INTO public.reward_attempts (user_id, game_id, level_number, game_version, created_at)
    VALUES (player, game.game_id, game.level_number, 'v1', clock_timestamp() - interval '1 minute')
    RETURNING id INTO first_attempt;

    BEGIN
      PERFORM public.claim_catalog_level(other_player, first_attempt, game.game_id, game.level_number);
      RAISE EXCEPTION 'Another player redeemed the attempt';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'Challenge unavailable' THEN RAISE; END IF;
    END;

    receipt := public.claim_catalog_level(player, first_attempt, game.game_id, game.level_number);
    IF (receipt->>'awarded_xp')::int IS DISTINCT FROM game.xp THEN
      RAISE EXCEPTION 'Unexpected first-clear receipt for %: %', game.game_id, receipt;
    END IF;

    BEGIN
      PERFORM public.claim_catalog_level(player, first_attempt, game.game_id, game.level_number);
      RAISE EXCEPTION 'A redeemed attempt was accepted twice';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'Challenge unavailable' THEN RAISE; END IF;
    END;

    INSERT INTO public.reward_attempts (user_id, game_id, level_number, game_version, created_at)
    VALUES (player, game.game_id, game.level_number, 'v1', clock_timestamp() - interval '1 minute')
    RETURNING id INTO second_attempt;
    receipt := public.claim_catalog_level(player, second_attempt, game.game_id, game.level_number);
    IF (receipt->>'awarded_xp')::int IS DISTINCT FROM 0
       OR (receipt->>'game_xp_total')::int IS DISTINCT FROM game.xp THEN
      RAISE EXCEPTION 'A fresh replay duplicated XP for %: %', game.game_id, receipt;
    END IF;
  END LOOP;

  IF (SELECT count(*) FROM public.xp_ledger) <> 3 THEN
    RAISE EXCEPTION 'Expected exactly three ledger rows';
  END IF;
END $$;
ROLLBACK;
