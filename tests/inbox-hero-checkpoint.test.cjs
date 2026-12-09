const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../minigame/inbox-hero.html'), 'utf8');
const script = html.match(/<script>\s*(const messages = \[.*?function toggleInstructions\(\) \{[\s\S]*?\n      \})\s*<\/script>/s);
assert.ok(script, 'Inbox Hero inline gameplay script is available');

function boot(saved, blocked = false, client = null) {
  const values = new Map(saved == null ? [] : [['retro-inbox-hero-checkpoint-v1', saved]]);
  const elements = new Map();
  let timerId = 0;
  const intervals = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      textContent: '', innerHTML: '', scrollTop: 0, scrollHeight: 0,
      style: {}, classList: { add() {}, remove() {} },
      children: [], appendChild(child) { this.children.push(child); },
      addEventListener(type, fn) { this[type] = fn; }
    });
    return elements.get(id);
  };
  const context = {
    document: { getElementById: element, createElement: () => ({
      classList: { add() {} }, textContent: ''
    }) },
    localStorage: {
      getItem: key => { if (blocked) throw Error('blocked'); return values.get(key) ?? null; },
      setItem: (key, value) => { if (blocked) throw Error('blocked'); values.set(key, value); }
    },
    setInterval: fn => { const id = ++timerId; intervals.set(id, fn); return id; },
    clearInterval: id => intervals.delete(id),
    setTimeout: () => 0,
    ...(client ? { window: { retroArcadeSupabaseClient: client }, crypto: { randomUUID: () => '11111111-1111-4111-8111-111111111111' } } : {}),
    Math
  };
  vm.createContext(context);
  vm.runInContext(script[1], context);
  return { context, element, intervals, values, act: action => vm.runInContext('handleAction(' + JSON.stringify(action) + ')', context) };
}

test('fresh run creates one active timer and saves a correct decision', () => {
  const h = boot();
  assert.equal(h.intervals.size, 1);
  const correct = vm.runInContext('currentMessage.type', h.context);
  h.act(correct);
  const saved = JSON.parse(h.values.get('retro-inbox-hero-checkpoint-v1'));
  assert.deepEqual(saved, { version: 1, score: 10, lives: 3 });
});

test('reload restores score and lives without restoring a transient message', () => {
  const h = boot(JSON.stringify({ version: 1, score: 35, lives: 2 }));
  assert.equal(h.element('score').textContent, 'Score: 35');
  assert.match(h.element('lives').textContent, /🤍/);
  assert.match(h.element('inbox-save-status').textContent, /restored/);
  assert.equal(h.intervals.size, 1);
});

test('completed run stays stopped until New Run is selected', () => {
  const h = boot(JSON.stringify({ version: 1, score: 15, lives: 0 }));
  assert.equal(h.intervals.size, 0);
  assert.match(h.element('game-over').textContent, /Start a new run/);
  h.element('inbox-new-run').click();
  assert.equal(h.intervals.size, 1);
  assert.deepEqual(JSON.parse(h.values.get('retro-inbox-hero-checkpoint-v1')), { version: 1, score: 0, lives: 3 });
});

test('corrupt checkpoint and unavailable storage do not crash gameplay', () => {
  const corrupt = boot('{broken');
  assert.match(corrupt.element('inbox-save-status').textContent, /invalid/);
  const blocked = boot(null, true);
  const correct = vm.runInContext('currentMessage.type', blocked.context);
  blocked.act(correct);
  assert.match(blocked.element('inbox-save-status').textContent, /unavailable/);
});

test('restarting a running game does not duplicate timers', () => {
  const h = boot();
  h.element('inbox-new-run').click();
  h.element('inbox-new-run').click();
  assert.equal(h.intervals.size, 1);
});

test('signed-in restored progress stays local until a fresh run is selected', async () => {
  const calls = [];
  const client = {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'qa-user' } } } }) },
    rpc: async (name, params) => {
      calls.push({ name, params });
      return { data: { status: 'ready', item: 0 } };
    }
  };
  const h = boot(JSON.stringify({ version: 1, score: 35, lives: 2 }), false, client);
  assert.equal(h.intervals.size, 1);
  assert.match(h.element('inbox-xp-status').textContent, /saved device game without verified XP/);
  assert.equal(calls.length, 0);
  assert.equal(vm.runInContext('accountRun', h.context), null);
  h.element('inbox-new-run').click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].name, 'retro_inbox_proof');
  assert.equal(calls[0].params.p_turn, 0);
  assert.equal(vm.runInContext('lives', h.context), 3);
  assert.equal(h.intervals.size, 1);
  assert.match(h.element('inbox-xp-status').textContent, /ten-item set/);
});
test('exhausted signed-in device run never requests a server proof on load', async () => {
  const client = { auth: { getSession: async () => { assert.fail('exhausted run must not request auth'); } } };
  const h = boot(JSON.stringify({ version: 1, score: 15, lives: 0 }), false, client);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.intervals.size, 0);
  assert.match(h.element('inbox-xp-status').textContent, /Start a new run/);
});

test('verified Inbox set receipt does not end local history; last-life transition does', async () => {
  let correct=0;
  let lives=3;
  const calls=[];
  const client={
    auth:{getSession:async()=>({data:{session:{user:{id:'qa-user'}}}})},
    rpc:async(name,p)=>{
      calls.push(p);
      if(p.p_turn===0)return {data:{status:'ready',item:0}};
      if(p.p_action==='approve')correct++;else lives--;
      return {data:{status:p.p_turn===10?'complete':'played',correct,lives,item:0,awarded_xp:p.p_turn===10?2:0}};
    }
  };
  const h=boot(null,false,client);
  const rows=[],events=[];
  h.context.window.RetroStandaloneHistory={newRun:()=> 'local-completed-run'};
  h.context.window.RetroDeviceScoreHistory={record:(game,score,id)=>rows.push({game,score,id})};
  h.context.window.dispatchEvent=e=>events.push(e.type);
  h.context.Event=class{constructor(type){this.type=type;}};
  await new Promise(resolve=>setImmediate(resolve));
  for(let i=0;i<10;i++){
    await h.act('approve');
    if(i!==9)vm.runInContext('showMessage()',h.context);
  }
  assert.equal(calls.length,11);
  assert.match(h.element('inbox-xp-status').textContent,/2 XP banked/);
  assert.deepEqual(events,['retro-arcade-xp-updated']);
  assert.deepEqual(rows,[]);
  assert.equal(vm.runInContext('accountRun',h.context),null);
  for(let i=0;i<3;i++){
    vm.runInContext('showMessage()',h.context);
    await h.act(vm.runInContext("['approve','delete','moderate'].find(a=>a!==currentMessage.type)",h.context));
  }
  assert.deepEqual(rows,[{game:'inbox-hero',score:85,id:'local-completed-run'}]);
  assert.equal(calls.length,11,'local continuation does not call proof');
  assert.equal(h.intervals.size,0);
});
test('restored Inbox run records only new final transition, without proof calls',async()=>{
 const client={auth:{getSession:async()=>{assert.fail('resumed device run must not request proof');}}};
 const h=boot(JSON.stringify({version:1,score:40,lives:1}),false,client);
 const rows=[];
 h.context.window.RetroStandaloneHistory={newRun:()=> 'resumed-local'};
 h.context.window.RetroDeviceScoreHistory={record:(game,score,id)=>rows.push({game,score,id})};
 await h.act(vm.runInContext("['approve','delete','moderate'].find(a=>a!==currentMessage.type)",h.context));
 assert.deepEqual(rows,[{game:'inbox-hero',score:35,id:'resumed-local'}]);
});


test('restarting Inbox during a failed proof request never retries the abandoned turn',async()=>{
 let resolveOld;let ids=0;
 const calls=[],client={
   auth:{getSession:async()=>({data:{session:{user:{id:'qa-user'}}}})},
   rpc:async(name,p)=>{
     calls.push({...p});
     if(p.p_turn===0)return {data:{status:'ready',item:0}};
     return new Promise(resolve=>{resolveOld=resolve});
   }
 };
 const h=boot(null,false,client);
 h.context.crypto.randomUUID=()=> 'new-run-'+(++ids);
 await new Promise(resolve=>setImmediate(resolve));
 const pending=h.act('approve');await new Promise(resolve=>setImmediate(resolve));
 assert.equal(typeof resolveOld,'function');
 h.element('inbox-new-run').click();
 await new Promise(resolve=>setImmediate(resolve));
 resolveOld({error:{message:'network'}});
 await pending;
 assert.equal(calls.filter(c=>c.p_turn===1).length,1);
 assert.equal(vm.runInContext('score',h.context),0);
 assert.equal(vm.runInContext('lives',h.context),3);
 assert.equal(h.intervals.size,1);
});
test('Inbox drops a successful old-account receipt after logout or account change',async()=>{
 for(const next of [null,{id:'other-user'},{id:'qa-user',is_anonymous:true}]){
   let user={id:'qa-user'};const events=[],calls=[];
   const client={
     auth:{getSession:async()=>({data:{session:user?{user}:null}})},
     rpc:async(name,p)=>{
       calls.push({...p});
       if(p.p_turn===0)return {data:{status:'ready',item:0}};
       user=next;return {data:{status:'complete',correct:1,lives:3,awarded_xp:10}};
     }
   };
   const h=boot(null,false,client);
   h.context.window.dispatchEvent=e=>events.push(e.type);
   h.context.Event=class{constructor(type){this.type=type}};
   await new Promise(resolve=>setImmediate(resolve));
   await h.act('approve');
   assert.deepEqual(events,[]);
   assert.equal(vm.runInContext('accountRun',h.context),null);
   assert.match(h.element('inbox-xp-status').textContent,/could not be confirmed/);
   assert.equal(vm.runInContext('score',h.context),10,'device play remains available');
   assert.equal(calls.length,2);
 }
});
test('transport retry uses the identical Inbox proof turn and applies it only once',async()=>{
 let failed=false;const calls=[];
 const client={
  auth:{getSession:async()=>({data:{session:{user:{id:'qa-user'}}}})},
  rpc:async(name,p)=>{
   calls.push({...p});
   if(p.p_turn===0)return {data:{status:'ready',item:0}};
   if(!failed){failed=true;throw Error('network')}
   return {data:{status:'played',correct:1,lives:3,item:0}};
  }
 };
 const h=boot(null,false,client);
 await new Promise(resolve=>setImmediate(resolve));
 await h.act('approve');
 assert.deepEqual(calls[1],calls[2]);
 assert.equal(vm.runInContext('score',h.context),10);
 assert.equal(vm.runInContext('accountRun.turn',h.context),1);
 assert.equal(h.intervals.size,1);
});
