-- Run only after local fixture and review SQL in disposable database.
SET request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
SET request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false}';
DO $$
DECLARE r jsonb; rid uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
BEGIN
 r := public.retro_whack_proof(rid,'hit','0');
 IF r->>'status'<>'start_required' THEN RAISE EXCEPTION 'hit before start: %',r; END IF;
 r := public.retro_whack_proof(rid,'start');
 IF r->>'status'<>'ready' OR jsonb_array_length(r->'targets')<>10 THEN RAISE EXCEPTION 'invalid start: %',r; END IF;
 r := public.retro_whack_proof(rid,'hit','bogus');
 IF r->>'status'<>'invalid_target' THEN RAISE EXCEPTION 'invalid target accepted: %',r; END IF;
 r := public.retro_whack_proof(rid,'hit','0');
 IF r->>'status'<>'outside_window' THEN RAISE EXCEPTION 'early target accepted: %',r; END IF;
 r := public.retro_whack_proof(rid,'finish');
 IF r->>'status'<>'too_soon' THEN RAISE EXCEPTION 'early finish accepted: %',r; END IF;
 UPDATE whack_proof_private.runs SET started_at=clock_timestamp()-interval '21 seconds'
 WHERE user_id=auth.uid() AND run_id=rid;
 r := public.retro_whack_proof(rid,'finish');
 IF r->>'status'<>'complete' OR (r->>'awarded_xp')::integer<>0 THEN
   RAISE EXCEPTION 'disabled rule awarded XP: %',r;
 END IF;
 r := public.retro_whack_proof(rid,'finish');
 IF r->>'status'<>'complete' OR (r->>'awarded_xp')::integer<>0 THEN
   RAISE EXCEPTION 'repeat finish awarded XP: %',r;
 END IF;
 IF (SELECT count(*) FROM public.xp_ledger)<>0 THEN RAISE EXCEPTION 'ledger modified'; END IF;
END $$;
-- Cross-account run isolation
SET request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
SET request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false}';
DO $$
DECLARE r jsonb;
BEGIN
 r := public.retro_whack_proof('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','finish');
 IF r->>'status'<>'start_required' THEN RAISE EXCEPTION 'cross-user run exposed: %',r; END IF;
END $$;
-- Anonymous session cannot start a run
SET request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":true}';
DO $$
BEGIN
 BEGIN
   PERFORM public.retro_whack_proof('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','start');
   RAISE EXCEPTION 'anonymous run allowed';
 EXCEPTION WHEN invalid_authorization_specification THEN NULL;
 END;
END $$;
