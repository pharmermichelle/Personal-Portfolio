const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function fixture() {
  const storage = new Map(), window = {};
  const localStorage = {
    getItem: key => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  };
  vm.runInNewContext(fs.readFileSync(__dirname+'/../retro-rewards.js','utf8'), {window, localStorage});
  const rewards = window.RetroRewards.create({gameId:'rink-putt', version:'v1'});
  const user = {id:'fixture'};
  const calls = [];
  rewards.request = async (action, body) => {
    calls.push([action, body.level, body.attempt_id]);
    return {attempt_id:'run-'+body.level};
  };
  return {rewards, user, calls, storage};
}

test('overlapping starts bind the next clear to its own attempt', async () => {
  const {rewards, user, calls} = fixture();
  await rewards.begin(1);
  assert.equal((await rewards.completed(1,[])).type,'guest');
  rewards.setClient({}, user);
  await Promise.all([rewards.begin(1), rewards.begin(2), rewards.begin(2)]);
  await Promise.all([rewards.completed(2,[]), rewards.completed(2,[])]);
  assert.deepEqual(calls, [['start',1,undefined],['start',2,undefined],['complete',2,'run-2']]);
});

test('a restored receipt cannot erase a newer offline clear', async () => {
  const {rewards, user, storage} = fixture();
  const key = 'retro:reward-pending:fixture:rink-putt:v1';
  storage.set(key, JSON.stringify({level:1, attempt_id:'old'}));
  const restored = Promise.withResolvers();
  rewards.request = async (action, body) => {
    if (body.attempt_id === 'old') return restored.promise;
    if (action === 'start') return {attempt_id:'new'};
    throw new Error('offline');
  };
  rewards.setClient({}, user);
  await rewards.begin(2);
  await rewards.completed(2,[]);
  restored.resolve({awarded_xp:5});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(JSON.parse(storage.get(key)).attempt_id,'new');
});

test('sign-out cancels a queued start even if the same player signs back in', async () => {
  const {rewards, user, calls} = fixture();
  const started = Promise.withResolvers();
  rewards.setClient({}, user);
  const request = rewards.request;
  rewards.request = async (...args) => {
    await started.promise;
    return request(...args);
  };
  const pending = Promise.all([rewards.begin(1), rewards.begin(2)]);
  rewards.setClient({}, null);
  rewards.setClient({}, user);
  started.resolve();
  await pending;
  assert.equal(calls.length,1);
  assert.equal((await rewards.completed(1,[])).type,'unverified');
});

test('a clear waiting on sign-in cannot use a replacement account attempt', async () => {
  const {rewards, user, calls} = fixture();
  const old = Promise.withResolvers();
  const request = rewards.request;
  rewards.setClient({}, user);
  rewards.request = () => old.promise;
  const starting = rewards.begin(1);
  const clear = rewards.completed(1,[]);
  rewards.setClient({}, {id:'other'});
  rewards.request = request;
  await rewards.begin(1);
  old.resolve({attempt_id:'expired'});
  await starting;
  await clear;
  assert.equal(calls.filter(c=>c[0]==='complete').length,0);
  assert.equal(rewards.attempt,'run-1');
});

test('returning to a prior level during a start keeps the latest selection', async () => {
  const {rewards, user} = fixture();
  rewards.setClient({}, user);
  await rewards.begin(1);
  await Promise.all([rewards.begin(2),rewards.begin(1)]);
  assert.equal(rewards.active,1);
});

for(const gameId of ['brick-blitz','fallen-grid','rink-putt','hockey-gear-rush']){
  test(gameId+' drops old attempts on account replacement and coalesces repeated clears', async()=>{
    const {rewards,calls,user}=fixture();
    let change;
    const window={
      RetroRewards:{create:()=>rewards},
      retroArcadeSupabaseClient:{auth:{
        getSession:async()=>({data:{session:null}}),
        onAuthStateChange:fn=>{change=fn;},
      }},
      addEventListener(){},dispatchEvent(){},
    };
    vm.runInNewContext(fs.readFileSync(__dirname+'/../retro-level-xp.js','utf8'),{
      window,document:{currentScript:{dataset:{gameId}}},
      CustomEvent:class {},setTimeout:fn=>fn(),
    });
    const adapter=window.RetroLevelXP;
    await new Promise(resolve=>setImmediate(resolve));
    await adapter.begin(1);
    assert.equal((await adapter.complete(1)).type,'guest');
    change('SIGNED_IN',{user});
    assert.equal(calls.length,0);
    await adapter.begin(2);
    change('SIGNED_IN',{user:{id:'replacement'}});
    await adapter.complete(2);
    assert.deepEqual(calls,[['start',2,undefined]]);
    await adapter.begin(3);
    const [first,second]=await Promise.all([adapter.complete(3),adapter.complete(3)]);
    assert.deepEqual(first,second);
    assert.equal(calls.filter(c=>c[0]==='complete').length,1);
  });
}
