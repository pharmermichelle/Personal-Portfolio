const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const { promisify } = require('node:util');

const exec = promisify(execFile);
const run = async (sql, ...args) => (await exec('docker', ['exec', 'retro-arcade-db', 'psql',
  '-U', 'postgres', '-qAt', '-v', 'ON_ERROR_STOP=1', ...args, '-c', sql])).stdout.trim();

test('simultaneous Snake completions share one UTC tier award and isolate receipts', async () => {
  const player = randomUUID();
  const other = randomUUID();
  const attempts = [randomUUID(), randomUUID()];
  const day = "(clock_timestamp() AT TIME ZONE 'UTC')::date";
  await run(`
    INSERT INTO auth.users(id) VALUES ('${player}'),('${other}');
    INSERT INTO public.snake_run_records(user_id,best_seconds,completed_runs) VALUES ('${player}',150,2);
    INSERT INTO public.snake_daily_records VALUES ('${player}',${day},40);
    INSERT INTO public.reward_attempts(id,user_id,game_id,game_version,level_number,created_at)
    VALUES ${attempts.map(attempt => `('${attempt}','${player}','grass-snake','v1',1,clock_timestamp()-interval '3 minutes')`).join(',')};
  `);
  const claim = async (attempt, account = player) => JSON.parse(await run(`
    SET ROLE service_role;
    SELECT public.claim_snake_checkpoint('${account}','${attempt}',90,1,true)
  `));
  try {
    const receipts = await Promise.all(attempts.map(attempt => claim(attempt)));
    assert.deepEqual(receipts.map(receipt => receipt.daily_awarded_xp).sort(), [0, 2]);
    assert.deepEqual(await Promise.all(attempts.map(attempt => claim(attempt))), receipts);
    await assert.rejects(claim(attempts[0], other), /Snake challenge expired or completed/);
    assert.equal(await run(`SELECT sum(amount) FROM public.xp_ledger WHERE user_id='${player}'`), '2');
  } finally {
    await run(`DELETE FROM auth.users WHERE id IN ('${player}','${other}')`);
  }
});
