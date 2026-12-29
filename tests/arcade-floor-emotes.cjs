// Run only this suite with the existing floor fixture dependencies.
const {db,alice,bob,setup,open,rpc,pages,errors} = require('./arcade-floor-social.cjs');
const {chromium} = require('playwright');
const assert = require('node:assert/strict');

async function database() {
  const a=crypto.randomUUID(), b=crypto.randomUUID();
  const floor=(expected_user,tab_id,action,blocked_id=null)=>rpc(expected_user,
    {expected_user,tab_id,action,blocked_id,px:665,py:1115,facing:'down',walking:false});
  const send=(id,tab_id,preset='wave')=>rpc(id,{tab_id,preset},'arcade_emote');
  const deny=async (call,message='Unavailable')=>assert.equal((await call).error?.message,message);
  const ok=async call=>assert.equal((await call).error,undefined);
  const age=seconds=>db.query(`update floor_private.emote_limits
    set expires=array(select t-$1*interval '1 second' from unnest(expires) t)`,[seconds]);
  await deny(send(alice,a));
  await assert.rejects(db.transaction(tx=>tx.exec("set local role anon; select arcade_emote(gen_random_uuid(),'wave')")),/permission denied/);
  await assert.rejects(db.transaction(tx=>tx.exec('set local role authenticated; delete from floor_private.emote_limits')),/permission denied/);
  await ok(floor(alice,a,'join'));
  const ah=(await floor(bob,b,'join')).data[0].id;
  await deny(send(alice,b));
  await deny(send(crypto.randomUUID(),a));
  await assert.rejects(db.query('select arcade_emote($1,$2,$3)',[a,'wave',bob]),/does not exist/);
  for (const value of [null,'','Wave','dance!','<b>hello</b>',JSON.stringify({id:bob,emote:'cheer'})])
    await deny(send(alice,a,value));
  const delivered=[];
  // Observe the exact queue entries before the simulated transport drains them.
  await db.exec(`create temp table observed as select * from realtime.messages with no data;
    create function pg_temp.observe() returns trigger language plpgsql as $$
    begin
      if new.payload ? 'emote' then insert into observed values(new.*); end if;
      return new;
    end $$;
    create trigger observe_emotes after insert on realtime.messages for each row execute function pg_temp.observe()`);
  const flush=async()=>{
    const rows=(await db.query('delete from observed returning *')).rows;
    delivered.push(...rows);
    return rows;
  };
  const results=await Promise.all([send(alice,a),send(alice,a)]);
  assert.equal(results.filter(r=>r.error?.message==='Cooldown').length,1);
  assert.deepEqual(await flush(),[{topic:'floor:'+bob+':'+b,extension:'broadcast',payload:{id:ah,emote:'wave'}}]);
  await floor(alice,a,'leave');
  await deny(send(alice,a));
  const a2=crypto.randomUUID();
  await floor(alice,a2,'join');
  await deny(send(alice,a2),'Cooldown');
  const codes=['wave','thumbs_up','cheer','good_game','dance'];
  for(let i=1;i<10;i++){
    await age(4);
    await ok(send(alice,a2,codes[i%5]));
  }
  await age(3);
  await deny(send(alice,a2),'Minute limit');
  assert.equal((await flush()).length,9);
  await age(21);
  await ok(send(alice,a2));
  assert.equal((await flush()).length,1);
  await age(3);
  await deny(send(alice,a2),'Minute limit');
  await age(61);
  await db.query("update floor_private.players set seen=now()-interval '21 seconds' where owner=$1",[bob]);
  await deny(send(bob,b));
  await ok(send(alice,a2));
  assert.deepEqual(await flush(),[]);
  await db.query("update floor_private.players set seen=now() where owner=$1",[bob]);
  const bh=(await db.query('select handle from floor_private.players where owner=$1',[bob])).rows[0].handle;
  await ok(floor(alice,a2,'block',bh));
  await age(4);
  await ok(send(alice,a2));
  await ok(send(bob,b));
  assert.deepEqual(await flush(),[]);
  await db.exec('truncate floor_private.blocks');
  await db.query('delete from floor_private.beta where account=$1',[bob]);
  await deny(send(bob,b));
  await age(4);
  await ok(send(alice,a2));
  assert.deepEqual(await flush(),[]);
  await db.exec('update floor_private.settings set enabled=false');
  await deny(send(alice,a2));
  await db.exec(`truncate floor_private.emote_limits;
    insert into floor_private.beta values ('${bob}'); update floor_private.settings set enabled=true`);
  assert.equal(delivered.length,11);
  console.log('PASS five presets, identity, payload, concurrency, rolling limits, reconnect, blocks, expiry, revocation and shutdown');
}

async function mobile(browser) {
  const a=await open(browser,alice,320), b=await open(browser,bob,390);
  await b.emulateMedia({reducedMotion:'reduce'});
  const button=(p,name)=>p.getByRole('button',{name,exact:true});
  for(const p of [a,b]){
    assert(await p.locator('#emote-open').evaluate(el=>el.hidden));
    await p.locator('#mode').tap();
    await p.locator('#floor-share').tap();
    await p.locator('#privacy [data-close]').tap();
    await button(p,'Emotes').waitFor();
  }
  for(const p of [a,b]){
    await p.locator('.floor-peer').waitFor();
    await button(p,'Emotes').tap();
    assert(await p.locator('#emote-sheet').evaluate(el=>el.scrollWidth<=el.clientWidth &&
      el.getBoundingClientRect().right<=innerWidth && document.documentElement.scrollWidth<=innerWidth &&
      el.querySelectorAll('[data-preset]').length===5 &&
      [...el.querySelectorAll('button')].every(button=>button.getBoundingClientRect().height>=44)));
  }
  await a.keyboard.press('Escape');
  await button(a,'Emotes').press('Enter');
  await Promise.all([button(a,'Wave').press('Enter'),button(b,'Good Game').tap()]);
  for(const [p,remote,self] of [[a,'Good Game','Wave'],[b,'Wave','Good Game']]){
    await p.waitForFunction(([remote,self])=>document.querySelector('.floor-peer')?.dataset.reaction?.includes(remote) &&
      document.getElementById('floor-player').dataset.reaction?.includes(self),[remote,self]);
    assert(await p.evaluate(()=>{
      const bottom=selector=>parseFloat(getComputedStyle(document.querySelector(selector),'::before').bottom);
      return bottom('#floor-player')-bottom('.floor-peer')>=44;
    }));
    assert.equal(await p.locator('.floor-peer').evaluate(el=>getComputedStyle(el,'::before').animationName),
      p===b?'none':'emote-rise');
  }
  await button(a,'Emotes').tap();
  await button(a,'Dance').tap();
  await a.getByText('Wait 3 seconds between emotes.').waitFor();
  await a.keyboard.press('Escape');
  await b.evaluate(()=>window.connection('CHANNEL_ERROR'));
  assert.equal(await b.locator('[data-reaction]').count(),0);
  assert(await b.locator('#emote-open').evaluate(el=>el.hidden));
  await a.locator('#floor-player[data-reaction]').waitFor({state:'detached'});
  await a.evaluate(()=>{
    const id=crypto.randomUUID();
    window.receive({payload:{id,emote:'dance'}});
  });
  assert.equal(await a.locator('[data-reaction]').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS 320/390, simultaneous delivery, keyboard, reduced motion, transient reactions and disconnect cleanup');
}
(async()=>{
  await setup({friends:true,safety:true,emotes:true});
  await database();
  const browser=await chromium.launch({executablePath:process.env.RETRO_TEST_CHROMIUM || '/usr/bin/chromium'});
  try {await mobile(browser);}
  finally {pages.length=0;await browser.close();}
})().catch(e=>{console.error(errors,e.stack);process.exitCode=1;}).finally(()=>db.close());
