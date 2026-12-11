// Static release-gate checks only. These do not replace isolated PostgreSQL tests.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sql = fs.readFileSync(path.join(__dirname, '../../supabase/migrations/20261210165412_whack_proof.sql'), 'utf8');
test('private run and hit tables are protected', () => {
  assert.match(sql, /CREATE SCHEMA whack_proof_private/i);
  assert.match(sql, /ALTER TABLE whack_proof_private\.runs ENABLE ROW LEVEL SECURITY/i);
  assert.match(sql, /ALTER TABLE whack_proof_private\.hits ENABLE ROW LEVEL SECURITY/i);
  assert.match(sql, /REVOKE ALL ON ALL TABLES IN SCHEMA whack_proof_private FROM PUBLIC,anon,authenticated/i);
});
test('privileged function is narrowly exposed', () => {
  assert.match(sql, /SECURITY DEFINER SET search_path=''/i);
  assert.match(sql, /SECURITY INVOKER SET search_path=''/i);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.retro_whack_proof\(uuid,text,text\) FROM PUBLIC,anon,authenticated/i);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.retro_whack_proof\(uuid,text,text\) TO authenticated/i);
  assert.match(sql, /auth\.uid\(\)/i);
});
test('server time and daily deduplication guard rewards', () => {
  assert.match(sql, /clock_timestamp\(\)/i);
  assert.match(sql, /interval '20 seconds'/i);
  assert.match(sql, /n_hits>=5/i);
  assert.match(sql, /v_rule_enabled := FOUND AND COALESCE\(v_rule\.enabled,false\)/i);
  assert.match(sql, /ON CONFLICT\(user_id,source_key,source_ref\) DO NOTHING/i);
  assert.doesNotMatch(sql, /UPDATE public\.game_xp_rules/i);
});

test('stale run cannot be restarted across UTC midnight', () => {
  assert.match(sql, /IF p_action='start' THEN\s+IF run\.play_day<>v_day THEN RETURN jsonb_build_object\('status','day_changed'\)/i);
});
