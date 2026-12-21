// Run from repo root with playwright and @electric-sql/pglite on NODE_PATH.
// Real migration, simulated Auth, PostgREST and private broadcast transport.
const { PGlite } = require('@electric-sql/pglite');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pgcrypto } = require('@electric-sql/pglite/contrib/pgcrypto');
const db = new PGlite({extensions:{pgcrypto}});
const alice = '10000000-0000-4000-8000-000000000001';
const bob = '20000000-0000-4000-8000-000000000002';
const pages = [];
const errors = [];

async function setup({invitations = false,friends = false,safety = false,emotes = false,disabled = false} = {}) {
  await db.exec(`
    create role authenticated;
    create role anon;
    create schema auth;
    create schema realtime;
    create table auth.users(id uuid primary key);
    create role service_role bypassrls;
    -- Embedded Postgres has no background worker. Capture the scheduled command.
    create schema cron;
    create table cron.job(jobname text, schedule text, command text);
    create function cron.schedule(text,text,text) returns bigint language sql as
      $$insert into cron.job values ($1,$2,$3) returning 1::bigint$$;
    create function cron.unschedule(text) returns boolean language sql as
      $$delete from cron.job where jobname=$1 returning true$$;
    create schema extensions;
    create function public.rls_auto_enable() returns void language sql as $$select$$;
    create extension pgcrypto with schema extensions;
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
  `);
  for (const file of fs.readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort()) {
    if (!invitations && file.endsWith("_arcade_floor_invitations.sql")) continue;
    if (!emotes && file.endsWith('_arcade_floor_emotes.sql')) continue;
    if (!safety && file.endsWith('_arcade_floor_safety.sql')) continue;
    if (!friends && file.endsWith('_arcade_floor_friends.sql')) continue;
    try { await db.exec(fs.readFileSync('supabase/migrations/'+file,'utf8')); }
    catch (error) { throw Error(file+' '+error.message); }
  }
  await db.exec(`
    insert into auth.users values ('${alice}'),('${bob}');
    update profiles set username='Alice',avatar_key='neon-fin' where id='${alice}';
    update profiles set username='Bob',avatar_key='astro-moth' where id='${bob}';
    insert into player_inventory(user_id,cosmetic_id,source_key)
      values ('${alice}','hat-cheese-wedge','test'),('${alice}','shirt-acorn-ascent','secret');
    insert into equipped_cosmetics(user_id,cosmetic_id,slot) values ('${alice}','hat-cheese-wedge','hat');
  `);
  if (disabled) return;
  if (friends) {
    await db.exec(`insert into floor_private.beta values ('${alice}'),('${bob}');
      update floor_private.settings set enabled=true`);
    return;
  }
  await db.exec(`set test.uid='${alice}'; set test.topic='floor:${alice}:test';
    insert into realtime.messages select 'floor:'||id||':test','broadcast','{}' from auth.users;
    create policy simulate_broad_write on realtime.messages for insert to authenticated with check(true);
    set role authenticated`);
  assert.equal((await db.query('select * from realtime.messages')).rows.length,0);
  await assert.rejects(db.exec("insert into realtime.messages values('floor:fake','broadcast','{}')"),/row-level/);
  const join = "select arcade_floor(auth.uid(),'join',gen_random_uuid(),665,1115,'down',false)";
  await assert.rejects(db.exec(join),/Floor unavailable/);
  await db.exec('reset role; update floor_private.settings set enabled=true; set role anon');
  await assert.rejects(db.exec(join),/permission denied/);
  await db.exec('set role authenticated');
  await assert.rejects(db.exec(join),/Floor unavailable/);
  await assert.rejects(db.exec('insert into floor_private.beta values(auth.uid())'),/permission denied/);
  assert.equal((await db.query('select * from realtime.messages')).rows.length,0);
  await db.exec(`reset role; insert into floor_private.beta values ('${alice}'),('${bob}'); set role authenticated`);
  assert.equal((await db.query('select * from realtime.messages')).rows.length,1);
  await assert.rejects(db.exec(join.replace('auth.uid()',"'"+bob+"'")),/Floor unavailable/);
  await assert.rejects(db.exec(join.replace('665','9999')),/Invalid pose/);
  await db.exec('reset role; truncate realtime.messages');
  await db.transaction(async tx=>{
    const ids = Array.from({length:9},()=>crypto.randomUUID());
    const tab = crypto.randomUUID();
    for (const [i,id] of ids.entries()) {
      await tx.exec(`insert into auth.users values ('${id}');
        update profiles set username='Tester${i}' where id='${id}';
        insert into floor_private.beta values ('${id}');
        set local test.uid='${id}';`);
      if (i===8) {
        await tx.exec('savepoint ninth');
        await assert.rejects(tx.exec(join),/Room busy/);
        await tx.exec('rollback to ninth');
        break;
      }
      await tx.exec(join.replace('gen_random_uuid()',"'"+tab+"'"));
    }
    assert.equal((await tx.query('select * from floor_private.players')).rows.length,8);
    await tx.exec(`set local test.uid='${ids[0]}'; truncate realtime.messages;
      update floor_private.players set seen=statement_timestamp()-interval '500 milliseconds';`);
    const move = `select arcade_floor(auth.uid(),'move','${tab}',680,1115,'right',true)`;
    await tx.exec(move);
    assert.equal((await tx.query('select * from realtime.messages')).rows.length,0);
    await tx.exec("update floor_private.players set seen=statement_timestamp()-interval '1 second'");
    await tx.exec(move);
    assert.equal((await tx.query('select * from realtime.messages')).rows.length,7);
    await tx.exec(`delete from floor_private.beta where account=auth.uid()`);
    assert.equal((await tx.query('select * from floor_private.players')).rows.length,7);
    assert.equal((await tx.query('select arcade_floor_eligible() as ok')).rows[0].ok,false);
    await tx.exec(`delete from auth.users where id in ('${ids.join("','")}'); truncate realtime.messages`);
  });
}

async function rpc(id,args,name) {
  if (!args) {
    return db.transaction(async tx=>{
      await tx.exec(`set local test.uid='${id}'; set local role authenticated`);
      return (await tx.query('select arcade_floor_eligible() as data')).rows[0];
    });
  }
  const {expected_user,action,tab_id,px,py,facing,walking,blocked_id} = args;
  try {
    const {data,events} = await db.transaction(async tx => {
      await tx.exec(`set local test.uid='${id}'; set local role authenticated`);
      const result = name === 'arcade_emote'
        ? await tx.query('select arcade_emote($1,$2) as data',[tab_id,args.preset])
        : await tx.query('select arcade_floor($1,$2,$3,$4,$5,$6,$7,$8) as data',
        [expected_user,action,tab_id,px,py,facing,walking,blocked_id]);
      await tx.exec('reset role');
      const events = (await tx.query('delete from realtime.messages returning *')).rows;
      return {data:result.rows[0].data,events};
    });
    for (const event of events) {
      assert(!JSON.stringify(event.payload).match(/secret|shirt-acorn-ascent|10000000-0000|20000000-0000/));
      await Promise.all(pages.map(p => p.evaluate(e => {
        if (window.topic === e.topic) window.receive(e);
      },event)));
    }
    return {data};
  } catch (e) {
    if (name === 'arcade_emote' && /^(Unavailable|Cooldown|Minute limit)$/.test(e.message)) return {error:{message:e.message}};
    if (!/Floor unavailable|Room busy|Session expired/.test(e.message)) errors.push(e.message);
    return {error:{message:e.message}};
  }
}

async function open(browser,id,width,friendRpc,safetyRpc,inviteRpc) {
  const page = await browser.newPage({viewport:{width,height:800},hasTouch:true,isMobile:true});
  pages.push(page);
  page.setDefaultTimeout(5000);
  page.on('pageerror',e => errors.push(e.message));
  await page.route('**/*',route => {
    const url = new URL(route.request().url());
    const file = url.pathname.slice(1);
    if (inviteRpc && url.origin==='https://michellew.io' && /^(assets\/clubhouse|images)\/[a-z0-9-]+\.(webp|svg|png)$/.test(file))
      return route.fulfill({path:file});
    if (url.origin === 'https://michellew.io' && /^(arcade-floor(-social|-friends|-safety)?|arcade-directory|retro-(game-catalog|daily-spotlight|personal-library)|retro-gear-wearables|retro-player-avatar)\.(html|css|js)$/.test(file))
      return route.fulfill({path:file});
    return route.abort();
  });
  await page.exposeFunction('sendRpc',(name,args) => {
    if (name === 'arcade_game_invites' || name === 'arcade_game_status')
      return inviteRpc ? inviteRpc(id,args,name) : {error:{code:"PGRST202"}};
    if (name === 'arcade_safety') return safetyRpc ? safetyRpc(id,args) : {error:{message:"Unavailable"}};
    if (name === 'arcade_friends') return friendRpc ? friendRpc(id,args) : {error:{message:"Unavailable"}};
    return rpc(id,args,name);
  });
  await page.addInitScript(id => {
    const user = id ? {id} : null;
    const query = {select:()=>query,eq:()=>query,maybeSingle:()=>({data:null})};
    window.retroArcadeSupabaseClient = {
      auth:{getUser:async()=>({data:{user}}),onAuthStateChange:fn=>window.authChange=fn},
      from:()=>query,
      rpc:(name,args)=>window.sendRpc(name,args),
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
  await page.goto('https://michellew.io/arcade-floor.html');
  return page;
}

async function run(browser) {
  await setup();
  const outsider = await open(browser,'30000000-0000-4000-8000-000000000003',320);
  await outsider.waitForTimeout(200);
  assert(await outsider.locator('#floor-social').evaluate(el=>el.hidden));
  assert(!await outsider.evaluate(()=>window.topic));
  const a = await open(browser,alice,320);
  const b = await open(browser,bob,390);
  const guest = await open(browser,null,320);
  const share = async p => {
    if (!await p.locator('#privacy').isVisible()) await p.locator('#mode').tap();
    await p.locator('#floor-share').tap();
  };
  const count = (p,n) => p.waitForFunction(n => !document.querySelector('#floor-social details').hidden &&
    document.querySelector('#floor-count').textContent === String(n),n);
  assert(await guest.locator('#floor-social').evaluate(el=>el.hidden));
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
    assert(await p.locator('#floor-social button[aria-label^=Block]').isVisible());
    await p.locator('#privacy [data-close]').tap();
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
  // A phone and a desktop should still agree on the direction of travel.
  await b.setViewportSize({width:1440,height:900});
  await b.waitForSelector("#room-window:not(.hallway)");
  await Promise.all([move(a,'ArrowLeft'),move(b,'ArrowRight')]);
  for (const [p,sign] of [[a,1],[b,-1]]) {
    await p.waitForFunction(sign=>{
      const peer=document.querySelector('.floor-player:not(#floor-player)');
      return peer.dataset.facing===(sign===1?'right':'left') &&
        (new DOMMatrix(getComputedStyle(peer).transform).m41-(665-45))*sign>25;
    },sign);
  }
  await b.setViewportSize({width:390,height:800});
  await b.waitForSelector("#room-window.hallway");
  for (const p of [a,b,guest]) {
    await p.locator("#room-window").scrollIntoViewIfNeeded();
    const point=await p.evaluate(()=>{
      const room=document.getElementById("room-window");
      const rect=room.getBoundingClientRect();
      for(let y=rect.top+rect.height*0.58;y<rect.bottom-30;y+=30) for(let x=rect.left+40;x<rect.right-30;x+=30){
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
  pages.splice(pages.indexOf(b),1);
  await b.close();
  await db.exec(`update floor_private.players set seen=now()-interval '21 seconds' where owner='${bob}'`);
  assert.equal((await db.query('select * from floor_private.visible')).rows.length,1);
  const stale = await rpc(bob,{expected_user:bob,action:'move',tab_id:tab,
    px:665,py:1115,facing:'right',walking:true,blocked_id:null});
  assert.match(stale.error.message,/Session expired/);
  await db.exec('update floor_private.settings set enabled=false');
  assert.equal((await db.query('select * from floor_private.players')).rows.length,0);
  assert.equal((await rpc(alice)).data,false);
  assert.equal((await db.query('select count(*)::int n from floor_private.blocks')).rows[0].n,1);
  await a.waitForFunction(()=>document.querySelector('#floor-social').hidden,null,{timeout:10000});
  // Exercise the owner's exact rollback script against this disposable database.
  const runbook = fs.readFileSync('docs/retro-game-hub/floor-social.md','utf8');
  const rollback = runbook.split('## Rollback')[1].split('```sql')[1].split('```')[0];
  await db.exec(rollback);
  assert.equal((await db.query("select to_regnamespace('floor_private') as ns")).rows[0].ns,null);
  assert.equal((await db.query('select * from profiles')).rows.length,2);
  assert.equal((await db.query('select * from player_inventory')).rows.length,2);
  assert.deepEqual(errors,[]);
  console.log('PASS migration chain, allowlist, cap, rate, kill switch, rollback, consent, isolated tabs, avatars, movement, touch, reconnect, sign-out, block');
}
module.exports = {db,alice,bob,setup,open,rpc,pages,errors};
if (require.main === module) (async()=>{
  const browser=await chromium.launch({executablePath:process.env.RETRO_TEST_CHROMIUM || '/usr/bin/chromium'});
  try { await run(browser); }
  catch(e){console.error(errors,await Promise.all(pages.map(p=>p.locator('#floor-social').textContent())));throw e;}
  finally { await browser.close(); await db.close(); }
})().catch(e=>{console.error(e.message,e.stack.slice(0,500));process.exitCode=1;});
