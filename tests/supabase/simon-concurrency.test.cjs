const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const { promisify } = require('node:util');

const exec = promisify(execFile);
const db = ['--host=unix:///var/run/docker.sock', 'exec', 'retro-arcade-db', 'psql',
  '-U', 'postgres', '-qAt', '-v', 'ON_ERROR_STOP=1'];
const runSql = async sql => (await exec('docker', [...db, '-c', sql])).stdout.trim();

test('two authenticated connections can credit the same new round only once', { timeout: 30_000 }, async () => {
  const player = randomUUID();
  const runs = [randomUUID(), randomUUID()];
  const today = "(clock_timestamp() at time zone 'UTC')::date";
  await runSql(`
    INSERT INTO auth.users(id) VALUES ('${player}');
    INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
    VALUES ('${player}', 'simon-says', 'classic_daily_play_v1', 'simon-says:'||${today}, 2, 1);
    INSERT INTO simon_private.daily(user_id,play_day,best) VALUES ('${player}',${today},10);
    INSERT INTO simon_private.lifetime(user_id,best) VALUES ('${player}',10);
    INSERT INTO simon_private.runs(user_id,run_id,play_day,cleared,cues,ready_at)
    VALUES ${runs.map(id => `('${player}','${id}',${today},10,array_fill(0,ARRAY[11]),clock_timestamp()-interval '1 second')`).join(',')};
  `);
  const authQuery = async query => JSON.parse(await runSql(`
    BEGIN;
    SET LOCAL ROLE authenticated;
    SET LOCAL request.jwt.claims = '{"sub":"${player}"}';
    SELECT ${query};
    COMMIT;
  `));
  const submit = id => authQuery(`public.retro_simon_progress('submit','${id}',11,array_fill(0,ARRAY[11]))`);
  try {
    const results = await Promise.all(runs.map(submit));
    assert.ok(results.every(result => result.status === 'cleared'));
    assert.deepEqual(results.map(result => result.run_xp).sort(), [0, 1]);
    assert.ok(results.every(result => result.daily_xp === 3));
    const retries = await Promise.all(runs.map(submit));
    assert.deepEqual(retries.map(result => result.run_xp), results.map(result => result.run_xp));
    const record = await authQuery("public.retro_simon_progress('record')");
    assert.equal(record.daily_best, 11);
    assert.equal(record.lifetime_best, 11);
    assert.equal(record.daily_xp, 3);
    assert.equal(await runSql(`SELECT sum(amount) FROM public.xp_ledger WHERE user_id='${player}'`), '3');
  } finally {
    await runSql(`DELETE FROM auth.users WHERE id='${player}'`);
  }
});
