-- Simon rewards come from validated rounds rather than the shared timing-only claim.
CREATE SCHEMA simon_private;
REVOKE ALL ON SCHEMA simon_private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA simon_private TO authenticated;

CREATE TABLE simon_private.runs (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  run_id uuid NOT NULL,
  play_day date NOT NULL,
  cues integer[] NOT NULL DEFAULT '{}',
  cleared integer NOT NULL DEFAULT 0 CHECK (cleared BETWEEN 0 AND 40),
  ready_at timestamptz,
  ended boolean NOT NULL DEFAULT false,
  xp integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, run_id)
);
CREATE INDEX simon_runs_account_day ON simon_private.runs(user_id, play_day);

CREATE TABLE simon_private.daily (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  play_day date NOT NULL,
  best integer NOT NULL CHECK (best BETWEEN 1 AND 40),
  bonus_xp integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, play_day)
);

CREATE TABLE simon_private.lifetime (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  best integer NOT NULL CHECK (best BETWEEN 1 AND 40)
);

ALTER TABLE simon_private.runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE simon_private.daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE simon_private.lifetime ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA simon_private FROM PUBLIC, anon, authenticated;

CREATE FUNCTION simon_private.progress(
  p_action text, p_run_id uuid, p_round integer, p_input integer[]
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_now timestamptz;
  v_day date;
  v_ref text;
  v_run simon_private.runs%ROWTYPE;
  v_best integer;
  v_lifetime integer;
  v_bonus integer;
  v_base boolean;
  v_award integer := 0;
  v_status text := 'ready';
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Sign in required' USING ERRCODE = '28000';
  END IF;
  IF p_action IS NULL OR p_action NOT IN ('record', 'prepare', 'submit')
    OR (p_action <> 'record' AND (
      p_run_id IS NULL OR p_round IS NULL OR p_round NOT BETWEEN 1 AND 40
    )) THEN
    RAISE EXCEPTION 'Invalid Simon request' USING ERRCODE = '22023';
  END IF;

  -- Serialize the user's reward decisions across runs and devices.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('simon:' || v_user::text, 0));
  v_now := clock_timestamp();
  v_day := (v_now AT TIME ZONE 'UTC')::date;
  v_ref := 'simon-says:' || v_day::text;

  SELECT d.best, d.bonus_xp INTO v_best, v_bonus
    FROM simon_private.daily d WHERE d.user_id = v_user AND d.play_day = v_day;
  v_best := COALESCE(v_best, 0);
  v_bonus := COALESCE(v_bonus, 0);
  SELECT l.best INTO v_lifetime FROM simon_private.lifetime l WHERE l.user_id = v_user;
  v_lifetime := COALESCE(v_lifetime, 0);
  SELECT EXISTS (
    SELECT FROM public.xp_ledger
    WHERE user_id = v_user AND source_key = 'classic_daily_play_v1' AND source_ref = v_ref
  ) INTO v_base;

  IF p_action <> 'record' THEN
    SELECT * INTO v_run FROM simon_private.runs WHERE user_id = v_user AND run_id = p_run_id;
    IF NOT FOUND THEN
      IF p_action <> 'prepare' OR p_round <> 1 THEN
        RETURN jsonb_build_object('status', 'run_required');
      END IF;
      DELETE FROM simon_private.runs WHERE user_id = v_user AND play_day < v_day;
      IF (SELECT count(*) FROM simon_private.runs WHERE user_id = v_user AND play_day = v_day) >= 250 THEN
        RETURN jsonb_build_object('status', 'attempt_limit');
      END IF;
      INSERT INTO simon_private.runs(user_id,run_id,play_day)
        VALUES (v_user,p_run_id,v_day) RETURNING * INTO v_run;
    END IF;
    IF v_run.play_day <> v_day THEN
      RETURN jsonb_build_object('status', 'day_changed');
    END IF;

    IF p_action = 'submit' AND p_round <= v_run.cleared THEN
      v_status := 'cleared';
    ELSIF v_run.ended THEN
      v_status := 'lost';
    ELSIF p_round <> v_run.cleared + 1 THEN
      RETURN jsonb_build_object('status', 'wrong_round');
    ELSIF p_action = 'prepare' THEN
      IF cardinality(v_run.cues) < p_round THEN
        UPDATE simon_private.runs
          SET cues = array_append(cues, floor(random() * 4)::integer),
              ready_at = v_now + interval '650 milliseconds' * p_round
          WHERE user_id = v_user AND run_id = p_run_id RETURNING * INTO v_run;
      END IF;
    ELSE
      IF cardinality(v_run.cues) <> p_round THEN
        RETURN jsonb_build_object('status', 'wrong_round');
      END IF;
      IF v_now < v_run.ready_at THEN
        RETURN jsonb_build_object('status', 'too_soon');
      END IF;
      IF p_input IS NULL OR cardinality(p_input) NOT BETWEEN 1 AND p_round
        OR array_ndims(p_input) <> 1 OR array_lower(p_input, 1) <> 1
        OR array_position(p_input, NULL) IS NOT NULL
        OR EXISTS (SELECT FROM unnest(p_input) AS c(color) WHERE color NOT BETWEEN 0 AND 3) THEN
        RAISE EXCEPTION 'Invalid Simon response' USING ERRCODE = '22023';
      END IF;
      IF p_input <> v_run.cues[1:cardinality(p_input)] THEN
        UPDATE simon_private.runs SET ended = true WHERE user_id = v_user AND run_id = p_run_id;
        v_status := 'lost';
      ELSIF cardinality(p_input) <> p_round THEN
        RETURN jsonb_build_object('status', 'incomplete');
      ELSE
        IF p_round = 10 AND NOT v_base THEN
          INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
            VALUES (v_user,'simon-says','classic_daily_play_v1',v_ref,2,1)
            ON CONFLICT (user_id,source_key,source_ref) DO NOTHING RETURNING amount INTO v_award;
          v_base := true;
        ELSIF p_round > 10 AND p_round > v_best THEN
          INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
            VALUES (v_user,'simon-says','simon_daily_round_v1',v_ref || ':' || p_round::text,1,1)
            ON CONFLICT (user_id,source_key,source_ref) DO NOTHING RETURNING amount INTO v_award;
          v_bonus := v_bonus + COALESCE(v_award, 0);
        END IF;

        IF p_round > v_best THEN
          v_best := p_round;
          INSERT INTO simon_private.daily(user_id,play_day,best,bonus_xp)
            VALUES (v_user,v_day,v_best,v_bonus)
            ON CONFLICT (user_id,play_day) DO UPDATE SET best = excluded.best, bonus_xp = excluded.bonus_xp;
        END IF;
        IF p_round > v_lifetime THEN
          v_lifetime := p_round;
          INSERT INTO simon_private.lifetime(user_id,best) VALUES (v_user,v_lifetime)
            ON CONFLICT (user_id) DO UPDATE SET best = excluded.best;
        END IF;
        UPDATE simon_private.runs SET cleared = p_round, xp = xp + COALESCE(v_award, 0)
          WHERE user_id = v_user AND run_id = p_run_id RETURNING * INTO v_run;
        v_status := 'cleared';
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'status', v_status,
    'sequence', CASE WHEN p_action = 'prepare' AND v_status = 'ready' THEN v_run.cues END,
    'cleared', COALESCE(v_run.cleared, 0),
    'run_xp', COALESCE(v_run.xp, 0),
    'daily_best', v_best,
    'lifetime_best', v_lifetime,
    'daily_xp', v_bonus + CASE WHEN v_base THEN 2 ELSE 0 END,
    'base_earned', v_base,
    'day', v_day
  );
END;
$$;

REVOKE ALL ON FUNCTION simon_private.progress(text,uuid,integer,integer[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION simon_private.progress(text,uuid,integer,integer[]) TO authenticated;

CREATE FUNCTION public.retro_simon_progress(
  p_action text, p_run_id uuid DEFAULT NULL, p_round integer DEFAULT NULL, p_input integer[] DEFAULT NULL
) RETURNS jsonb
LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$
  SELECT simon_private.progress(p_action,p_run_id,p_round,p_input);
$$;
REVOKE ALL ON FUNCTION public.retro_simon_progress(text,uuid,integer,integer[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.retro_simon_progress(text,uuid,integer,integer[]) TO authenticated;

-- Remove only Simon from the legacy path. Reuse its ledger key in the new RPC.
CREATE OR REPLACE FUNCTION public.retro_classic_daily_xp(p_game_id text, p_action text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 v_user uuid:=auth.uid(); v_day date:=(clock_timestamp() at time zone 'UTC')::date;
 v_started timestamptz; v_amount integer; v_ref text;
begin
 if v_user is null then raise exception 'Sign in required' using errcode='28000'; end if;
 if p_game_id is null or p_game_id not in ('heads-or-tails','higher-or-lower','rock-paper-scissors','tic-tac-toe','five-dice-challenge','memory-match','four-in-a-row','2048','minesweeper','word-scramble','hangman','reaction-time') or p_action is null or p_action not in ('start','complete') then raise exception 'Invalid classic request' using errcode='22023'; end if;
 v_ref:=p_game_id||':'||v_day::text;
 if exists(select 1 from public.xp_ledger where user_id=v_user and source_key='classic_daily_play_v1' and source_ref=v_ref) then
 return jsonb_build_object('status','already_awarded','awarded_xp',0); end if;
 if p_action='start' then
 insert into retro_classics_private.daily_runs(user_id,game_id,play_day) values(v_user,p_game_id,v_day) on conflict do nothing;
 return jsonb_build_object('status','started','awarded_xp',0);
 end if;
 select started_at into v_started from retro_classics_private.daily_runs where user_id=v_user and game_id=p_game_id and play_day=v_day for update;
 if not found then return jsonb_build_object('status','start_required','awarded_xp',0); end if;
 if clock_timestamp()-v_started < interval '10 seconds' then return jsonb_build_object('status','too_soon','awarded_xp',0); end if;
 insert into public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
 values(v_user,p_game_id,'classic_daily_play_v1',v_ref,2,1)
 on conflict(user_id,source_key,source_ref) do nothing returning amount into v_amount;
 return jsonb_build_object('status',case when v_amount is null then 'already_awarded' else 'awarded' end,'awarded_xp',coalesce(v_amount,0));
end; $function$;
