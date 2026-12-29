// Run with node --test, pg installed and PostgreSQL binaries on PATH.
// Always create a disposable, socket-only cluster. Never use an external DB URL.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { randomUUID } = require('node:crypto');
const { join } = require('node:path');
const { Client } = require('pg');

test('Ferret XP redemption with synthetic verifier receipts', async t => {
  const dir = mkdtempSync('/tmp/ferret-xp-');
  const data = join(dir, 'data');
  const clients = [];
  let running = false;
  t.after(async () => {
    await Promise.all(clients.map(c => c.end()));
    if (running) execFileSync('pg_ctl', ['-D', data, '-m', 'immediate', '-w', 'stop']);
    rmSync(dir, { recursive: true, force: true });
  });
  execFileSync('initdb', ['-D', data, '-U', 'postgres', '-A', 'trust', '--locale=C', '-E', 'UTF8']);
  execFileSync('pg_ctl', ['-D', data, '-l', join(dir, 'log'), '-o',
    "-h '' -k " + dir + " -p 5432", '-w', 'start']);
  running = true;
  async function connect(role) {
    const client = new Client({ host: dir, port: 5432, database: 'postgres', user: 'postgres', ssl: false });
    await client.connect();
    clients.push(client);
    if (role) await client.query('SET ROLE ' + role);
    return client;
  }
  const db = await connect();
  const migration = name => readFileSync(join(__dirname, '../migrations', name + '.sql'), 'utf8');
  await db.query(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users(id uuid PRIMARY KEY, is_anonymous boolean NOT NULL);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT null::uuid';
  `);
  await db.query(migration('20261118184542_acorn_ascent_reusable_xp_and_cosmetic_rewards')
    .split('CREATE TABLE IF NOT EXISTS public.cosmetic_catalog')[0]);
  await db.query(migration('20261121185312_retro_universal_game_xp_rules_and_server_claims')
    .split('CREATE OR REPLACE FUNCTION public.claim_catalog_level')[0]);
  await db.query(migration('20261213023000_ferret_verified_chapter_xp'));
  const a = randomUUID(), b = randomUUID(), guest = randomUUID();
  await db.query('INSERT INTO auth.users VALUES ($1,false), ($2,false), ($3,true)', [a,b,guest]);
  const server = await connect('service_role');
  const other = await connect('service_role');
  const mint = 'INSERT INTO ferret_private.chapter_receipts(attempt_id,user_id,chapter) VALUES ($1,$2,$3)';
  async function attempt(user, chapter, verified = true) {
    const id = randomUUID();
    await db.query(`INSERT INTO public.reward_attempts(id,user_id,game_id,level_number,game_version)
      VALUES ($1,$2,'ferret-life',$3,'chapter-v1')`, [id,user,chapter]);
    if (verified) await db.query(mint, [id,user,chapter]);
    return id;
  }
  const claim = async (client,user,id) => (await client.query(
    'SELECT ferret_private.redeem_chapter($1,$2) AS result', [user,id])).rows[0].result;
  const first = await attempt(a,1);
  await t.test('disabled by default, no API role can mint receipts', async () => {
    await assert.rejects(claim(server,a,first), /disabled/);
    for (const role of ['anon','authenticated','service_role']) {
      const c = await connect(role);
      await assert.rejects(c.query(mint, [randomUUID(),a,1]), { code: '42501' });
      if (role !== 'service_role') await assert.rejects(claim(c,a,first), { code: '42501' });
    }
  });
  // Simulate a separately approved verifier ONLY in this disposable cluster.
  await db.query("UPDATE public.game_xp_rules SET enabled=true, verification_tier='verified_chapter_v1' WHERE game_id='ferret-life'");
  await t.test('reject guests, switched accounts, bare attempts and mismatched proof', async () => {
    await assert.rejects(claim(server,guest,await attempt(guest,1)), /receipt required/);
    await assert.rejects(claim(server,b,first), /receipt required/);
    await assert.rejects(claim(server,a,await attempt(a,1,false)), /receipt required/);
    const mismatch = await attempt(a,1,false);
    await db.query(mint,[mismatch,a,2]);
    await assert.rejects(claim(server,a,mismatch), /Invalid chapter attempt/);
    assert.equal((await db.query('SELECT * FROM public.xp_ledger')).rowCount,0);
  });
  await t.test('a disconnected transaction leaves neither credit nor redemption', async () => {
    const interrupted = await connect('service_role');
    await interrupted.query('BEGIN');
    assert.equal((await claim(interrupted,a,first)).awarded_xp,5);
    await interrupted.end();
    const row = await db.query('SELECT redeemed_at FROM public.reward_attempts WHERE id=$1 FOR UPDATE',[first]);
    assert.equal(row.rows[0].redeemed_at,null);
    assert.equal((await db.query('SELECT * FROM public.xp_ledger')).rowCount,0);
  });
  await t.test('concurrent redemption, lost response retry and replay grant 5 once', async () => {
    const results = await Promise.all([claim(server,a,first),claim(other,a,first)]);
    assert.deepEqual(results.map(r => r.awarded_xp).sort(),[0,5]);
    assert.equal((await claim(server,a,first)).awarded_xp,0);
    assert.equal((await claim(server,a,await attempt(a,1))).awarded_xp,0);
  });
  await t.test('separate simultaneous chapter 2 attempts grant 10 once and cap at 15', async () => {
    const ids = [await attempt(a,2), await attempt(a,2)];
    const results = await Promise.all([claim(server,a,ids[0]),claim(other,a,ids[1])]);
    assert.deepEqual(results.map(r => r.awarded_xp).sort(),[0,10]);
    assert.deepEqual(results.map(r => r.game_xp_total),[15,15]);
    assert.deepEqual(await claim(server,b,await attempt(b,1)), { awarded_xp: 5, game_xp_total: 5 });
  });
  await t.test('expired receipts and lifetime overflow leave no partial award', async () => {
    const expired = await attempt(b,2);
    await db.query(`UPDATE public.reward_attempts SET created_at=now()-interval '2 hours',
      expires_at=now()-interval '1 hour' WHERE id=$1`,[expired]);
    await db.query(`UPDATE ferret_private.chapter_receipts SET verified_at=now()-interval '90 minutes'
      WHERE attempt_id=$1`,[expired]);
    await assert.rejects(claim(server,b,expired), /Expired chapter attempt/);
    await db.query(`INSERT INTO public.xp_ledger(user_id,game_id,source_key,source_ref,amount)
      VALUES ($1,'ferret-life','fixture','prior',1)`,[b]);
    const overflow = await attempt(b,2);
    await assert.rejects(claim(server,b,overflow), /lifetime limit exceeded/);
    const redeemed = await db.query('SELECT redeemed_at FROM public.reward_attempts WHERE id=$1',[overflow]);
    assert.equal(redeemed.rows[0].redeemed_at,null);
    const balance = await db.query('SELECT sum(amount)::int AS xp FROM public.xp_ledger WHERE user_id=$1',[b]);
    assert.equal(balance.rows[0].xp,6);
  });
});
