const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { promisify } = require('node:util');
const test = require('node:test');
const exec = promisify(execFile);
async function query(sql) {
  return (await exec('docker',['exec','retro-arcade-db','psql','-U','postgres','-qAt','-v','ON_ERROR_STOP=1','-c',sql])).stdout.trim();
}

test('two simultaneous Memory finishes and the legacy path share one daily ledger credit', async () => {
  const player = randomUUID();
  const board = randomUUID();
  const [first, second] = [randomUUID(), randomUUID()];
  await query(`
    INSERT INTO auth.users(id) VALUES ('${player}');
    INSERT INTO memory_match_private.boards(user_id,board_id,deck,started_at,matched,guesses)
    VALUES ('${player}','${board}',ARRAY[0,1,2,3,4,5,6,7,0,1,2,3,4,5,6,7],
      clock_timestamp()-interval '11 seconds',ARRAY(SELECT generate_series(0,15)),8);
    INSERT INTO retro_classics_private.daily_runs(user_id,game_id,play_day,started_at)
    VALUES ('${player}','memory-match',(clock_timestamp() AT TIME ZONE 'UTC')::date,clock_timestamp()-interval '11 seconds');
  `);
  const call = sql => query(`SET ROLE authenticated; SET request.jwt.claims = '{"sub":"${player}"}'; SELECT ${sql}`).then(JSON.parse);
  try {
    const finish = id => call(`public.retro_memory_progress('finish','${board}',0,NULL,'${id}')`);
    const [a,b,legacy] = await Promise.all([
      finish(first),finish(second),call("public.retro_classic_daily_xp('memory-match','complete')"),
    ]);
    assert.equal(a.run_xp, b.run_xp);
    assert.equal(a.run_xp + legacy.awarded_xp, 2);
    assert.equal(await query(`SELECT sum(amount) FROM public.xp_ledger WHERE user_id='${player}'`), '2');
    assert.equal((await finish(first)).run_xp, a.run_xp);
  } finally {
    await query(`DELETE FROM auth.users WHERE id='${player}'`);
  }
});
