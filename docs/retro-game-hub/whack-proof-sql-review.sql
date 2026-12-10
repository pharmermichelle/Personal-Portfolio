-- REVIEW-ONLY: not a migration; requires isolated PostgreSQL execution and explicit deployment approval.
-- Designed for Supabase auth, game_xp_rules, xp_ledger. Does not enable rewards.
CREATE SCHEMA whack_proof_private;
REVOKE ALL ON SCHEMA whack_proof_private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA whack_proof_private TO authenticated;

CREATE TABLE whack_proof_private.runs (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  run_id uuid NOT NULL,
  play_day date NOT NULL,
  started_at timestamptz NOT NULL,
  targets jsonb NOT NULL,
  completed boolean NOT NULL DEFAULT false,
  awarded_xp integer NOT NULL DEFAULT 0,
  PRIMARY KEY(user_id,run_id)
);
CREATE INDEX whack_runs_day_idx ON whack_proof_private.runs(user_id,play_day);
CREATE TABLE whack_proof_private.hits (
  user_id uuid NOT NULL,
  run_id uuid NOT NULL,
  target_id text NOT NULL,
  hit_at timestamptz NOT NULL,
  PRIMARY KEY(user_id,run_id,target_id),
  FOREIGN KEY(user_id,run_id) REFERENCES whack_proof_private.runs(user_id,run_id) ON DELETE CASCADE
);
ALTER TABLE whack_proof_private.runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE whack_proof_private.hits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA whack_proof_private FROM PUBLIC,anon,authenticated;

CREATE FUNCTION whack_proof_private.progress(p_run uuid,p_action text,p_target text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  player uuid := auth.uid();
  v_now timestamptz;
  v_day date;
  run whack_proof_private.runs%ROWTYPE;
  target jsonb;
  targets jsonb;
  n_hits integer;
  award integer := 0;
  v_rule public.game_xp_rules%ROWTYPE;
  v_ref text;
  v_is_anonymous boolean;
  v_rule_enabled boolean;
BEGIN
  v_is_anonymous := COALESCE((auth.jwt()->>'is_anonymous')::boolean,false);
  IF player IS NULL OR v_is_anonymous THEN
    RAISE EXCEPTION 'Account required' USING ERRCODE='28000';
  END IF;
  IF p_run IS NULL OR p_action IS NULL OR p_action NOT IN ('start','hit','finish')
     OR (p_action='hit' AND (p_target IS NULL OR length(p_target)>64))
     OR (p_action<>'hit' AND p_target IS NOT NULL) THEN
    RAISE EXCEPTION 'Invalid proof request' USING ERRCODE='22023';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('whack-proof:'||player::text,0));
  v_now := clock_timestamp();
  v_day := (v_now AT TIME ZONE 'UTC')::date;
  SELECT * INTO run FROM whack_proof_private.runs
    WHERE user_id=player AND run_id=p_run FOR UPDATE;
  IF NOT FOUND THEN
    IF p_action<>'start' THEN RETURN jsonb_build_object('status','start_required'); END IF;
    IF (SELECT count(*) FROM whack_proof_private.runs
        WHERE user_id=player AND play_day=v_day)>=100 THEN
      RETURN jsonb_build_object('status','attempt_limit');
    END IF;
    -- Allow 2s for the start RPC to return before the first scheduled target.
    SELECT jsonb_agg(jsonb_build_object('id',i::text,
      'lane',floor(pg_catalog.random()*6)::integer,
      'offset_ms',2000+i*1800,'duration_ms',1600) ORDER BY i)
      INTO targets FROM pg_catalog.generate_series(0,9) AS g(i);
    INSERT INTO whack_proof_private.runs(user_id,run_id,play_day,started_at,targets)
      VALUES(player,p_run,v_day,v_now,targets) RETURNING * INTO run;
  END IF;
  IF p_action='start' THEN
    IF run.play_day<>v_day THEN RETURN jsonb_build_object('status','day_changed'); END IF;
    IF run.completed THEN RETURN jsonb_build_object('status','completed'); END IF;
    RETURN jsonb_build_object('status','ready','starts_at',run.started_at,
      'server_now',v_now,'targets',run.targets);
  END IF;
  IF run.completed AND p_action='finish' THEN
    RETURN jsonb_build_object('status','complete','awarded_xp',run.awarded_xp,'verified_hits',
      (SELECT count(*) FROM whack_proof_private.hits WHERE user_id=player AND run_id=p_run));
  END IF;
  IF run.play_day<>v_day THEN RETURN jsonb_build_object('status','day_changed'); END IF;
  IF run.completed THEN RETURN jsonb_build_object('status','completed'); END IF;
  IF p_action='hit' THEN
    SELECT value INTO target FROM pg_catalog.jsonb_array_elements(run.targets)
      WHERE value->>'id'=p_target LIMIT 1;
    IF target IS NULL THEN RETURN jsonb_build_object('status','invalid_target'); END IF;
    IF EXISTS(SELECT 1 FROM whack_proof_private.hits
        WHERE user_id=player AND run_id=p_run AND target_id=p_target) THEN
      RETURN jsonb_build_object('status','accepted');
    END IF;
    IF v_now < run.started_at + ((target->>'offset_ms')::integer * interval '1 millisecond')
       OR v_now > run.started_at + (((target->>'offset_ms')::integer +
         (target->>'duration_ms')::integer) * interval '1 millisecond') THEN
      RETURN jsonb_build_object('status','outside_window');
    END IF;
    INSERT INTO whack_proof_private.hits(user_id,run_id,target_id,hit_at)
      VALUES(player,p_run,p_target,v_now) ON CONFLICT DO NOTHING;
    RETURN jsonb_build_object('status','accepted');
  END IF;
  IF v_now < run.started_at + interval '20 seconds' THEN
    RETURN jsonb_build_object('status','too_soon');
  END IF;
  SELECT count(*) INTO n_hits FROM whack_proof_private.hits
    WHERE user_id=player AND run_id=p_run;
  SELECT * INTO v_rule FROM public.game_xp_rules WHERE game_id='whack-a-bug';
  v_rule_enabled := FOUND AND COALESCE(v_rule.enabled,false);
  -- Never award while the configured rule is disabled or pending verification.
  IF n_hits>=5 AND v_rule_enabled AND v_rule.verification_tier<>'pending_verifier'
    AND v_rule.base_xp>0 AND v_rule.cap_xp>0 THEN
    v_ref := 'whack-a-bug:'||run.play_day::text;
    WITH receipt AS (
      INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
      VALUES(player,'whack-a-bug','whack_verified_daily_v1',v_ref,
        LEAST(v_rule.base_xp,v_rule.cap_xp),1)
      ON CONFLICT(user_id,source_key,source_ref) DO NOTHING RETURNING amount
    ) SELECT COALESCE(sum(amount),0)::integer INTO award FROM receipt;
  END IF;
  UPDATE whack_proof_private.runs SET completed=true,awarded_xp=award
    WHERE user_id=player AND run_id=p_run;
  RETURN jsonb_build_object('status','complete','awarded_xp',award,'verified_hits',n_hits);
END;
$$;
REVOKE ALL ON FUNCTION whack_proof_private.progress(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION whack_proof_private.progress(uuid,text,text) TO authenticated;
CREATE FUNCTION public.retro_whack_proof(p_run uuid,p_action text,p_target text DEFAULT NULL)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
  SELECT whack_proof_private.progress(p_run,p_action,p_target);
$$;
REVOKE ALL ON FUNCTION public.retro_whack_proof(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.retro_whack_proof(uuid,text,text) TO authenticated;
