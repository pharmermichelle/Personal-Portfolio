-- Read tournament records and credited ledger amounts. Existing Cornhole rules stay unchanged.
CREATE FUNCTION arcade_record_private.cornhole_summary(p_run_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  player uuid := auth.uid();
  today date := (statement_timestamp() AT TIME ZONE 'UTC')::date;
  day_start timestamptz := today::timestamp AT TIME ZONE 'UTC';
  day_end timestamptz := (today + 1)::timestamp AT TIME ZONE 'UTC';
  daily_best integer;
  lifetime_best integer;
  daily_xp bigint;
  run_xp bigint;
  next_stage integer;
BEGIN
  IF player IS NULL THEN
    RAISE EXCEPTION 'Sign in required' USING ERRCODE = '28000';
  END IF;

  SELECT max((response->>'wins')::integer) FILTER (WHERE response->>'xp_day'=today::text),
         max((response->>'wins')::integer)
    INTO daily_best,lifetime_best
    FROM retro_classics_private.cornhole_throw_history WHERE user_id=player;
  lifetime_best := greatest(lifetime_best,
    (SELECT max(wins) FROM retro_classics_private.cornhole_runs WHERE user_id=player),
    (SELECT 5 FROM retro_classics_private.cornhole_achievements WHERE user_id=player AND championships>0));

  SELECT COALESCE(sum(amount) FILTER (WHERE created_at>=day_start AND created_at<day_end),0),
         COALESCE(sum(amount) FILTER (
           WHERE source_key IN ('cornhole_points_v1','cornhole_points_v2')
             AND split_part(source_ref,':',1)=p_run_id::text
             OR source_key IN ('cornhole_placement_v1','cornhole_placement_v2') AND source_ref=p_run_id::text
         ),0)
    INTO daily_xp,run_xp
    FROM public.xp_ledger WHERE user_id=player AND game_id='backyard-cornhole';

  SELECT min(stage) INTO next_stage FROM generate_series(1,5) AS candidates(stage)
    WHERE NOT EXISTS (SELECT FROM retro_classics_private.cornhole_daily_matches m
      WHERE m.user_id=player AND m.play_day=today AND m.stage=candidates.stage);
  RETURN jsonb_build_object('daily_best',daily_best,'lifetime_best',lifetime_best,
    'daily_xp',daily_xp,'run_xp',run_xp,'next_stage',next_stage);
END;
$$;

REVOKE ALL ON FUNCTION arcade_record_private.cornhole_summary(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION arcade_record_private.cornhole_summary(uuid) TO authenticated;

CREATE FUNCTION public.retro_cornhole_record(p_run_id uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT arcade_record_private.cornhole_summary(p_run_id) $$;
REVOKE ALL ON FUNCTION public.retro_cornhole_record(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.retro_cornhole_record(uuid) TO authenticated;
