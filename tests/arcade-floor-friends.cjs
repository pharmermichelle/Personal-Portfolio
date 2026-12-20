// Only Phase 2 checks. Use the same embedded PostgreSQL and Chromium as the floor fixture.
const {db,alice,bob,setup,open,rpc,pages,errors} = require('./arcade-floor-social.cjs');
const {chromium} = require('playwright');
const assert = require('node:assert/strict');

async function friends(id,{tab_id,operation,target_token=null}) {
  try {
    const data = await db.transaction(async tx=>{
      await tx.exec(`set local test.uid='${id}'; set local role authenticated`);
      return (await tx.query('select arcade_friends($1,$2,$3) as items',
        [tab_id,operation,target_token])).rows[0].items;
    });
    for (const item of data) {
      assert.deepEqual(Object.keys(item).sort(),['handle','name','state','token']);
      assert(!JSON.stringify(item).includes(alice) && !JSON.stringify(item).includes(bob));
    }
    return {data};
  } catch (error) {
    if (!['Unavailable','Request limit'].includes(error.message)) throw error;
    return {error:{message:error.message}};
  }
}

async function database() {
  const a=crypto.randomUUID(), b=crypto.randomUUID(), outsider=crypto.randomUUID();
  const call=(id,tab_id,operation,target_token)=>friends(id,{tab_id,operation,target_token});
  const A=(op,t)=>call(alice,a,op,t), B=(op,t)=>call(bob,b,op,t);
  async function denied(result,reason='Unavailable') {
    assert.equal((await result).error?.message,reason);
  }
  await denied(A('list'));
  await denied(call(outsider,a,'list'));
  await assert.rejects(db.transaction(tx=>tx.exec("set local role anon; select arcade_friends(gen_random_uuid(),'list')")),/permission denied/);
  await assert.rejects(db.transaction(tx=>tx.exec('set local role authenticated; select * from floor_private.connections')),/permission denied/);
  const floor=(expected_user,tab_id,action,blocked_id=null)=>rpc(expected_user,
    {expected_user,tab_id,action,blocked_id,px:665,py:1115,facing:'down',walking:false});
  await floor(alice,a,'join');
  const ah=(await floor(bob,b,'join')).data[0].id;
  const bh=(await db.query('select handle from floor_private.players where owner=$1',[bob])).rows[0].handle;
  await denied(call(bob,a,'list'));
  await denied(A('send',ah));
  await denied(A('send',bob));
  const [first,second]=await Promise.all([A('send',bh),A('send',bh)]);
  const token=first.data[0].token;
  assert.equal(second.error.message,'Unavailable');
  await denied(B('send',ah));
  // Even knowing a link token gives a third consenting account no rights to it.
  const c=crypto.randomUUID();
  await db.exec(`insert into auth.users values ('${outsider}');
    update profiles set username='ThirdPlayer' where id='${outsider}';
    insert into floor_private.beta values ('${outsider}')`);
  await floor(outsider,c,'join');
  assert.deepEqual((await call(outsider,c,'list')).data,[]);
  await denied(call(outsider,c,'accept',token));
  await denied(call(outsider,c,'block',token));
  await db.exec(`delete from auth.users where id='${outsider}'`);
  await denied(A('accept',token));
  await denied(B('cancel',token));
  await denied(A('decline',token));
  assert.deepEqual((await B('decline',token)).data,[]);
  await denied(B('accept',token));
  for (let i=0;i<4;i++) {
    const sent=(await A('send',bh)).data[0];
    assert.equal(sent.state,'sent');
    assert.deepEqual((await A('cancel',sent.token)).data,[]);
  }
  await denied(A('send',bh),'Request limit');
  await db.exec("update floor_private.request_limits set sent=array[now()-interval '11 minutes']");
  const link=(await A('send',bh)).data[0];
  assert.equal((await B('accept',link.token)).data[0].state,'friend');
  await denied(B('accept',link.token));
  await denied(A('send',bh));
  await floor(alice,a,'leave');
  assert.equal((await B('list')).data[0].handle,null);
  await denied(A('list'));
  await floor(alice,a,'join');
  assert.equal((await A('list')).data[0].state,'friend');
  assert.deepEqual((await B('remove',link.token)).data,[]);
  await A('send',bh);
  await floor(alice,a,'block',bh);
  assert.deepEqual((await B('list')).data,[]);
  await denied(A('send',bh));
  await denied(B('send',(await db.query('select handle from floor_private.players where owner=$1',[alice])).rows[0].handle));
  await db.exec('truncate floor_private.blocks, floor_private.players, floor_private.request_limits');
  assert.equal((await db.query('select * from floor_private.connections')).rows.length,0);
  console.log('PASS roles, consent, duplicate and reverse requests, transitions, rate window, status, Phase 1 blocking');
}

async function mobile(browser) {
  const page=(id,width)=>open(browser,id,width,friends);
  for (const id of [null,crypto.randomUUID()]) {
    const solo=await page(id,320);
    assert(await solo.locator('#floor-friends').evaluate(el=>el.hidden));
    assert(await solo.locator('#friends-sheet').isHidden());
    assert.equal(await solo.locator('.floor-peer').count(),0);
  }
  const a=await page(alice,320), b=await page(bob,390);
  const share=async p=>{
    await p.locator('#mode').tap();
    await p.locator('#floor-share').tap();
    await p.locator('#privacy [data-close]').tap();
    await p.waitForFunction(()=>!document.querySelector('#floor-friends').hidden);
  };
  const button=(p,name)=>p.getByRole('button',{name,exact:true});
  const sheet=p=>p.locator('#friends-sheet');
  async function layout(p) {
    assert(await sheet(p).evaluate(el=>el.scrollWidth<=el.clientWidth &&
      el.getBoundingClientRect().right<=innerWidth && document.documentElement.scrollWidth<=innerWidth &&
      [...el.querySelectorAll('button')].every(button=>button.getBoundingClientRect().height>=44)));
  }
  await share(a);
  await share(b);
  await button(a,'Interact with Bob').tap();
  await sheet(a).locator('.friend-avatar svg').waitFor();
  await layout(a);
  await button(a,'Send friend request').tap();
  await button(a,'Cancel request').waitFor();
  await a.keyboard.press('Escape');
  await b.locator('#friends').tap();
  await b.getByRole('tab',{name:'Requests (1)'}).waitFor();
  await b.getByRole('tab',{name:'Friends'}).focus();
  await b.keyboard.press('ArrowRight');
  await layout(b);
  await button(b,'Accept').tap();
  await b.getByText('Friend added.').waitFor();
  await button(b,'Close').tap();
  await a.locator('#mode').tap();
  await a.locator('#floor-social summary').tap();
  await button(a,'Bob').tap();
  await button(a,'Remove friend').waitFor();
  await button(sheet(a),'Close').tap();
  await a.locator('#floor-share').tap();
  await b.locator('#friends').tap();
  await b.getByText(/Not sharing here/).waitFor();
  const next=await page(alice,320);
  await share(next);
  await next.locator('#friends').tap();
  await button(next,'Remove friend').waitFor();
  await layout(next);
  await next.evaluate(id=>window.authChange('SIGNED_IN',{user:{id}}),bob);
  assert(await sheet(next).isHidden());
  assert(!await sheet(next).evaluate(el=>el.textContent.includes('Bob')));
  assert(!await next.locator('#floor-share').isChecked());
  await button(b,'Block').tap();
  await b.getByText('Player blocked.').waitFor();
  assert.equal((await db.query('select * from floor_private.connections')).rows.length,0);
  assert.equal((await db.query('select * from floor_private.blocks')).rows.length,1);
  assert.deepEqual(errors,[]);
  console.log('PASS 320/390 touch sheets, keyboard, inbound count, second device, account switch and offline block');
}

module.exports = {friends};
if (require.main === module) (async()=>{
  await setup({friends:true});
  await database();
  const browser=await chromium.launch({executablePath:process.env.RETRO_TEST_CHROMIUM || '/usr/bin/chromium'});
  try { await mobile(browser); }
  finally { pages.length=0; await browser.close(); }
})().catch(e=>{console.error(errors,e.stack);process.exitCode=1;}).finally(()=>db.close());
