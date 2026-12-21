const {db,alice,bob,setup,open,rpc,pages,errors}=require('./arcade-floor-social.cjs');
const {friends}=require('./arcade-floor-friends.cjs');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const catalog=require('node:vm').runInNewContext(fs.readFileSync('retro-game-catalog.js','utf8'),{window:{}});
async function invites(id,{tab_id,operation,target_token=null,game_key=null},name){
  try{
    const data=await db.transaction(async tx=>{
      await tx.exec(`set local test.uid='${id}'; set local role authenticated`);
      const result=name==='arcade_game_status'
        ? await tx.query('select arcade_game_status($1,$2) as data',[tab_id,operation])
        : await tx.query('select arcade_game_invites($1,$2,$3,$4) as data',[tab_id,operation,target_token,game_key]);
      return result.rows[0].data;
    });
    for(const uid of [alice,bob])assert(!JSON.stringify(data).includes(uid));
    return {data};
  }catch(e){
    if(!['Unavailable','Invite limit'].includes(e.message))throw e;
    return {error:{message:e.message}};
  }
}
const age=()=>db.exec("update floor_private.invite_limits set sent=array(select t-interval '11 seconds' from unnest(sent) t)");
async function database(){
  const a=crypto.randomUUID(),b=crypto.randomUUID(),other=crypto.randomUUID();
  const floor=(expected_user,tab_id,action)=>rpc(expected_user,{expected_user,tab_id,action,px:665,py:1115,facing:'down',walking:false});
  const call=(id,tab_id)=>(operation,target_token,game_key)=>invites(id,{tab_id,operation,target_token,game_key});
  const A=call(alice,a),B=call(bob,b);
  const status=(id,tab_id,operation)=>invites(id,{tab_id,operation},'arcade_game_status');
  const denied=async(p,msg='Unavailable')=>assert.equal((await p).error?.message,msg);
  for(const sql of ["set local role anon; select arcade_game_invites(gen_random_uuid(),'list')",
    "set local role authenticated; select * from floor_private.invitations"]){
    await assert.rejects(db.transaction(tx=>tx.exec(sql)),/permission denied/);
  }
  await denied(A('list'));
  await denied(status(alice,a,'prepare'));
  await floor(alice,a,'join');
  await floor(bob,b,'join');
  const handle=(await db.query('select handle from floor_private.players where owner=$1',[bob])).rows[0].handle;
  await denied(A('send',handle,'2048'));
  const link=(await friends(alice,{tab_id:a,operation:'send',target_token:handle})).data[0].token;
  await denied(A('send',link,'2048'));
  await friends(bob,{tab_id:b,operation:'accept',target_token:link});
  await denied(A('send',link,'https://example.invalid'));
  await denied(call(bob,a)('send',link,'2048'));
  await denied(call(other,a)('send',link,'2048'));
  const send=()=>A('send',link,'2048');
  const sent=(await send()).data.friends[0].invite;
  assert(!sent.incoming);
  // Even a live third beta player with both opaque tokens has no access.
  const thirdTab=crypto.randomUUID(),C=call(other,thirdTab);
  await db.exec(`insert into auth.users values ('${other}');
    update profiles set username='ThirdPlayer' where id='${other}';
    insert into floor_private.beta values ('${other}')`);
  await floor(other,thirdTab,'join');
  assert.deepEqual((await C('list')).data.friends,[]);
  await denied(C('send',link,'2048'));
  await denied(C('accept',sent.ticket));
  await denied(C('cancel',sent.ticket));
  await db.exec(`delete from auth.users where id='${other}'`);
  await denied(A('accept',sent.ticket));
  await denied(B('cancel',sent.ticket));
  await denied(B('send',link,'2048'));
  await denied(send(),'Invite limit');
  await age();
  await denied(send());
  assert.equal((await B('decline',sent.ticket)).data.accepted,null);
  await denied(B('accept',sent.ticket));
  const second=(await send()).data.friends[0].invite;
  await A('cancel',second.ticket);
  await denied(B('accept',second.ticket));
  await age();
  const third=(await send()).data.friends[0].invite;
  await db.exec("update floor_private.invitations set expires=now()-interval '1 second'");
  await denied(B('accept',third.ticket));
  assert.equal((await B('list')).data.friends[0].invite,null);
  const cleanup=(await db.query("select command from cron.job where jobname='arcade-invite-expiration'")).rows[0].command;
  await db.exec(cleanup);
  assert.equal((await db.query('select * from floor_private.invitations')).rows.length,0);
  await age();
  const fourth=(await send()).data.friends[0].invite;
  await floor(bob,b,'leave');
  await denied(send());
  await floor(bob,b,'join');
  await denied(B('accept',fourth.ticket));
  await age();
  const fifth=(await send()).data.friends[0].invite;
  assert.equal((await B('accept',fifth.ticket)).data.accepted,'2048');
  await denied(B('accept',fifth.ticket));
  await age();
  await denied(send(),'Invite limit');
  const cap=(await status(bob,b,'prepare')).data;
  // Simulate a game navigation that lost the pagehide leave request.
  assert.equal((await A('list')).data.friends[0].playing,false);
  await denied(status(alice,cap,'playing'));
  await status(bob,cap,'playing');
  assert.equal((await A('list')).data.friends[0].playing,true);
  await status(bob,cap,'stop');
  assert.equal((await A('list')).data.friends[0].playing,false);
  await floor(bob,b,'join');
  await db.exec('delete from floor_private.invite_limits');
  for(const game of catalog){
    const ticket=(await A('send',link,game.id)).data.friends[0].invite.ticket;
    assert.equal((await B('accept',ticket)).data.accepted,game.id);
    await db.exec('delete from floor_private.invite_limits');
  }
  const revoked=(await send()).data.friends[0].invite;
  await db.exec(`delete from floor_private.beta where account='${bob}'`);
  assert.deepEqual((await A('list')).data.friends,[]);
  await denied(B('accept',revoked.ticket));
  await db.exec(`insert into floor_private.beta values ('${bob}')`);
  await floor(bob,b,'join');
  await denied(B('accept',revoked.ticket));
  await age();
  const last=(await send()).data.friends[0].invite;
  await friends(bob,{tab_id:b,operation:'block',target_token:link});
  await denied(A('cancel',last.ticket));
  await denied(B('send',link,'2048'));
  await denied(send());
  assert.equal((await db.query('select * from floor_private.invitations')).rows.length,0);
  await db.exec("update floor_private.settings set enabled=false");
  await denied(A('list'));
  await db.exec("delete from floor_private.blocks;delete from floor_private.invite_limits;update floor_private.settings set enabled=true");
  console.log('PASS permissions, consent, relationship, spoofing, duplicate, rate, expiry, replay, reconnect, playing privacy, 37 IDs, blocks and shutdown');
}
async function mobile(browser){
  const a=await open(browser,alice,320,friends,null,invites);
  const b=await open(browser,bob,390,friends,null,invites);
  const btn=(p,name)=>p.getByRole('button',{name,exact:true});
  const layout=async(p,id,file)=>{
    assert(await p.locator(id).evaluate(el=>el.scrollWidth<=el.clientWidth &&
      el.getBoundingClientRect().right<=innerWidth &&
      [...el.querySelectorAll('button:not([hidden]),select')].every(n=>n.getBoundingClientRect().height>=44)));
    await p.waitForTimeout(320); // let the browser touch highlight fade
    if(process.env.INVITE_SHOTS)await p.screenshot({path:process.env.INVITE_SHOTS+'/'+file+'.png'});
  };
  for(const p of [a,b]){
    await p.tap('#mode');await p.tap('#floor-share');await p.tap('#privacy [data-close]');
    await p.waitForFunction(()=>!document.querySelector('#floor-friends').hidden);
  }
  await btn(a,'Interact with Bob').tap();
  assert.equal(await btn(a,'Invite to Game').count(),0);
  await btn(a,'Send friend request').tap();
  await btn(a,'Cancel request').waitFor();
  await b.tap('#friends');
  await b.tap('#requests-tab');
  await btn(b,'Accept').tap();
  await b.getByText('Friend added.').waitFor();
  await b.keyboard.press('Escape');
  await a.keyboard.press('Escape');
  await a.tap('#friends');
  await btn(a,'Bob').tap();
  await btn(a,'Invite to Game').tap();
  assert.equal(await a.locator('#invite-game option').count(),37);
  await a.selectOption('#invite-game','brick-blitz');
  await layout(a,'#invite-sheet','picker-320');
  await a.tap('#invite-send');
  await btn(a,'Cancel').waitFor();
  await b.waitForSelector('#pending',{timeout:12000});
  await b.tap('#friends');
  await btn(b,'Accept').waitFor();
  await b.locator('.invite-card img').evaluate(el=>el.decode());
  await layout(b,'#friends-sheet','incoming-390');
  await btn(b,'Accept').tap();
  await b.waitForSelector('#cancel-walk');
  assert(await b.isHidden('#preview'));
  await b.waitForSelector('#preview',{timeout:12000});
  assert.equal(await b.textContent('#game-title'),'Brick Blitz');
  assert(!await b.isChecked('#playing-choice input'));
  await b.tap('#preview [data-close]');
  await age();
  await a.keyboard.press('Escape');
  await btn(a,'Interact with Bob').tap();
  await btn(a,'Invite to Game').tap();
  await a.selectOption('#invite-game','simon-says');
  await a.tap('#invite-send');
  await btn(a,'Cancel').waitFor();
  await b.setViewportSize({width:430,height:932});
  await b.tap('#friends');
  await btn(b,'Accept').waitFor();
  await layout(b,'#friends-sheet','incoming-430');
  await btn(b,'Accept').tap();
  await b.waitForSelector('#preview');
  assert.equal(await b.textContent('#game-title'),'Simon Says');
  assert(b.url().endsWith('arcade-floor.html'));
  await b.route('**/retro-arcade-header.js*',r=>r.fulfill({path:'retro-arcade-header.js'}));
  await b.route('**/minigame/retro-classics/**',r=>r.fulfill({contentType:'text/html',body:
    '<body><script>const api=window.retroArcadeSupabaseClient;api.auth.getSession=async()=>({data:{session:{user:{id:"'+bob+'"}}}});window.supabase={createClient:()=>api};</script><script src="/retro-arcade-header.js"></script></body>'}));
  await b.check('#playing-choice input');
  await b.tap('#play-button');
  await b.waitForURL('**/minigame/retro-classics/index.html?game=simon');
  await btn(b,'Stop sharing status').waitFor();
  await a.keyboard.press('Escape');
  await a.tap('#friends');
  await a.locator('#friends-content').getByText(/Currently playing/).waitFor({timeout:15000});
  await btn(b,'Stop sharing status').tap();
  await a.getByText(/Not sharing here/).waitFor({timeout:12000});
  await a.evaluate(()=>window.authChange('SIGNED_OUT',null));
  assert(await a.isHidden('#friends-sheet'));
  assert.equal(await a.textContent('#invite-alert'),'');
  assert.deepEqual(errors,[]);
  console.log('PASS 320/390/430, avatar/name, badges, cabinet walk, directory preview, Play Now, opt-in status, stop and logout');
}
(async()=>{
 await setup({friends:true,safety:true,emotes:true,invitations:true});
 await database();
 const browser=await chromium.launch({executablePath:process.env.RETRO_TEST_CHROMIUM||'/usr/bin/chromium'});
 try{await mobile(browser);}catch(error){
   console.error(errors,await pages[0].locator('#friends-content').textContent(),
     (await db.query('select count(*) as total from floor_private.players')).rows,
     (await db.query('select active from floor_private.playing')).rows);
   throw error;
 }finally{pages.length=0;await browser.close();}
 await db.exec('update floor_private.settings set enabled=false');
 const guide=fs.readFileSync('docs/retro-game-hub/clubhouse/invitations/README.md','utf8');
 await db.exec(guide.split('```sql')[1].split('```')[0]);
 assert.equal((await db.query("select to_regclass('floor_private.invitations') as name")).rows[0].name,null);
 assert.equal((await db.query("select * from floor_private.connections where accepted")).rows.length,1);
 assert.equal((await db.query("select * from cron.job where jobname='arcade-invite-expiration'")).rows.length,0);
 console.log('PASS isolated rollback preserves existing friendship');
})().catch(e=>{console.error(e.stack);process.exitCode=1;}).finally(()=>db.close());
