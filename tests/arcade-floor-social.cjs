// Run from repo root with playwright and @electric-sql/pglite on NODE_PATH.
// Real migration, simulated Auth, PostgREST and private broadcast transport.
const { PGlite } = require('@electric-sql/pglite');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const db = new PGlite();
const alice = '10000000-0000-4000-8000-000000000001';
const bob = '20000000-0000-4000-8000-000000000002';
const pages = [];
const errors = [];

async function setup() {
  await db.exec(`
    create role authenticated;
    create role anon;
    create schema auth;
    create schema realtime;
    create table auth.users(id uuid primary key);
    create table profiles(id uuid, username text, avatar_key text);
    create table cosmetic_catalog(cosmetic_id text,kind text,is_active boolean);
    insert into cosmetic_catalog values ('hat-cheese-wedge','hat',true);
    create table player_inventory(user_id uuid,cosmetic_id text);
    create table equipped_cosmetics(user_id uuid,cosmetic_id text,slot text);
    create table realtime.messages(topic text,extension text,payload jsonb);
    alter table realtime.messages enable row level security;
    grant usage on schema realtime, auth to authenticated,anon;
    grant select,insert on realtime.messages to authenticated,anon;
    create function auth.uid() returns uuid language sql as
      $$select current_setting('test.uid')::uuid$$;
    create function auth.jwt() returns jsonb language sql as $$select '{}'::jsonb$$;
    create function realtime.topic() returns text language sql as
      $$select current_setting('test.topic')$$;
    create function realtime.send(jsonb,text,text,boolean) returns void language sql as
      $$insert into realtime.messages values($3,'broadcast',$1)$$;
    insert into auth.users values ('${alice}'),('${bob}');
    insert into profiles values ('${alice}','Alice','neon-fin'),('${bob}','Bob','astro-moth');
    insert into equipped_cosmetics values ('${alice}','hat-cheese-wedge','hat');
    insert into player_inventory values ('${alice}','hat-cheese-wedge'),('${alice}','secret');
  `);
  await db.exec(fs.readFileSync('supabase/migrations/20261130000000_arcade_floor_social.sql','utf8'));
  await db.exec(`set test.uid='${alice}'; set test.topic='floor:${alice}:test';
    insert into realtime.messages select 'floor:'||id||':test','broadcast','{}' from auth.users;
    create policy simulate_broad_write on realtime.messages for insert to authenticated with check(true);
    set role authenticated`);
  assert.equal((await db.query('select * from realtime.messages')).rows.length,1);
  await assert.rejects(db.exec("insert into realtime.messages values('floor:fake','broadcast','{}')"),/row-level/);
  const join = "select arcade_floor(auth.uid(),'join',gen_random_uuid(),665,1115,'down',false)";
  await assert.rejects(db.exec(join),/Floor unavailable/);
  await db.exec('reset role; update floor_private.settings set enabled=true; set role anon');
  await assert.rejects(db.exec(join),/permission denied/);
  await db.exec('set role authenticated');
  await assert.rejects(db.exec(join.replace('auth.uid()',"'"+bob+"'")),/Floor unavailable/);
  await assert.rejects(db.exec(join.replace('665','9999')),/Invalid pose/);
  await db.exec('reset role; truncate realtime.messages');
}

async function rpc(id,args) {
  const {expected_user,action,tab_id,px,py,facing,walking,blocked_id} = args;
  try {
    const {data,events} = await db.transaction(async tx => {
      await tx.exec(`set local test.uid='${id}'; set local role authenticated`);
      const result = await tx.query('select arcade_floor($1,$2,$3,$4,$5,$6,$7,$8) as data',
        [expected_user,action,tab_id,px,py,facing,walking,blocked_id]);
      await tx.exec('reset role');
      const events = (await tx.query('delete from realtime.messages returning *')).rows;
      return {data:result.rows[0].data,events};
    });
    for (const event of events) {
      assert(!JSON.stringify(event.payload).match(/secret|10000000-0000|20000000-0000/));
      await Promise.all(pages.map(p => p.evaluate(e => {
        if (window.topic === e.topic) window.receive(e);
      },event)));
    }
    return {data};
  } catch (e) {
    if (!/Floor unavailable|Session expired/.test(e.message)) errors.push(e.message);
    return {error:e.message};
  }
}

async function open(browser,id,width) {
  const page = await browser.newPage({viewport:{width,height:800},hasTouch:true,isMobile:true});
  pages.push(page);
  page.setDefaultTimeout(5000);
  page.on('pageerror',e => errors.push(e.message));
  await page.route('**/*',route => {
    const url = new URL(route.request().url());
    const file = url.pathname.slice(1);
    if (url.origin === 'http://localhost' && /^(arcade-floor(-social)?|retro-gear-wearables|retro-player-avatar)\.(html|css|js)$/.test(file))
      return route.fulfill({path:file});
    return route.abort();
  });
  await page.exposeFunction('sendRpc',args => rpc(id,args));
  await page.addInitScript(id => {
    const user = id ? {id} : null;
    const query = {select:()=>query,eq:()=>query,maybeSingle:()=>({data:null})};
    window.retroArcadeSupabaseClient = {
      auth:{getUser:async()=>({data:{user}}),onAuthStateChange:fn=>window.authChange=fn},
      from:()=>query,
      rpc:(name,args)=>window.sendRpc(args),
      channel(topic,opts) {
        if (!opts.config.private) throw Error('public channel');
        window.topic = topic;
        return {
          on(type,filter,fn){window.receive=fn;return this;},
          subscribe(fn){window.connection=fn;fn('SUBSCRIBED');}
        };
      },
      removeChannel:async()=>{window.topic=null;}
    };
  },id);
  await page.goto('http://localhost/arcade-floor.html');
  return page;
}

async function run(browser) {
  await setup();
  const a = await open(browser,alice,320);
  const b = await open(browser,bob,390);
  const guest = await open(browser,null,320);
  const share = p => p.locator('#floor-share').tap();
  const count = (p,n) => p.waitForFunction(n => !document.querySelector('#floor-social details').hidden &&
    document.querySelector('#floor-count').textContent === String(n),n);
  assert(await guest.locator('#floor-social').isHidden());
  assert.equal((await db.query('select * from floor_private.players')).rows.length,0);
  await share(a);
  await count(a,1);
  await share(b);
  await Promise.all([count(a,2),count(b,2)]);
  const duplicate = await open(browser,alice,390);
  await share(duplicate);
  await duplicate.getByText(/Private. Check/).waitFor();
  for (const p of [a,b]) {
    await p.locator('#floor-social summary').tap();
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert(await p.locator('#floor-social button').isVisible());
  }
  assert(await b.evaluate(()=>{
    const expected=document.createElement("div");
    expected.innerHTML=RetroHubAvatars.render("neon-fin",{equippedHat:true});
    return document.querySelector(".floor-player:not(#floor-player) .floor-player-art").innerHTML===expected.innerHTML;
  }));
  const move = async (p,key) => {
    await p.keyboard.down(key);
    await p.waitForTimeout(760);
    await p.keyboard.up(key);
  };
  await Promise.all([move(a,'ArrowLeft'),move(b,'ArrowRight')]);
  for (const [p,sign] of [[a,1],[b,-1]]) {
    await p.waitForFunction(sign=>{
      const peer=document.querySelector('.floor-player:not(#floor-player)');
      return peer.dataset.facing===(sign===1?'right':'left') &&
        (new DOMMatrix(getComputedStyle(peer).transform).m41-620)*sign>25;
    },sign);
  }
  for (const p of [a,b,guest]) {
    await p.locator("#room-window").scrollIntoViewIfNeeded();
    const point=await p.evaluate(()=>{
      const room=document.getElementById("room-window");
      const rect=room.getBoundingClientRect();
      for(let y=rect.top+60;y<rect.bottom-30;y+=30) for(let x=rect.left+40;x<rect.right-30;x+=30){
        const el=document.elementFromPoint(x,y);
        if(room.contains(el) && [-20,0,20].every(dx=>[-20,0,20].every(dy=>!document.elementFromPoint(x+dx,y+dy)?.closest("button,a")))) return {x,y};
      }
    });
    await p.touchscreen.tap(point.x,point.y);
    await p.locator('#floor-tap-indicator.is-active').waitFor({state:'attached'});
  }
  await a.evaluate(()=>window.connection('CHANNEL_ERROR'));
  await count(b,1);
  await count(b,2);
  await share(a);
  await count(b,1);
  await share(a);
  await count(b,2);
  await b.evaluate(()=>window.authChange('SIGNED_OUT',null));
  await count(a,1);
  await b.evaluate(id=>window.authChange('SIGNED_IN',{user:{id}}),bob);
  assert(!await b.locator('#floor-share').isChecked());
  await share(b);
  await count(a,2);
  await a.locator('#floor-social summary').tap();
  await a.getByRole('button',{name:'Block Bob'}).tap();
  await count(a,1);
  await count(b,1);
  await share(b);
  await b.getByText('Private',{exact:true}).waitFor();
  await share(b);
  await count(b,1);
  await count(a,1);
  // Simulate an abrupt close with no leave RPC. Expired tabs cannot resume.
  const tab = await b.evaluate(()=>window.topic.split(':').pop());
  await b.close();
  pages.splice(pages.indexOf(b),1);
  await db.exec(`update floor_private.players set seen=now()-interval '21 seconds' where owner='${bob}'`);
  assert.equal((await db.query('select * from floor_private.visible')).rows.length,1);
  const stale = await rpc(bob,{expected_user:bob,action:'move',tab_id:tab,
    px:665,py:1115,facing:'right',walking:true,blocked_id:null});
  assert.match(stale.error,/Session expired/);
  await a.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  await a.getByText('Private',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS floor SQL, consent, isolated tabs, avatars, movement, touch, reconnect, sign-out, block');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.RETRO_TEST_CHROMIUM || '/usr/bin/chromium'});
  try { await run(browser); }
  catch(e){console.error(errors,await Promise.all(pages.map(p=>p.locator('#floor-social').textContent())));throw e;}
  finally { await browser.close(); await db.close(); }
})().catch(e=>{console.error(e.message,e.stack.slice(0,500));process.exitCode=1;});
