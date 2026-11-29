-- Two finite score games share a verified ten-turn run contract.
CREATE SCHEMA classic_match_private;
REVOKE ALL ON SCHEMA classic_match_private FROM PUBLIC,anon,authenticated;
GRANT USAGE ON SCHEMA classic_match_private TO authenticated;

CREATE TABLE classic_match_private.runs (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_id text NOT NULL CHECK (game_id IN ('higher-or-lower','rock-paper-scissors')),
  run_id uuid NOT NULL,
  play_day date NOT NULL,
  started_at timestamptz NOT NULL,
  deck integer[],
  turns integer NOT NULL DEFAULT 0 CHECK (turns BETWEEN 0 AND 10),
  score integer NOT NULL DEFAULT 0 CHECK (score BETWEEN 0 AND 10),
  last_choice integer,
  last_result jsonb,
  completed boolean NOT NULL DEFAULT false,
  run_xp integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id,game_id,run_id)
);
CREATE INDEX classic_match_runs_day ON classic_match_private.runs(user_id,game_id,play_day);

CREATE TABLE classic_match_private.records (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_id text NOT NULL CHECK (game_id IN ('higher-or-lower','rock-paper-scissors')),
  play_day date NOT NULL,
  best integer NOT NULL CHECK (best BETWEEN 0 AND 10),
  PRIMARY KEY (user_id,game_id,play_day)
);
ALTER TABLE classic_match_private.runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE classic_match_private.records ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA classic_match_private FROM PUBLIC,anon,authenticated;

CREATE FUNCTION classic_match_private.progress(
  p_game_id text,p_action text,p_run_id uuid,p_turn integer,p_choice integer
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE
  player uuid := auth.uid();
  v_now timestamptz;
  v_day date;
  day_ref text;
  cards boolean;
  run classic_match_private.runs%ROWTYPE;
  v_deck integer[];
  v_best integer;
  v_lifetime integer;
  v_next integer;
  v_base boolean;
  v_daily_xp bigint;
  thresholds integer[];
  previous_card integer;
  next_card integer;
  opponent integer;
  outcome text;
  v_award integer := 0;
  v_status text := 'ready';
BEGIN
  IF player IS NULL THEN
    RAISE EXCEPTION 'Sign in required' USING ERRCODE='28000';
  END IF;
  IF p_game_id IS NULL OR p_game_id NOT IN ('higher-or-lower','rock-paper-scissors')
    OR p_action IS NULL OR p_action NOT IN ('record','start','play','complete')
    OR (p_action <> 'record' AND p_run_id IS NULL) THEN
    RAISE EXCEPTION 'Invalid Classic request' USING ERRCODE='22023';
  END IF;
  cards := p_game_id='higher-or-lower';
  thresholds := CASE WHEN cards THEN ARRAY[4,6,8,10] ELSE ARRAY[6,8,10] END;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('classic-match:'||p_game_id||':'||player::text,0));
  v_now := clock_timestamp();
  v_day := (v_now AT TIME ZONE 'UTC')::date;
  day_ref := p_game_id||':'||v_day::text;

  SELECT max(best) FILTER (WHERE play_day=v_day), max(best) INTO v_best,v_lifetime
    FROM classic_match_private.records WHERE user_id=player AND game_id=p_game_id;

  IF p_action <> 'record' THEN
    SELECT * INTO run FROM classic_match_private.runs
      WHERE user_id=player AND game_id=p_game_id AND run_id=p_run_id;
    IF NOT FOUND THEN
      IF p_action <> 'start' THEN RETURN jsonb_build_object('status','start_required'); END IF;
      DELETE FROM classic_match_private.runs WHERE user_id=player AND game_id=p_game_id AND play_day<v_day;
      IF (SELECT count(*) FROM classic_match_private.runs WHERE user_id=player AND game_id=p_game_id AND play_day=v_day)>=250 THEN
        RETURN jsonb_build_object('status','attempt_limit');
      END IF;
      IF cards THEN SELECT array_agg(i ORDER BY gen_random_uuid()) INTO v_deck FROM generate_series(0,51) g(i); END IF;
      INSERT INTO classic_match_private.runs(user_id,game_id,run_id,play_day,started_at,deck)
        VALUES(player,p_game_id,p_run_id,v_day,v_now,v_deck) RETURNING * INTO run;
    END IF;
    IF run.play_day<>v_day THEN RETURN jsonb_build_object('status','day_changed'); END IF;

    IF p_action='play' THEN
      IF p_turn IS NULL OR p_turn NOT BETWEEN 1 AND 10 OR p_choice IS NULL
        OR (cards AND p_choice NOT IN (-1,1)) OR (NOT cards AND p_choice NOT BETWEEN 0 AND 2) THEN
        RAISE EXCEPTION 'Invalid Classic move' USING ERRCODE='22023';
      END IF;
      IF p_turn=run.turns AND p_choice=run.last_choice THEN
        RETURN run.last_result;
      END IF;
      IF run.completed OR p_turn<>run.turns+1 THEN RETURN jsonb_build_object('status','wrong_turn'); END IF;
      IF cards THEN
        previous_card := run.deck[p_turn];
        next_card := run.deck[p_turn+1];
        outcome := CASE WHEN next_card%13=previous_card%13 THEN 'tie'
          WHEN sign(next_card%13-previous_card%13)=p_choice THEN 'win' ELSE 'loss' END;
      ELSE
        LOOP
          opponent := get_byte(uuid_send(gen_random_uuid()),0);
          EXIT WHEN opponent<255;
        END LOOP;
        opponent := opponent%3;
        outcome := CASE WHEN p_choice=opponent THEN 'tie'
          WHEN (p_choice-opponent+3)%3=1 THEN 'win' ELSE 'loss' END;
      END IF;
      run.score := run.score + CASE WHEN outcome='win' THEN 1 ELSE 0 END;
      run.last_result := jsonb_build_object('status','played','score',run.score,'outcome',outcome,
        'next_card',next_card,'opponent',opponent);
      UPDATE classic_match_private.runs SET turns=p_turn,score=run.score,last_choice=p_choice,last_result=run.last_result
        WHERE user_id=player AND game_id=p_game_id AND run_id=p_run_id;
      RETURN run.last_result;
    END IF;

    IF p_action='complete' THEN
      IF NOT run.completed THEN
        IF run.turns<>10 THEN RETURN jsonb_build_object('status','incomplete'); END IF;
        IF v_now-run.started_at<interval '10 seconds' THEN RETURN jsonb_build_object('status','too_soon'); END IF;

        WITH awards AS (
          INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
          SELECT player,p_game_id,'classic_daily_play_v1',day_ref,2,1
          UNION ALL
          SELECT player,p_game_id,'classic_score_band_v1',day_ref||':'||band::text,1,1
            FROM unnest(thresholds) AS tiers(band) WHERE band>v_best AND band<=run.score
          ON CONFLICT (user_id,source_key,source_ref) DO NOTHING RETURNING amount
        ) SELECT COALESCE(sum(amount),0) INTO v_award FROM awards;

        v_best := greatest(v_best,run.score);
        v_lifetime := greatest(v_lifetime,run.score);
        INSERT INTO classic_match_private.records(user_id,game_id,play_day,best)
          VALUES(player,p_game_id,v_day,v_best)
          ON CONFLICT(user_id,game_id,play_day) DO UPDATE SET best=excluded.best;
        UPDATE classic_match_private.runs SET completed=true,run_xp=v_award
          WHERE user_id=player AND game_id=p_game_id AND run_id=p_run_id RETURNING * INTO run;
      END IF;
      v_status := 'complete';
    END IF;
  END IF;

  SELECT min(band) INTO v_next FROM unnest(thresholds) AS tiers(band) WHERE band>v_best;
  SELECT COALESCE(sum(amount),0), COALESCE(bool_or(source_key='classic_daily_play_v1'),false)
    INTO v_daily_xp,v_base
    FROM public.xp_ledger WHERE user_id=player AND game_id=p_game_id AND
      ((source_key='classic_daily_play_v1' AND source_ref=day_ref)
       OR (source_key='classic_score_band_v1' AND left(source_ref,length(day_ref)+1)=day_ref||':'));
  RETURN jsonb_build_object('status',v_status,'day',v_day,
    'daily_best',v_best,'lifetime_best',v_lifetime,'next_score',v_next,'base_earned',v_base,
    'daily_xp',v_daily_xp,'run_xp',COALESCE(run.run_xp,0),
    'current_card',CASE WHEN cards AND p_action='start' THEN run.deck[run.turns+1] END);
END;
$$;

REVOKE ALL ON FUNCTION classic_match_private.progress(text,text,uuid,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION classic_match_private.progress(text,text,uuid,integer,integer) TO authenticated;
CREATE FUNCTION public.retro_classic_match_progress(
  p_game_id text,p_action text,p_run_id uuid DEFAULT NULL,p_turn integer DEFAULT NULL,p_choice integer DEFAULT NULL
) RETURNS jsonb
LANGUAGE sql SECURITY INVOKER SET search_path=''
AS $$ SELECT classic_match_private.progress(p_game_id,p_action,p_run_id,p_turn,p_choice) $$;
REVOKE ALL ON FUNCTION public.retro_classic_match_progress(text,text,uuid,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.retro_classic_match_progress(text,text,uuid,integer,integer) TO authenticated;

-- Retire the timing-only path for these two games while preserving the daily ledger key.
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
 if p_game_id is null or p_game_id not in ('heads-or-tails','tic-tac-toe','five-dice-challenge','memory-match','four-in-a-row','2048','minesweeper','word-scramble','hangman','reaction-time') or p_action is null or p_action not in ('start','complete') then raise exception 'Invalid classic request' using errcode='22023'; end if;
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
