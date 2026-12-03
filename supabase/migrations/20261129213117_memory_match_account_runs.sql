-- Account-private play state. The existing daily participation ledger key still owns the payout.
CREATE SCHEMA memory_match_private;
REVOKE ALL ON SCHEMA memory_match_private FROM PUBLIC,anon,authenticated;
GRANT USAGE ON SCHEMA memory_match_private TO authenticated;

CREATE TABLE memory_match_private.boards (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  board_id uuid NOT NULL,
  deck integer[] NOT NULL CHECK (cardinality(deck)=16),
  started_at timestamptz NOT NULL,
  revision integer NOT NULL DEFAULT 0,
  matched integer[] NOT NULL DEFAULT '{}',
  shown integer[] NOT NULL DEFAULT '{}',
  guesses integer NOT NULL DEFAULT 0,
  run_xp integer CHECK(run_xp IN (0,2)),
  last_request uuid,
  last_action text,
  last_index integer
);
CREATE TABLE memory_match_private.records (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  utc_day date NOT NULL,
  guesses integer NOT NULL CHECK(guesses>=8),
  PRIMARY KEY(user_id,utc_day)
);
ALTER TABLE memory_match_private.boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_match_private.records ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA memory_match_private FROM PUBLIC,anon,authenticated;

CREATE FUNCTION memory_match_private.progress(p_action text,p_board uuid,p_revision integer,p_index integer,p_request uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  player uuid:=auth.uid();
  board memory_match_private.boards%ROWTYPE;
  today date;
  now_at timestamptz;
  status text:='ok';
  daily_best integer;
  lifetime_best integer;
  daily_xp bigint;
BEGIN
  IF player IS NULL THEN RAISE EXCEPTION 'Sign in required' USING ERRCODE='28000'; END IF;
  IF p_action IS NULL OR p_action NOT IN ('resume','new','flip','hide','finish')
    OR (p_action<>'resume' AND p_request IS NULL)
    OR (p_action='flip' AND (p_index IS NULL OR p_index NOT BETWEEN 0 AND 15)) THEN
    RAISE EXCEPTION 'Invalid Memory Match request' USING ERRCODE='22023';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('memory-match:'||player::text,0));
  now_at:=clock_timestamp();
  today:=(now_at AT TIME ZONE 'UTC')::date;
  SELECT * INTO board FROM memory_match_private.boards WHERE user_id=player;

  IF p_action='resume' THEN
    NULL;
  ELSIF board.last_request=p_request THEN
    IF board.last_action<>p_action OR board.last_index IS DISTINCT FROM p_index
      OR (p_action<>'new' AND board.board_id IS DISTINCT FROM p_board) THEN
      RAISE EXCEPTION 'Request already used' USING ERRCODE='22023';
    END IF;
  ELSIF board.board_id IS DISTINCT FROM p_board OR board.revision IS DISTINCT FROM p_revision THEN
    status:='stale';
  ELSIF p_action='new' THEN
    INSERT INTO memory_match_private.boards(user_id,board_id,deck,started_at,last_request,last_action)
      SELECT player,gen_random_uuid(),array_agg((slot-1)%8 ORDER BY gen_random_uuid()),now_at,p_request,p_action
      FROM generate_series(1,16) AS slots(slot)
      ON CONFLICT(user_id) DO UPDATE SET
        board_id=excluded.board_id,deck=excluded.deck,started_at=excluded.started_at,revision=0,
        matched='{}',shown='{}',guesses=0,run_xp=NULL,last_request=p_request,last_action=p_action,last_index=NULL
      RETURNING * INTO board;
  ELSIF board.board_id IS NULL THEN
    status:='stale';
  ELSIF p_action='flip' THEN
    IF p_index=ANY(board.matched) OR p_index=ANY(board.shown) OR cardinality(board.shown)=2
       OR cardinality(board.matched)=16 THEN
      status:='invalid_move';
    ELSE
      board.shown:=array_append(board.shown,p_index);
      IF cardinality(board.shown)=2 THEN
        board.guesses:=board.guesses+1;
        IF board.deck[board.shown[1]+1]=board.deck[board.shown[2]+1] THEN
          board.matched:=board.matched||board.shown;
          board.shown:='{}';
        END IF;
      END IF;
    END IF;
  ELSIF p_action='hide' THEN
    IF cardinality(board.shown)<>2 THEN status:='invalid_move';
    ELSE board.shown:='{}'; END IF;
  ELSIF p_action='finish' THEN
    IF cardinality(board.matched)<>16 THEN status:='incomplete';
    ELSIF board.run_xp IS NOT NULL THEN
      p_action:='resume';
    ELSIF now_at-board.started_at<interval '10 seconds' THEN status:='too_soon';
    ELSE
      INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
        VALUES(player,'memory-match','classic_daily_play_v1','memory-match:'||today::text,2,1)
        ON CONFLICT(user_id,source_key,source_ref) DO NOTHING RETURNING amount INTO board.run_xp;
      board.run_xp:=coalesce(board.run_xp,0);
      INSERT INTO memory_match_private.records(user_id,utc_day,guesses) VALUES(player,today,board.guesses)
        ON CONFLICT(user_id,utc_day) DO UPDATE SET guesses=least(records.guesses,excluded.guesses);
    END IF;
  END IF;

  IF status='ok' AND p_action IN ('flip','hide','finish') AND board.last_request IS DISTINCT FROM p_request THEN
    UPDATE memory_match_private.boards SET shown=board.shown,matched=board.matched,guesses=board.guesses,
      run_xp=board.run_xp,revision=board.revision+1,last_request=p_request,last_action=p_action,last_index=p_index
      WHERE user_id=player RETURNING * INTO board;
  END IF;

  SELECT min(guesses) FILTER (WHERE utc_day=today), min(guesses) INTO daily_best,lifetime_best
    FROM memory_match_private.records WHERE user_id=player;
  SELECT coalesce(sum(amount),0) INTO daily_xp FROM public.xp_ledger
    WHERE user_id=player AND game_id='memory-match' AND source_key='classic_daily_play_v1'
      AND source_ref='memory-match:'||today::text;
  RETURN jsonb_build_object('status',status,'board_id',board.board_id,'revision',board.revision,
    'matched',board.matched,'shown',board.shown,'guesses',board.guesses,'run_xp',board.run_xp,
    'daily_best',daily_best,'lifetime_best',lifetime_best,'daily_xp',daily_xp,
    'cards',CASE WHEN board.board_id IS NOT NULL THEN (
      SELECT jsonb_agg(CASE WHEN idx=ANY(board.matched) OR idx=ANY(board.shown) THEN board.deck[idx+1] END ORDER BY idx)
      FROM generate_series(0,15) AS card(idx)
    ) END);
END;
$$;

REVOKE ALL ON FUNCTION memory_match_private.progress(text,uuid,integer,integer,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION memory_match_private.progress(text,uuid,integer,integer,uuid) TO authenticated;
CREATE FUNCTION public.retro_memory_progress(p_action text,p_board uuid DEFAULT NULL,p_revision integer DEFAULT NULL,p_index integer DEFAULT NULL,p_request uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
  SELECT memory_match_private.progress(p_action,p_board,p_revision,p_index,p_request)
$$;
REVOKE ALL ON FUNCTION public.retro_memory_progress(text,uuid,integer,integer,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.retro_memory_progress(text,uuid,integer,integer,uuid) TO authenticated;
