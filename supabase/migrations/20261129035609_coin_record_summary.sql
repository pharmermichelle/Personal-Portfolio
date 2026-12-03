-- Read existing authenticated Coin progression without changing reward calculation.
CREATE SCHEMA arcade_record_private;
REVOKE ALL ON SCHEMA arcade_record_private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA arcade_record_private TO authenticated;

CREATE FUNCTION arcade_record_private.coin_summary() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  player uuid := auth.uid();
  today date := (statement_timestamp() AT TIME ZONE 'UTC')::date;
  day_ref text := 'heads-or-tails:' || today::text;
  daily_best integer;
  lifetime_best integer;
  daily_xp bigint;
BEGIN
  IF player IS NULL THEN
    RAISE EXCEPTION 'Sign in required' USING ERRCODE = '28000';
  END IF;

  SELECT max(r.score) FILTER (WHERE r.play_day=today), max(r.score)
    INTO daily_best,lifetime_best
    FROM retro_classics_private.coin_runs r WHERE r.user_id=player AND r.completed;
  SELECT COALESCE(sum(x.amount),0) INTO daily_xp FROM public.xp_ledger x
    WHERE x.user_id=player AND x.game_id='heads-or-tails'
      AND ((x.source_key='classic_daily_play_v1' AND x.source_ref=day_ref)
        OR (x.source_key='coin_daily_best_v1' AND left(x.source_ref,length(day_ref)+1)=day_ref||':'));
  RETURN jsonb_build_object('daily_best',daily_best,'lifetime_best',lifetime_best,'daily_xp',daily_xp);
END;
$$;

REVOKE ALL ON FUNCTION arcade_record_private.coin_summary() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION arcade_record_private.coin_summary() TO authenticated;

CREATE FUNCTION public.retro_coin_record() RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT arcade_record_private.coin_summary() $$;
REVOKE ALL ON FUNCTION public.retro_coin_record() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.retro_coin_record() TO authenticated;
