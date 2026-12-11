const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../minigame/whackgame.js'), 'utf8');
const proofSource = source.slice(source.indexOf('async function whackProof('), source.indexOf('function showVerifiedBug('));
const receipt = { status: 'complete', awarded_xp: 5 };

function fixture(rpc) {
  let user = { id: 'first' };
  const context = vm.createContext({ roundGeneration: 1 });
  const proof = vm.runInContext(proofSource + '\nwhackProof;', context);
  const run = {
    id: 'run',
    generation: 1,
    player: 'first',
    client: {
      auth: { getSession: async () => ({ data: { session: user && { user } } }) },
      rpc,
    },
  };
  return {
    finish: () => proof(run, 'finish'),
    setUser: value => { user = value; },
    restart: () => { ++context.roundGeneration; },
  };
}

test('a successful Whack receipt cannot be used after account switch or sign-out', async () => {
  for (const next of [{ id: 'second' }, { id: 'first', is_anonymous: true }, null]) {
    const game = fixture(async () => {
      game.setUser(next);
      return { data: receipt };
    });
    await assert.rejects(game.finish(), /Arcade account changed/);
  }
});

test('an abandoned Whack round cannot retry a lost response', async () => {
  let calls = 0;
  const game = fixture(async () => {
    ++calls;
    game.restart();
    throw new Error('connection lost');
  });
  await assert.rejects(game.finish(), /round abandoned/);
  assert.equal(calls, 1);
});

test('a lost Whack response retries with the same run and action for the current owner', async () => {
  const calls = [];
  const game = fixture(async (name, params) => {
    calls.push([name, { ...params }]);
    if (calls.length === 1) throw new Error('connection lost');
    return { data: receipt };
  });
  assert.equal(await game.finish(), receipt);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0], calls[1]);
});
