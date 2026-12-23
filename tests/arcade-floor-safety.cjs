// Focused Phase 3 tests. Uses the disposable floor database and intercepted Chromium.
const {db,alice,bob,setup,open,rpc,pages,errors} = require('./arcade-floor-social.cjs');
const {friends} = require('./arcade-floor-friends.cjs');
const {chromium} = require('playwright');
const assert = require('node:assert/strict');

async function safety(id,{tab_id,operation,target_token=null,reason_code=null}) {
  try {
    const data=await db.transaction(async tx=>{
      await tx.exec(`set local test.uid='${id}'; set local role authenticated`);
      return (await tx.query('select arcade_safety($1,$2,$3,$4) as value',
        [tab_id,operation,target_token,reason_code])).rows[0].value;
    });
    if (operation==='report') assert.deepEqual(data,{});
    else for (const item of data) assert.deepEqual(Object.keys(item).sort(),['name','token']);
    assert(!JSON.stringify(data).includes(alice) && !JSON.stringify(data).includes(bob));
    return {data};
  } catch (error) {
    if (!['Unavailable','Report limit'].includes(error.message)) throw error;
    return {error:{message:error.message}};
  }
}
async function database() {
  const a=crypto.randomUUID(), b=crypto.randomUUID();
  const A=(operation,target_token,reason_code)=>safety(alice,{tab_id:a,operation,target_token,reason_code});
  const B=(operation,target_token,reason_code)=>safety(bob,{tab_id:b,operation,target_token,reason_code});
  const denied=async (result,message='Unavailable')=>assert.equal((await result).error?.message,message);
  const floor=(expected_user,tab_id,action,blocked_id=null)=>rpc(expected_user,
    {expected_user,tab_id,action,blocked_id,px:665,py:1115,facing:'down',walking:false});
  const rows=async table=>(await db.query('select * from floor_private.'+table)).rows;
  const link=(id,tab_id,operation,target_token)=>friends(id,{tab_id,operation,target_token});
  await denied(A('blocked'));
  for (const role of ['anon','authenticated','service_role']) {
    for (const sql of ['select * from floor_private.reports','select * from floor_private.report_queue',
      "select floor_private.resolve_report(gen_random_uuid(),'revoke')",
      'update floor_private.settings set enabled=false','delete from floor_private.beta']) {
      await assert.rejects(db.transaction(tx=>tx.exec('set local role '+role+'; '+sql)),/permission denied/);
    }
  }
  await assert.rejects(db.transaction(tx=>tx.exec("set local role anon; select arcade_safety(gen_random_uuid(),'blocked')")),/permission denied/);
  await floor(alice,a,'join');
  const ah=(await floor(bob,b,'join')).data[0].id;
  const bh=(await rows('players')).find(row=>row.owner===bob).handle;
  await denied(safety(crypto.randomUUID(),{tab_id:a,operation:'blocked'}));
  await denied(safety(alice,{tab_id:b,operation:'blocked'}));
  await denied(A('reports'));
  await denied(A('report',ah,'spam'));
  await denied(A('report',bob,'spam'));
  await denied(A('report',bh,'arbitrary text'));
  await denied(A('report',bh));
  const linkToken=(await link(alice,a,'send',bh)).data[0].token;
  await link(bob,b,'accept',linkToken);
  await db.exec('truncate realtime.messages');
  const pair=await Promise.all([A('report',bh,'spam'),A('report',bh,'spam')]);
  assert.equal(pair.filter(x=>x.error?.message==='Report limit').length,1);
  assert.deepEqual((await A('report',linkToken,'harassment')).data,{});
  assert.equal((await db.query('select * from realtime.messages')).rows.length,0);
  assert.deepEqual((await B('blocked')).data,[]);
  await floor(alice,a,'block',bh);
  const [blocked]=(await A('blocked')).data;
  assert.equal(blocked.name,'Bob');
  await denied(B('unblock',blocked.token));
  await denied(B('report',blocked.token,'spam'));
  await denied(B('report',ah,'spam'));
  assert.deepEqual((await A('report',blocked.token,'impersonation')).data,{});
  await denied(A('report',blocked.token,'exploit'),'Report limit');
  const reports=await rows('reports');
  assert.equal(reports.length,3);
  const queue=await rows('report_queue');
  assert.equal(queue.length,3);
  assert.deepEqual(Object.keys(queue[0]).sort(),['reason','reported_player','still_invited','submitted','ticket']);
  assert(queue.every(item=>item.reported_player==='Bob' && item.still_invited));
  assert(reports.every(item=>item.reporter===alice && item.subject===bob));
  await db.exec("update floor_private.reports set submitted=now()-interval '61 minutes'");
  assert.deepEqual((await A('report',blocked.token,'spam')).data,{});
  assert.deepEqual((await A('unblock',blocked.token)).data,[]);
  assert.equal((await rows('connections')).length,0);
  await denied(A('unblock',blocked.token));
  await link(alice,a,'send',bh);
  await floor(bob,b,'block',ah);
  await B('unblock',(await B('blocked')).data[0].token);
  assert.equal((await rows('connections')).length,0);
  const resolve=(i,decision)=>db.query('select floor_private.resolve_report($1,$2)',[reports[i].ticket,decision]);
  await resolve(0,'dismiss');
  await assert.rejects(resolve(0,'revoke'),/No open report/);
  await resolve(1,'resolve');
  await resolve(2,'revoke');
  assert.equal((await rows('reports')).filter(r=>r.resolved).length,3);
  assert.equal((await rows('report_queue')).length,1);
  assert.equal((await rows('report_queue'))[0].still_invited,false);
  assert.deepEqual((await rows('beta')).map(r=>r.account),[alice]);
  assert.deepEqual((await rows('players')).map(r=>r.owner),[alice]);
  await denied(B('blocked'));
  await db.exec('update floor_private.settings set enabled=false');
  await denied(A('blocked'));
  assert.equal((await rows('players')).length,0);
  await db.exec(`truncate floor_private.reports; insert into floor_private.beta values ('${bob}');
    update floor_private.settings set enabled=true`);
  console.log('PASS report validation, privacy, rate limits, unblock, resolution, revocation and shutdown');
}

async function mobile(browser) {
  const a=await open(browser,alice,320,friends,safety);
  const b=await open(browser,bob,390,friends,safety);
  const button=(p,name)=>p.getByRole('button',{name,exact:true});
  const layout=async dialog=>assert(await dialog.evaluate(el=>
    el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().right<=innerWidth &&
    [...el.querySelectorAll('button,select')].every(node=>node.getBoundingClientRect().height>=44)));
  for (const p of [a,b]) {
    await p.locator('#mode').tap();
    await p.locator('#floor-share').tap();
    await p.locator('#privacy [data-close]').tap();
    await p.waitForFunction(()=>!document.querySelector('#floor-friends').hidden);
  }
  for (const [p,name] of [[a,'Bob'],[b,'Alice']]) {
    await button(p,'Interact with '+name).tap();
    await button(p,'Report player').tap();
    const dialog=p.locator('#report-sheet');
    await layout(dialog);
    assert.equal(await dialog.locator('textarea,input').count(),0);
    await dialog.locator('select').selectOption('username');
    if (p===b) {
      await p.keyboard.press('Escape');
      await dialog.waitFor({state:'hidden'});
      await button(p,'Close').tap();
      continue;
    }
    await button(p,'Send report').tap();
    await p.getByText('Report sent privately.').waitFor();
    await button(p,'Report player').tap();
    await dialog.locator('select').selectOption('username');
    await button(p,'Send report').tap();
    await dialog.getByText(/Limit reached/).waitFor();
    await button(p,'Cancel').tap();
  }
  assert(!await b.evaluate(()=>document.body.innerText.includes('Report sent')));
  await button(a,'Block').tap();
  await a.locator('#friends').tap();
  await button(a,'Blocked players').tap();
  const blocked=a.locator('#blocked-sheet');
  await blocked.getByText('Bob',{exact:true}).waitFor();
  await layout(blocked);
  await button(blocked,'Unblock').tap();
  await blocked.getByText('Player unblocked.').waitFor();
  await button(blocked,'Close').tap();
  await button(a,'Close').tap();
  await a.locator('.floor-peer').waitFor({timeout:12000});
  await button(b,'Interact with Alice').tap();
  await button(b,'Block').tap();
  await b.locator('#friends').tap();
  await button(b,'Blocked players').tap();
  await b.locator('#blocked-sheet strong').waitFor();
  await layout(b.locator('#blocked-sheet'));
  await button(b.locator('#blocked-sheet'),'Report player').tap();
  await b.locator('#report-reason').selectOption('spam');
  await b.evaluate(id=>window.authChange('SIGNED_IN',{user:{id}}),alice);
  assert.equal(await b.locator('dialog[open]').count(),0);
  assert.equal(await b.locator('#report-reason').inputValue(),'');
  assert.equal(await b.locator('#blocked-content').textContent(),'');
  assert.equal(await b.locator('#report-sheet strong').textContent(),'');
  assert.deepEqual(errors,[]);
  console.log('PASS 320/390 report and blocked dialogs, keyboard dismissal, unblock visibility and account switch');
}

(async()=>{
  await setup({friends:true,safety:true});
  await database();
  const browser=await chromium.launch({executablePath:process.env.RETRO_TEST_CHROMIUM || '/usr/bin/chromium'});
  try { await mobile(browser); }
  finally { pages.length=0; await browser.close(); }
})().catch(e=>{console.error(errors,e.stack);process.exitCode=1;}).finally(()=>db.close());
