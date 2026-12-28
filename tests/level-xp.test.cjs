const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

for (const gameId of ['brick-blitz','fallen-grid','hockey-gear-rush','rink-putt']) {
  test(gameId + ' uses the current level after an overlapping start', async () => {
    const requests = [];
    let release;
    const waiting = new Promise(resolve => { release = resolve; });
    const window = {
      addEventListener() {}, dispatchEvent() {},
      retroArcadeSupabaseClient: {auth: {
        onAuthStateChange() {},
        async getSession() { return {data:{session:{user:{id:'fixture'}}}}; },
      }},
    };
    const context = vm.createContext({
      window, document:{currentScript:{dataset:{gameId}}}, CustomEvent: class {},
      async fetch(url, {body}) {
        const request = JSON.parse(body);
        requests.push(request);
        if (request.level === 1) await waiting;
        return {ok:true,json:async () => ({attempt_id:'fixture-' + request.level})};
      },
    });
    for (const file of ['retro-rewards.js','retro-level-xp.js'])
      vm.runInContext(fs.readFileSync(file,'utf8'), context);
    await new Promise(setImmediate);
    const xp = window.RetroLevelXP;
    const first = xp.begin(1);
    const second = xp.begin(2);
    await new Promise(setImmediate);
    assert.equal(requests[1]?.level, 2);
    release();
    await Promise.all([first,second]);
    await xp.complete(2);
    await xp.complete(2);
    assert.deepEqual(requests.map(r => [r.action,r.level,r.attempt_id]), [
      ['start',1,undefined], ['start',2,undefined], ['complete',2,'fixture-2'],
    ]);
  });
}
