const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const { promisify } = require('node:util');

const exec = promisify(execFile);
const db = ['--host=unix:///var/run/docker.sock', 'exec', 'retro-arcade-db', 'psql',
  '-U', 'postgres', '-qAt', '-v', 'ON_ERROR_STOP=1'];
const runSql = async sql => (await exec('docker', [...db, '-c', sql])).stdout.trim();

for (const game of ['higher-or-lower', 'rock-paper-scissors']) {
  test(`${game} overlapping completions credit new tiers once`, { timeout: 30_000 }, async () => {
    const player = randomUUID();
    const runs = [randomUUID(), randomUUID()];
    const today = "(clock_timestamp() AT TIME ZONE 'UTC')::date";
    await runSql(`
      INSERT INTO auth.users(id) VALUES ('${player}');
      INSERT INTO classic_match_private.records(user_id,game_id,play_day,best)
        VALUES ('${player}','${game}',${today},4);
      INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
        VALUES ('${player}','${game}','classic_daily_play_v1','${game}:'||${today},2,1);
      INSERT INTO classic_match_private.runs(user_id,game_id,run_id,play_day,started_at,turns,score)
        VALUES ${runs.map(id => `('${player}','${game}','${id}',${today},clock_timestamp()-interval '1 minute',10,8)`).join(',')};
    `);
    const submit = async id => JSON.parse(await runSql(`
      BEGIN;
      SET LOCAL ROLE authenticated;
      SET LOCAL request.jwt.claims = '{"sub":"${player}"}';
      SELECT public.retro_classic_match_progress('${game}','complete','${id}');
      COMMIT;
    `));
    try {
      const results = await Promise.all(runs.map(submit));
      assert.ok(results.every(result => result.status === 'complete' && result.daily_best === 8));
      assert.deepEqual(results.map(result => result.run_xp).sort(), [0, 2]);
      assert.ok(results.every(result => result.daily_xp === 4));
      const retries = await Promise.all(runs.map(submit));
      assert.deepEqual(retries.map(result => result.run_xp), results.map(result => result.run_xp));
      assert.equal(await runSql(`SELECT sum(amount) FROM public.xp_ledger WHERE user_id='${player}'`), '4');
    } finally {
      await runSql(`DELETE FROM auth.users WHERE id='${player}'`);
    }
  });
}
