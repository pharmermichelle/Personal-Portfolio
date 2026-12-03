BEGIN;
DO $$
DECLARE
  player uuid:=gen_random_uuid();
  alternate uuid:=gen_random_uuid();
  board_id uuid;
  request_id uuid;
  reply jsonb;
  retry jsonb;
  first_reply jsonb;
  i integer;
BEGIN
  IF current_setting('retro.test_only',true) IS DISTINCT FROM 'on' THEN RAISE EXCEPTION 'Use isolated database'; END IF;
  INSERT INTO auth.users(id) VALUES(player),(alternate);
  IF has_table_privilege('authenticated','memory_match_private.boards','SELECT') OR
    has_function_privilege('anon','public.retro_memory_progress(text,uuid,integer,integer,uuid)','EXECUTE') THEN
    RAISE EXCEPTION 'Unexpected private board grants';
  END IF;
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claims',json_build_object('sub',player)::text,true);
  request_id:=gen_random_uuid();
  reply:=public.retro_memory_progress('new',p_request=>request_id);
  board_id:=(reply->>'board_id')::uuid;
  IF reply->>'status'<>'ok' OR reply->'cards' <> to_jsonb(array_fill(NULL::integer,ARRAY[16])) OR
    public.retro_memory_progress('new',p_request=>request_id) IS DISTINCT FROM reply THEN
    RAISE EXCEPTION 'Invalid fresh or retried board: %',reply;
  END IF;
  RESET ROLE;
  UPDATE memory_match_private.boards SET deck=ARRAY[0,1,2,3,4,5,6,7,0,1,2,3,4,5,6,7],
    started_at=clock_timestamp()-interval '11 seconds' WHERE user_id=player;

  SET LOCAL ROLE authenticated;
  request_id:=gen_random_uuid();
  reply:=public.retro_memory_progress('flip',board_id,0,0,request_id);
  IF reply->'shown'<>'[0]'::jsonb OR reply->'cards'->>0<>'0' OR reply->'cards'->>8 IS NOT NULL
    OR public.retro_memory_progress('resume') IS DISTINCT FROM reply
    OR public.retro_memory_progress('flip',board_id,0,0,request_id) IS DISTINCT FROM reply THEN
    RAISE EXCEPTION 'Interrupted reveal did not recover: %',reply;
  END IF;
  PERFORM set_config('request.jwt.claims',json_build_object('sub',alternate)::text,true);
  retry:=public.retro_memory_progress('flip',board_id,1,8,gen_random_uuid());
  IF retry->>'status'<>'stale' OR retry->>'board_id' IS NOT NULL OR retry->>'lifetime_best' IS NOT NULL THEN
    RAISE EXCEPTION 'Cross-account board access: %',retry;
  END IF;
  PERFORM set_config('request.jwt.claims',json_build_object('sub',player)::text,true);
  reply:=public.retro_memory_progress('flip',board_id,1,1,gen_random_uuid());
  IF public.retro_memory_progress('resume')->'shown'<>'[0,1]'::jsonb OR reply->>'guesses'<>'1' THEN
    RAISE EXCEPTION 'Mismatch did not persist: %',reply;
  END IF;
  reply:=public.retro_memory_progress('hide',board_id,2,NULL,gen_random_uuid());
  FOR i IN 0..7 LOOP
    reply:=public.retro_memory_progress('flip',board_id,(reply->>'revision')::integer,i,gen_random_uuid());
    reply:=public.retro_memory_progress('flip',board_id,(reply->>'revision')::integer,i+8,gen_random_uuid());
  END LOOP;
  request_id:=gen_random_uuid();
  first_reply:=reply;
  reply:=public.retro_memory_progress('finish',board_id,(first_reply->>'revision')::integer,NULL,request_id);
  IF reply->>'daily_best'<>'9' OR reply->>'lifetime_best'<>'9' OR reply->>'daily_xp'<>'2' OR reply->>'run_xp'<>'2'
    OR public.retro_memory_progress('finish',board_id,(first_reply->>'revision')::integer,NULL,request_id) IS DISTINCT FROM reply THEN
    RAISE EXCEPTION 'Invalid completion receipt: %',reply;
  END IF;
  RESET ROLE;
  UPDATE memory_match_private.records SET utc_day=utc_day-1 WHERE user_id=player;
  UPDATE public.xp_ledger SET source_ref='memory-match:'||(((clock_timestamp() AT TIME ZONE 'UTC')::date)-1)::text WHERE user_id=player;
  SET LOCAL ROLE authenticated;
  reply:=public.retro_memory_progress('resume');
  IF reply->>'daily_best' IS NOT NULL OR reply->>'lifetime_best'<>'9' OR reply->>'daily_xp'<>'0'
    OR reply->>'run_xp'<>'2' THEN RAISE EXCEPTION 'UTC rollover lost records or credited twice: %',reply; END IF;
END;
$$;
ROLLBACK;
