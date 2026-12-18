-- Dormant until a trusted gameplay verifier exists AND the rule is separately enabled.
-- No API role (including service_role) can mint proof. A timed attempt is not proof.
BEGIN;
CREATE SCHEMA ferret_private;
REVOKE ALL ON SCHEMA ferret_private FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE ferret_private.chapter_receipts (
  attempt_id uuid PRIMARY KEY REFERENCES public.reward_attempts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chapter smallint NOT NULL CHECK (chapter IN (1, 2)),
  verified_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE ferret_private.chapter_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ferret_private.chapter_receipts FROM PUBLIC, anon, authenticated, service_role;

-- Only a future trusted backend can consume a verifier-issued receipt. Never
-- accept a chapter, amount, save, or user identity from a browser as evidence.
CREATE FUNCTION ferret_private.redeem_chapter(p_user uuid, p_attempt uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  proof ferret_private.chapter_receipts%ROWTYPE;
  attempt public.reward_attempts%ROWTYPE;
  reward integer;
  credited integer;
  total bigint;
BEGIN
  PERFORM 1 FROM public.game_xp_rules
    WHERE game_id = 'ferret-life' AND enabled AND verification_tier = 'verified_chapter_v1'
    FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ferret rewards disabled'; END IF;

  SELECT * INTO proof FROM ferret_private.chapter_receipts
    WHERE attempt_id = p_attempt AND user_id = p_user FOR SHARE;
  IF NOT FOUND OR NOT EXISTS (
    SELECT 1 FROM auth.users WHERE id = p_user AND is_anonymous IS FALSE
  ) THEN RAISE EXCEPTION 'Verified account receipt required'; END IF;

  -- Serialize both chapters for this account, including the lifetime total.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('ferret-life:' || p_user::text, 0));
  SELECT * INTO attempt FROM public.reward_attempts
    WHERE id = p_attempt AND user_id = p_user AND game_id = 'ferret-life'
      AND game_version = 'chapter-v1' AND level_number = proof.chapter FOR UPDATE;
  IF NOT FOUND OR proof.verified_at < attempt.created_at
      OR proof.verified_at >= attempt.expires_at OR proof.verified_at > clock_timestamp() THEN
    RAISE EXCEPTION 'Invalid chapter attempt';
  END IF;

  SELECT coalesce(sum(amount), 0) INTO total FROM public.xp_ledger
    WHERE user_id = p_user AND game_id = 'ferret-life';
  IF attempt.redeemed_at IS NOT NULL THEN
    RETURN jsonb_build_object('awarded_xp', 0, 'game_xp_total', total);
  END IF;
  IF attempt.expires_at <= clock_timestamp() THEN RAISE EXCEPTION 'Expired chapter attempt'; END IF;

  reward := CASE proof.chapter WHEN 1 THEN 5 WHEN 2 THEN 10 END;
  INSERT INTO public.xp_ledger(user_id, game_id, source_key, source_ref, amount, rule_version)
    VALUES (p_user, 'ferret-life', 'chapter-clear:ferret-life', 'chapter-0' || proof.chapter, reward, 1)
    ON CONFLICT (user_id, source_key, source_ref) DO NOTHING
    RETURNING amount INTO credited;
  credited := coalesce(credited, 0);
  IF total + credited > 15 THEN RAISE EXCEPTION 'Ferret lifetime limit exceeded'; END IF;
  UPDATE public.reward_attempts SET redeemed_at = clock_timestamp() WHERE id = p_attempt;
  RETURN jsonb_build_object('awarded_xp', credited, 'game_xp_total', total + credited);
END;
$$;
REVOKE ALL ON FUNCTION ferret_private.redeem_chapter(uuid, uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA ferret_private TO service_role;
GRANT EXECUTE ON FUNCTION ferret_private.redeem_chapter(uuid, uuid) TO service_role;
COMMIT;
