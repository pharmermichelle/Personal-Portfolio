-- Synthetic fixtures for the isolated PostgreSQL stack. The transaction rolls back.
BEGIN;
DO $$
DECLARE
  player uuid := gen_random_uuid();
  other_player uuid := gen_random_uuid();
BEGIN
  IF current_setting('retro.test_only', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'This fixture requires the isolated local database';
  END IF;

  INSERT INTO auth.users(id) VALUES (player), (other_player);
  INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount) VALUES
    (player,'hockey-gear-rush','level-clear:hockey-gear-rush','level-004',49);
  IF EXISTS (SELECT FROM public.player_inventory WHERE user_id=player) THEN
    RAISE EXCEPTION 'Wearable granted below its milestone';
  END IF;

  INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount) VALUES
    (player,'hockey-gear-rush','level-clear:hockey-gear-rush','level-005',1);
  INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount) VALUES
    (player,'hockey-gear-rush','level-clear:hockey-gear-rush','level-005',1)
    ON CONFLICT (user_id,source_key,source_ref) DO NOTHING;
  IF (SELECT array_agg(cosmetic_id ORDER BY cosmetic_id)
      FROM public.player_inventory WHERE user_id=player)
     IS DISTINCT FROM ARRAY['gear-rush-l05','level-shirt-02']::text[] THEN
    RAISE EXCEPTION 'Incorrect or duplicate milestone grants';
  END IF;

  INSERT INTO public.earned_badges(user_id,badge_id) VALUES (player,'acorn-complete');
  PERFORM set_config('request.jwt.claims', json_build_object('sub',player)::text, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.equipped_cosmetics(user_id,slot,cosmetic_id)
    VALUES (player,'shirt','level-shirt-02');
  IF NOT EXISTS (SELECT FROM public.earned_badges WHERE badge_id='acorn-complete') THEN
    RAISE EXCEPTION 'Badge absent for its owner';
  END IF;

  PERFORM set_config('request.jwt.claims', json_build_object('sub',other_player)::text, true);
  IF EXISTS (SELECT FROM public.player_inventory WHERE user_id=player)
     OR EXISTS (SELECT FROM public.earned_badges WHERE user_id=player)
     OR EXISTS (SELECT FROM public.equipped_cosmetics WHERE user_id=player) THEN
    RAISE EXCEPTION 'Other account can see private rewards';
  END IF;
  BEGIN
    INSERT INTO public.equipped_cosmetics(user_id,slot,cosmetic_id)
      VALUES (other_player,'shirt','level-shirt-02');
    RAISE EXCEPTION 'Unearned wearable was equipped';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$$;
ROLLBACK;
