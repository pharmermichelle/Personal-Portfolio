-- Keep daily records private. Only the versioned service-role checkpoint writes to this table.
CREATE TABLE public.snake_daily_records (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 utc_day date NOT NULL,
 best_seconds integer NOT NULL CHECK (best_seconds BETWEEN 30 AND 18000),
 PRIMARY KEY (user_id,utc_day)
);
ALTER TABLE public.snake_daily_records ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.snake_daily_records FROM PUBLIC,anon,authenticated;

-- Keep credited totals and the final response available across a lost network response.
ALTER TABLE public.snake_run_attempt_state
 ADD COLUMN confirmed_xp integer NOT NULL DEFAULT 0 CHECK(confirmed_xp>=0),
 ADD COLUMN final_bugs integer,
 ADD COLUMN final_receipt jsonb;

CREATE OR REPLACE FUNCTION public.claim_snake_checkpoint_v2(p_user uuid, p_attempt uuid, p_seconds integer, p_bugs integer, p_final boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
 a public.reward_attempts%ROWTYPE;
 snapshot public.snake_run_attempt_state%ROWTYPE;
 oldbest integer;
 oldruns integer;
 threshold integer;
 milestone integer;
 gained integer:=0;
 credited integer;
 game_total bigint;
 all_total bigint;
 actual_duration numeric;
 finalbest integer;
 is_first boolean:=false;
 play_day date;
 prior_daily integer;
 next_daily integer;
 daily_gained integer:=0;
 lifetime_threshold integer;
 receipt jsonb;
BEGIN
 IF p_user IS NULL OR p_attempt IS NULL OR p_seconds IS NULL OR p_bugs IS NULL OR p_final IS NULL
 OR p_seconds<0 OR p_seconds>18000 OR p_bugs<0 OR p_bugs>576 THEN
  RAISE EXCEPTION 'Invalid Snake checkpoint';
 END IF;
 SELECT * INTO a FROM public.reward_attempts
 WHERE id=p_attempt AND user_id=p_user AND game_id='grass-snake'
 AND game_version='v2' AND level_number=1 FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Snake challenge expired or completed'; END IF;
 IF a.redeemed_at IS NOT NULL THEN
  IF p_final THEN
   SELECT final_receipt INTO receipt FROM public.snake_run_attempt_state
   WHERE attempt_id=p_attempt AND user_id=p_user AND last_seconds=p_seconds AND final_bugs=p_bugs;
   IF receipt IS NOT NULL THEN RETURN receipt; END IF;
  END IF;
  RAISE EXCEPTION 'Snake challenge expired or completed';
 END IF;
 IF a.expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'Snake challenge expired or completed'; END IF;
 actual_duration:=EXTRACT(EPOCH FROM clock_timestamp()-a.created_at);
 IF p_seconds>floor(actual_duration)::integer+2 OR (p_seconds>=10 AND actual_duration<8)
 THEN RAISE EXCEPTION 'Elapsed time could not be validated'; END IF;

 INSERT INTO public.snake_run_records(user_id,best_seconds,completed_runs)
 VALUES(p_user,0,0) ON CONFLICT(user_id) DO NOTHING;
 SELECT best_seconds,completed_runs INTO oldbest,oldruns
 FROM public.snake_run_records WHERE user_id=p_user FOR UPDATE;

 SELECT * INTO snapshot FROM public.snake_run_attempt_state
 WHERE attempt_id=p_attempt FOR UPDATE;
 IF NOT FOUND THEN
   INSERT INTO public.snake_run_attempt_state(attempt_id,user_id,initial_best,initial_runs)
   VALUES(p_attempt,p_user,oldbest,oldruns);
   SELECT * INTO snapshot FROM public.snake_run_attempt_state WHERE attempt_id=p_attempt FOR UPDATE;
   is_first:=true;
 END IF;
 IF snapshot.completed OR snapshot.user_id<>p_user OR p_seconds<snapshot.last_seconds THEN
  RAISE EXCEPTION 'Invalid or reversed checkpoint'; END IF;
 threshold:=CASE WHEN snapshot.initial_runs=0 THEN 10
                 ELSE greatest(60,((snapshot.initial_best/10)+1)*10) END;
 lifetime_threshold:=threshold;
 FOR milestone IN
   SELECT generate_series(greatest(threshold,((snapshot.last_seconds/10)+1)*10),(p_seconds/10)*10,10)
 LOOP
  INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
  VALUES(p_user,'grass-snake','grass-snake:survival','second-'||lpad(milestone::text,5,'0'),1,1)
  ON CONFLICT(user_id,source_key,source_ref) DO NOTHING
  RETURNING amount INTO credited;
  gained:=gained+coalesce(credited,0);
 END LOOP;
 finalbest:=greatest(oldbest,p_seconds);
 UPDATE public.snake_run_attempt_state
 SET last_seconds=p_seconds,completed=p_final WHERE attempt_id=p_attempt;
 UPDATE public.snake_run_records
 SET best_seconds=finalbest,
 completed_runs=completed_runs+CASE WHEN is_first THEN 1 ELSE 0 END,
 updated_at=clock_timestamp() WHERE user_id=p_user;
 IF p_final THEN
  play_day:=(clock_timestamp() AT TIME ZONE 'UTC')::date;
  SELECT best_seconds INTO prior_daily FROM public.snake_daily_records
   WHERE user_id=p_user AND utc_day=play_day;
  next_daily:=prior_daily;
  IF p_seconds>=30 THEN
   -- The lifetime account row is already locked, serializing both reward paths.
   IF prior_daily IS NOT NULL THEN
    WITH recorded AS (
     INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
     SELECT p_user,'grass-snake','grass-snake:daily-improvement',play_day::text||':'||tier,1,1
       FROM unnest(ARRAY[60,90,120]) AS tiers(tier)
       WHERE tier>prior_daily AND tier<=p_seconds AND tier<lifetime_threshold
       ON CONFLICT(user_id,source_key,source_ref) DO NOTHING RETURNING amount
    ) SELECT count(*) INTO daily_gained FROM recorded;
   END IF;
   next_daily:=greatest(prior_daily,p_seconds);
   INSERT INTO public.snake_daily_records(user_id,utc_day,best_seconds)
    VALUES(p_user,play_day,next_daily)
    ON CONFLICT(user_id,utc_day) DO UPDATE SET best_seconds=excluded.best_seconds;
  END IF;
  UPDATE public.reward_attempts SET redeemed_at=clock_timestamp() WHERE id=p_attempt;
 END IF;
 SELECT coalesce(sum(amount),0) INTO game_total FROM public.xp_ledger WHERE user_id=p_user AND game_id='grass-snake';
 SELECT coalesce(sum(amount),0) INTO all_total FROM public.xp_ledger WHERE user_id=p_user;
 receipt:=jsonb_build_object('accepted',true,'awarded_xp',gained+daily_gained,'daily_awarded_xp',daily_gained,
 'run_xp',snapshot.confirmed_xp+gained+daily_gained,
 'daily_best_seconds',next_daily,'best_seconds',finalbest,
 'completed_runs',oldruns+CASE WHEN is_first THEN 1 ELSE 0 END,
 'game_xp_total',game_total,'overall_xp_total',all_total,'final',p_final,
 'verification','server-timed-not-physics-verified');
 UPDATE public.snake_run_attempt_state
 SET confirmed_xp=snapshot.confirmed_xp+gained+daily_gained,
     final_bugs=CASE WHEN p_final THEN p_bugs END,
     final_receipt=CASE WHEN p_final THEN receipt END
 WHERE attempt_id=p_attempt;
 RETURN receipt;
END
$function$
;
REVOKE ALL ON FUNCTION public.claim_snake_checkpoint_v2(uuid,uuid,integer,integer,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_snake_checkpoint_v2(uuid,uuid,integer,integer,boolean) TO service_role;
