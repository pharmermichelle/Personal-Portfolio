-- Run only in a disposable Supabase-compatible PostgreSQL database after installing
-- supabase/migrations/20261210165412_whack_proof.sql. DO NOT run against production.
-- Structural security assertions; behavioral tests need isolated authenticated test users.
DO $checks$
DECLARE v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM pg_catalog.pg_namespace WHERE nspname='whack_proof_private';
  IF v_count<>1 THEN RAISE EXCEPTION 'Missing private proof schema'; END IF;
  SELECT count(*) INTO v_count FROM pg_catalog.pg_class c
    JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='whack_proof_private' AND c.relname IN ('runs','hits') AND c.relrowsecurity;
  IF v_count<>2 THEN RAISE EXCEPTION 'Proof tables must have RLS enabled'; END IF;
  IF has_function_privilege('anon','public.retro_whack_proof(uuid,text,text)','EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous RPC execution is forbidden';
  END IF;
  IF NOT has_function_privilege('authenticated','public.retro_whack_proof(uuid,text,text)','EXECUTE') THEN
    RAISE EXCEPTION 'Authenticated RPC execution is required';
  END IF;
  IF has_table_privilege('authenticated','whack_proof_private.runs','SELECT') OR
     has_table_privilege('authenticated','whack_proof_private.hits','INSERT') OR
     has_table_privilege('anon','whack_proof_private.runs','SELECT') THEN
    RAISE EXCEPTION 'Direct proof table access is forbidden';
  END IF;
  IF has_function_privilege('anon','whack_proof_private.progress(uuid,text,text)','EXECUTE') THEN
    RAISE EXCEPTION 'Private privileged RPC must not be callable by anon';
  END IF;
  SELECT count(*) INTO v_count FROM pg_catalog.pg_proc p
    JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='whack_proof_private' AND p.proname='progress'
      AND p.prosecdef AND p.proconfig @> ARRAY['search_path='];
  IF v_count<>1 THEN RAISE EXCEPTION 'Private function needs SECURITY DEFINER with empty search_path'; END IF;
  SELECT count(*) INTO v_count FROM pg_catalog.pg_proc p
    JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.proname='retro_whack_proof' AND NOT p.prosecdef;
  IF v_count<>1 THEN RAISE EXCEPTION 'Public wrapper must be security invoker'; END IF;
END $checks$;
-- Behavioral matrix (implement in isolated test harness):
-- same UUID start twice -> identical targets and started_at; different user -> isolated
-- ten targets, lanes 0..5, unique ids, offsets inside 20 seconds
-- early hit, late hit, invalid target, duplicate hit, hit after finish
-- finish before 20s, <5 hits, >=5 hits; reward rule disabled and enabled
-- 2 parallel hits same target; 2 parallel finish calls; 2 runs same UTC day
-- UTC midnight boundary; anonymous JWT; guest with no JWT; stale session
