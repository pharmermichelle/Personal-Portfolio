const { test, expect } = require('./fixtures');

const start = Date.UTC(2026, 11, 13);
const hour = 3600000;
const action = (page, name) => page.getByRole('button', { name, exact: true });

async function revisit(page, hours) {
  await page.clock.setFixedTime(start + hours * hour);
  await page.reload();
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(start);
  await page.goto('/daycurrent.html');
});

test('elapsed hours, 24-hour orbit, repeating resets, upgrades and streaks', async ({ page }) => {
  await page.locator('#new').click();
  await page.locator('#name').fill('Water plants');
  await page.locator('#unit').selectOption('1');
  await page.locator('#interval').fill('12');
  await page.locator('#priority').selectOption('high');
  await action(page, 'Save task').click();
  const bucket = page.locator('.bucket');
  const position = () => bucket.evaluate(b => [b.style.left, b.style.top]);
  const initial = await position();
  await revisit(page, 6);
  await expect(bucket).toHaveAccessibleName(/high priority, 50 percent full/);
  expect(await position()).toEqual(['87%', '50%']);
  await revisit(page, 24);
  expect(await position()).toEqual(initial);
  await expect(bucket).toHaveAccessibleName(/100 percent full. Overdue/);
  await expect(bucket).toHaveAttribute('data-priority', 'high');
  await expect(bucket).toHaveAttribute('data-over', 'true');
  for (let i = 1; i <= 5; i++) {
    if (i > 1) await revisit(page, i * 24);
    await action(page, 'Complete Water plants').click();
    await expect(bucket).toHaveAccessibleName(/, 0 percent full/);
  }
  await expect(page.locator('#status')).toHaveAttribute('data-result', 'unlock');
  await expect(page.locator('#status')).toContainText('Polished unlocked!');
  await expect(page.locator('#journey')).toContainText('5 completions until Garden Retreat');
  await revisit(page, 144);
  await expect(bucket).toHaveAttribute('data-tier', '1');
  await expect(page.locator('#tasks')).toContainText('Polished · 5 more to Premium');
  await expect(page.locator('#streak')).toHaveText('5 days');
  await expect(page.locator('#history p')).toHaveCount(5);
  await revisit(page, 192);
  await expect(page.locator('#streak')).toHaveText('0 days');
  await expect(page.locator('#best')).toContainText('5 days');
  await page.locator('#undo').click();
  await expect(page.locator('#best')).toContainText('4 days');
  await expect(bucket).toHaveAttribute('data-tier', '0');
});

test('one-time days, editing, same-day receipts and deletion', async ({ page }) => {
  await page.locator('#samples').click();
  await action(page, 'Edit Laundry').click();
  await page.locator('#name').fill('Linens');
  await page.locator('#repeat').selectOption('no');
  await page.locator('#interval').fill('6');
  await action(page, 'Save task').click();
  await expect(page.locator('.bucket').first()).toHaveAccessibleName(/Linens, normal priority, 50 percent/);
  await action(page, 'Complete Linens').click();
  await action(page, 'Complete Dishes').click();
  await page.reload();
  await expect(page.locator('#streak')).toHaveText('1 day');
  await expect(page.locator('#tasks')).not.toContainText('Linens');
  await expect(page.locator('#history')).toContainText('Linens');
  page.once('dialog', dialog => dialog.accept());
  await action(page, 'Delete Dishes').click();
  await page.reload();
  await expect(page.locator('#tasks')).not.toContainText('Dishes');
  await expect(page.locator('#history p')).toHaveCount(2);
});

for (const width of [320, 390]) {
  test('touch layout and reduced motion at ' + width, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile');
    await page.setViewportSize({ width, height: 740 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('#samples').tap();
    await page.locator('#go-horizon').tap();
    await expect(page.locator('.day')).toHaveCount(7);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator('nav button').evaluateAll(buttons => buttons.every(b => {
      const text = document.createRange();
      text.selectNodeContents(b);
      return b.offsetHeight >= 44 && text.getClientRects().length === 1;
    }))).toBe(true);
    await expect(page.locator('.bucket')).toHaveCount(4);
    expect(await page.locator('.bucket').evaluateAll(nodes => nodes.every(b => {
      const rect = b.getBoundingClientRect(), orbit = b.parentElement.getBoundingClientRect();
      return rect.width >= 44 && rect.height >= 44 && rect.left >= orbit.left &&
        rect.right <= orbit.right && rect.top >= orbit.top && rect.bottom <= orbit.bottom &&
        getComputedStyle(b.querySelector('.water')).transitionDuration === '0s';
    }))).toBe(true);
    await page.locator('.bucket').first().tap();
    await expect(action(page, 'Complete Laundry')).toBeFocused();
    await action(page, 'Edit Laundry').tap();
    await page.locator('#name').fill('A'.repeat(100));
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    expect(await fits()).toBe(true);
    await action(page, 'Save task').tap();
    await expect(page.locator('.bucket').first()).toHaveAccessibleName(/75 percent full/);
    expect(await fits()).toBe(true);
    await action(page, 'Complete ' + 'A'.repeat(100)).tap();
    await expect(page.locator('#undo')).toBeFocused();
    expect(await page.locator('.pour-mark').evaluate(mark => getComputedStyle(mark,'::before').animationName)).toBe('none');
    expect(await fits()).toBe(true);
    await page.setViewportSize({width:740,height:width});
    await expect(page.locator('#undo')).toBeInViewport();
    await page.locator('#undo').tap();
    await expect(page.locator('#completed')).toHaveText('0');
    expect(await fits()).toBe(true);
  });
}

test('inbox, calendar checklist and restoration', async ({ page }) => {
  await page.locator('#go-inbox').click();
  await page.locator('#dump').fill('Example report\nExample review');
  await page.locator('#capture button').click();
  await expect(page.locator('#captures article')).toHaveCount(2);
  await expect(page.locator('.bucket')).toHaveCount(0);
  await page.locator('#captures button').first().click();
  await page.locator('#repeat').selectOption('monthly');
  await page.locator('#monthday').fill('31');
  await page.locator('#task-options summary').click();
  await page.locator('#checks').fill('Draft\nReview');
  await action(page, 'Save task').click();
  await page.locator('.task-info summary').click();
  await page.locator('.task-info input').first().check();
  page.once('dialog', dialog => dialog.accept());
  await action(page, 'Complete Example report').click();
  await expect(page.locator('.task-info summary')).toContainText('0 / 2');
  await page.reload();
  await page.locator('#undo').click();
  await expect(page.locator('.task-info summary')).toContainText('1 / 2');
  await expect(page.locator('#points')).toHaveText('0');
  await expect(page.locator('#captures article')).toHaveCount(1);
});


test('daily priorities and world preview do not award or persist progress', async ({ page }) => {
  await page.locator('#samples').click();
  await expect(page.locator('#today-items .today-item')).toHaveCount(3);
  await expect(page.locator('#today-summary')).toContainText('0 completed today');
  await page.locator('#today-focus').click();
  await expect(page.locator('#focus')).toBeChecked();
  await expect(page.locator('#tasks article')).toHaveCount(3);
  await action(page, 'Preview Beyond the Stars').click();
  await expect(page.locator('#scene')).toHaveAttribute('data-theme', 'stars');
  await expect(page.locator('#preview-label')).toContainText('Preview');
  await expect(page.locator('#decor svg')).toHaveCount(4);
  await expect(page.locator('#points')).toHaveText('0');
  await expect(page.locator('#world-progress')).toContainText('10 completions');
  await action(page, 'Return to my world').click();
  await expect(page.locator('#scene')).toHaveAttribute('data-theme', 'coastal');
  await action(page, 'Preview Garden Retreat').click();
  await page.reload();
  await expect(page.locator('#scene')).toHaveAttribute('data-theme', 'coastal');
  await expect(page.locator('#preview-bar')).toBeHidden();
});

test('reordered checklist retains completed steps across edits and reload', async ({ page }) => {
  await page.locator('#new').click();
  await page.locator('#name').fill('Prepare report');
  await page.locator('#task-options summary').click();
  await page.locator('#checks').fill('Draft\nReview\nSend');
  await action(page, 'Save task').click();
  await page.locator('.task-info summary').click();
  await page.locator('.task-info input').first().check();
  await action(page, 'Edit Prepare report').click();
  await page.locator('#task-options summary').click();
  await page.locator('#checks').fill('Review\nDraft\nSend');
  await action(page, 'Save task').click();
  await expect(page.locator('.task-info summary')).toContainText('1 / 3');
  await expect(page.locator('.task-info details')).toHaveAttribute('open', '');
  await expect(page.locator('.task-info input').nth(1)).toBeChecked();
  await page.reload();
  await page.locator('.task-info summary').click();
  await expect(page.locator('.task-info input').nth(1)).toBeChecked();
});

test('seven local days group hourly projections and link back to the source task', async ({ page }) => {
  await page.locator('#new').click();
  await page.locator('#name').fill('Stretch');
  await page.locator('#unit').selectOption('1');
  await page.locator('#interval').fill('6');
  await action(page, 'Save task').click();
  await page.locator('#go-horizon').press('Enter');
  const days = page.locator('.day');
  await expect(days).toHaveCount(7);
  await expect(days.first().locator('.plan-item')).toHaveCount(1);
  await expect(days.first()).toContainText('2 more projected');
  await expect(days.nth(1)).toContainText('3 more projected');
  await expect(days.first().locator('.plan-item')).toBeVisible();
  await days.first().locator('.plan-item').press('Enter');
  await expect(page.locator('.task')).toBeFocused();
  await action(page, 'Back to horizon').press('Enter');
  await expect(page.locator('#horizon-panel')).toBeFocused();
  await revisit(page, 6);
  await expect(page.locator('[data-late]')).toHaveCount(0);
  await expect(days.first()).toContainText('Due now');
  await revisit(page, 7);
  await expect(page.locator('[data-late] .plan-item')).toHaveCount(1);
  await expect(page.locator('[data-today] .plan-item')).toContainText('Projected');
  await expect(page.locator('[data-today]')).toContainText('1 more projected');
});

test('locked worlds, daily scenery, saved selection and JSON round trip', async ({ page }) => {
  const scene = page.locator('#scene');
  const cards = page.locator('.world-card');
  await page.locator('#samples').click();
  await page.evaluate(at => {
    const key = 'daycurrent.prototype.v1';
    const data = JSON.parse(localStorage.getItem(key));
    data.settings.theme = 'stars';
    data.history = Array.from({length:9}, () => ({taskId:'old',name:'Done',at}));
    localStorage.setItem(key, JSON.stringify(data));
  }, start - 86400000);
  await page.reload();
  await expect(scene).toHaveAttribute('data-theme', 'coastal');
  await expect(cards.nth(1).locator('button:not(.preview-world)')).toBeDisabled();
  await action(page, 'Complete Laundry').click();
  await expect(page.locator('#status')).toContainText('Garden Retreat unlocked!');
  await cards.nth(1).locator('button:not(.preview-world)').press('Enter');
  await expect(scene).toHaveAttribute('data-theme', 'garden');
  await expect(scene.locator('.garden-art .daily > g')).toHaveCSS('opacity','1');
  expect(await page.evaluate(() => [...document.querySelectorAll('.slot')].every(node =>
    node.getBoundingClientRect().bottom <= document.querySelector('#scene-note').getBoundingClientRect().top))).toBe(true);
  await page.reload();
  await expect(scene).toHaveAttribute('data-theme', 'garden');
  await page.locator('#prefs').click();
  const download = page.waitForEvent('download');
  await page.locator('#export').click();
  const backup = await (await download).path();
  await page.locator('#undo').click();
  await expect(scene).toHaveAttribute('data-theme', 'coastal');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#file').setInputFiles(backup);
  await expect(page.locator('#status')).toHaveText('Backup restored.');
  await page.reload();
  await expect(scene).toHaveAttribute('data-theme', 'garden');
  await expect(page.locator('#completed')).toHaveText('10');
  await expect(cards.nth(2).locator('button:not(.preview-world)')).toBeDisabled();
});

test('completion drains in the live status area and retains accessible feedback without motion', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('#samples').click();
  await action(page,'Complete Laundry').press('Enter');
  const mark = page.locator('#status .pour-mark');
  const animation = () => mark.evaluate(m => getComputedStyle(m,'::before').animationName);
  await expect(mark).toHaveAttribute('aria-hidden','true');
  expect(await animation()).toBe('drain');
  await expect(mark).toHaveCSS('pointer-events','none');
  await expect(page.locator('#status')).toContainText('Laundry completed · Next');
  await expect(page.locator('#journey')).toContainText('1/3 sailboats today');
  await expect(page.locator('#undo')).toBeFocused();
  await page.locator('#prefs').click();
  await page.locator('#motion').selectOption('off');
  await action(page,'Complete Dishes').click();
  expect(await animation()).toBe('none');
  await page.reload();
  await expect(page.locator('#journey')).toContainText('2/3 sailboats today');
  await expect(page.locator('#motion')).toHaveValue('off');
});


test('daily rhythm pins at most three and restores a goal on undo', async ({page}) => {
  await page.locator('#samples').click();
  await page.locator('#rhythm').click();
  await action(page,'Morning').click();
  const goals=page.locator('#studio input[type=checkbox]');
  for(let i=0;i<4;i++)await goals.nth(i).click();
  await expect(goals.nth(3)).not.toBeChecked();
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('.today-item.pinned')).toHaveCount(3);
  await page.locator('.pinned button').first().press('Enter');
  await expect(page.locator('.today-item.pinned')).toHaveCount(2);
  await page.locator('#undo').click();
  await expect(page.locator('.today-item.pinned')).toHaveCount(3);
});

test('routine members earn once and a custom category survives reload', async ({page}) => {
  await page.locator('#more').click();
  await page.locator('#balance').click();
  await page.locator('#studio input').fill('Example projects');
  await action(page,'Add category').click();
  await page.keyboard.press('Escape');
  await page.locator('#bundles').click();
  await action(page,'Create routine').click();
  await page.locator('#studio form input').first().fill('Example bundle');
  await page.locator('#studio form select').selectOption({label:'◆ Example projects'});
  await page.locator('#studio textarea').fill('Test first\nTest second');
  await action(page,'Save routine').click();
  page.once('dialog',d=>d.accept());
  await action(page,'Activate').click();
  await expect(action(page,'Active · 2')).toBeDisabled();
  await page.keyboard.press('Escape');
  await action(page,'Complete Test first').click();
  await page.reload();
  await expect(page.locator('#points')).toHaveText('10');
  await page.locator('#filter').selectOption({label:'◆ Example projects'});
  await expect(page.locator('#tasks .task')).toHaveCount(2);
  await page.locator('#bundles').click();
  await expect(page.locator('#studio')).toContainText('1 of 2 completed');
});

test('world view is read-only for tasks and progression, with saved slots and seasons', async ({page}) => {
  await page.locator('#samples').click();
  await action(page,'Complete Laundry').click();
  const builder=page.locator('.builder').first();
  await builder.locator('summary').click();
  await builder.locator('select').nth(1).selectOption('0');
  const read=()=>page.evaluate(()=>{
    const {tasks,history}=JSON.parse(localStorage.getItem('daycurrent.prototype.v1'));
    return {tasks,history};
  });
  const before=await read();
  await page.locator('#look').click();
  await expect(page.locator('#orbit')).toBeHidden();
  await page.locator('#season').selectOption('autumn');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('#scene')).toHaveAttribute('data-season','autumn');
  await expect(page.locator('#decor svg')).toHaveCount(2);
  expect(await read()).toEqual(before);
  await builder.locator('summary').click();
  await builder.getByText('Restore defaults').click();
  await expect(page.locator('#decor svg')).toHaveCount(1);
  await page.locator('#undo').click();
  await expect(page.locator('#decor svg')).toHaveCount(0);
});

test('v1.0 schema migrates with schedules and rewards, and chapter ten is earned only at 10,000', async ({page}) => {
  const key='daycurrent.prototype.v1';
  const data={
    version:2,inbox:[],
    tasks:[{id:'example',name:'Example responsibility',category:'home',priority:'high',
      duration:24*hour,start,repeat:true,count:10,archived:false,equip:1,steps:[{name:'Example step',done:true}],
      rule:{mode:'fixed',span:24*hour,unit:24,days:[],date:1,clock:540}}],
    history:Array.from({length:10},(_,i)=>({at:start-i*hour,taskId:'example',name:'Example responsibility'})),
    settings:{theme:'garden',sound:false,calm:true,seen:true,hidden:['garden0']}
  };
  await page.evaluate(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{key,data});
  await page.reload();
  await expect(page.locator('#scene')).toHaveAttribute('data-theme','garden');
  await expect(page.locator('#points')).toHaveText('100');
  await expect(page.locator('#tasks')).toContainText('1 / 1');
  await page.locator('#look').click();
  await page.locator('#season').selectOption('winter');
  const migrated=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  expect(migrated.version).toBe(3);
  expect(migrated.tasks).toEqual(data.tasks);
  expect(migrated.history).toEqual(data.history);
  expect(migrated.settings).toMatchObject(data.settings);
  await page.keyboard.press('Escape');
  await page.evaluate(key=>{
    const state=JSON.parse(localStorage.getItem(key));
    while(state.history.length<9999)state.history.push({at:1,taskId:'former',name:'Archived example'});
    localStorage.setItem(key,JSON.stringify(state));
  },key);
  await page.reload();
  await expect(page.locator('#district')).toHaveAttribute('data-chapter','9');
  await action(page,'Complete Example responsibility').click();
  await expect(page.locator('#district')).toHaveAttribute('data-chapter','10');
  await page.locator('#undo').click();
  await expect(page.locator('#district')).toHaveAttribute('data-chapter','9');
});

test('Stay Ahead projects actual repeats and previews without changing the saved day', async ({page}) => {
  const noon=await page.evaluate(()=>new Date(2026,11,13,12).getTime());
  await page.clock.setFixedTime(noon);
  await page.evaluate(() => {
    const task=make('Practice',48,'high',true,'work',.75);
    task.effort=5;
    state.tasks=[task,{...task,id:'later',name:'Leave until due',early:false},
      {...task,id:'future',name:'Not started',start:Date.now()+DAY},
      {...task,id:'pause',name:'Paused',paused:Date.now()}];
    save();render();
  });
  const snapshot=()=>page.evaluate(()=>localStorage.getItem('daycurrent.prototype.v1'));
  const before=await snapshot();
  await page.locator('#prepare').click();
  await page.locator('#studio select').selectOption('5');
  await expect(page.locator('#studio .line')).toHaveCount(1);
  await expect(page.locator('#studio .sky-tile').nth(1)).toContainText('10 min');
  await page.locator('#studio input').check();
  await expect(page.locator('#studio .sky-tile').nth(1)).toContainText('5 min');
  await expect(page.locator('#studio')).toContainText('Preview only');
  expect(await snapshot()).toEqual(before);
  expect(await page.evaluate(()=>{
    const t=active()[0],n=Date.now();
    const events=outlook([t],n,new Set([t.id]))[3].events;
    return [events[0].at===advance(t,n),events.length,events.every(x=>x.projected)];
  })).toEqual([true,3,true]);
});

test('reminders require permission action, respect quiet hours and remember snooze and dismissal', async ({page})=>{
  await page.evaluate(()=>{
    window.permissionCalls=0;
    Object.defineProperty(window,'Notification',{configurable:true,value:{
      permission:'default',requestPermission:async()=>{window.permissionCalls++;return 'denied'}
    }});
    state.tasks=[make('Example reminder',4,'normal',true,'home',.75)];
    save();render();
  });
  await page.locator('#reminders').click();
  expect(await page.evaluate(()=>window.permissionCalls)).toBe(0);
  await action(page,'Enable browser notifications').click();
  expect(await page.evaluate(()=>window.permissionCalls)).toBe(1);
  await expect(page.locator('#studio')).toContainText('Permission unavailable');
  await action(page,'Snooze 1 hour').click();
  await expect(page.locator('#studio')).toContainText('All quiet');
  await revisit(page,1);
  await page.locator('#reminders').click();
  await action(page,'Dismiss').click();
  await page.reload();
  await expect(page.locator('#reminders')).toContainText('0');
  await action(page,'Complete Example reminder').click();
  await expect(page.locator('#reminders')).toContainText('1');
  expect(await page.evaluate(()=>[inWindow(0,1260,420),inWindow(720,1260,420)])).toEqual([true,false]);
});

test('shared chores wait for review, return with a note, confirm once and undo to pending', async ({page})=>{
  await page.locator('#profiles').click();
  await page.locator('#studio form input').fill('Comet');
  await page.locator('#studio form select').first().selectOption('Child');
  await action(page,'Create profile').click();
  await page.keyboard.press('Escape');
  await page.locator('#new').click();
  await page.locator('#name').fill('Pack a bag');
  await page.locator('#task-options summary').click();
  await page.locator('#needs-review').check();
  await action(page,'Save task').click();
  async function switchTo(label){
    await page.locator('#profiles').click();
    await page.locator('#studio select').first().selectOption({label});
  }
  await switchTo('Comet');
  await action(page,'Ready for review Pack a bag').click();
  await expect(page.locator('#points')).toHaveText('0');
  await switchTo('All household tasks');
  await page.locator('#pending').click();
  page.once('dialog',d=>d.accept('Check the pocket together'));
  await action(page,'Return with a note').click();
  await page.keyboard.press('Escape');
  await switchTo('Comet');
  await expect(page.locator('#chores')).toContainText('Check the pocket together');
  await action(page,'Ready for review Pack a bag').click();
  await switchTo('All household tasks');
  await page.locator('#pending').click();
  await action(page,'Confirm').press('Enter');
  await page.evaluate(()=>complete(state.tasks[0],true));
  await page.reload();
  await expect(page.locator('#points')).toHaveText('10');
  await page.locator('#profiles').click();
  await expect(page.locator('#studio')).toContainText('Helping hands');
  await page.keyboard.press('Escape');
  await page.locator('#undo').click();
  await expect(page.locator('#pending')).toContainText('1 ready');
  await expect(page.locator('#points')).toHaveText('0');
});

test('focus sessions pause across reloads and never finish the task',async ({page})=>{
  await page.locator('#samples').click();
  await page.locator('#more').click();
  await page.locator('#timer-start').click();
  await action(page,'5 min').click();
  await action(page,'Start session').click();
  await action(page,'Pause').click();
  await revisit(page,2);
  await expect(page.locator('#session')).toContainText('5:00');
  await page.locator('#session').click();
  await action(page,'Resume').click();
  await revisit(page,3);
  await expect(page.locator('#session')).toHaveText('Session finished');
  await expect(page.locator('#completed')).toHaveText('0');
});

test('availability changes suggestions without moving deadlines, recovery postpones only on submit',async ({page})=>{
  await page.evaluate(()=>{
    state.tasks=[{...make('Example errand',24,'high',true,'errands',1.1),effort:5}];
    save();render();
  });
  const deadline=()=>page.evaluate(()=>due(active()[0]));
  const initial=await deadline();
  await page.locator('#more').click();
  await page.locator('#hours').click();
  await page.getByLabel('Use a different budget today').check();
  await page.getByLabel('Today only',{exact:false}).fill('0');
  await action(page,'Save availability').click();
  await expect(page.locator('#studio')).toContainText('Nothing fits');
  await page.locator('#studio select').selectOption('5');
  await expect(page.locator('#studio .line')).toHaveCount(1);
  await page.keyboard.press('Escape');
  expect(await deadline()).toBe(initial);
  await page.locator('#reset-day').click();
  await page.locator('#studio').getByText('Postpone',{exact:true}).click();
  await page.locator('#delay-back').click();
  expect(await deadline()).toBe(initial);
  await page.locator('#studio').getByText('Postpone',{exact:true}).click();
  await page.locator('#delay-week').click();
  await action(page,'Move deadline').click();
  await page.reload();
  expect(await deadline()).toBeGreaterThan(initial);
  await expect(page.locator('#points')).toHaveText('0');
});

test('practice is isolated and can be skipped or replayed with the keyboard', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('#begin').press('Enter');
  const next=page.locator('#tour-next');
  await next.press('Enter');
  await page.locator('#tour-back').press('Enter');
  await expect(page.locator('#lesson')).toHaveText('Your living world');
  await page.locator('#tour-skip').click();
  await page.reload();
  await expect(page.locator('#welcome')).toBeHidden();
  await page.locator('#prefs').click();
  await page.locator('#replay').click();
  for(let step=0;step<5;step++)await next.press('Enter');
  await expect(next).toHaveText('Done · Laundry');
  await next.press('Enter');
  await expect(page.locator('#demo .spark')).toHaveCount(0);
  await expect(page.locator('#lesson')).toHaveText('A fresh start');
  for(let step=0;step<3;step++)await next.press('Enter');
  await expect(page.locator('#name')).toBeFocused();
  await page.keyboard.press('Escape');
  await page.reload();
  expect(await page.evaluate(()=>[state.tasks.length,state.history.length])).toEqual([0,0]);
  await expect(page.locator('#points')).toHaveText('0');
});

test('Quick Add previews a two-day cycle, keeps child assignment and resets from completion',async({page})=>{
  await page.locator('#profiles').click();
  await page.locator('#studio form input').fill('Moon');
  await page.locator('#studio form select').first().selectOption('Child');
  await action(page,'Create profile').click();
  await page.keyboard.press('Escape');
  await page.locator('#new').click();
  await expect(page.locator('#checks')).toBeHidden();
  await page.locator('#presets button').first().click();
  await page.locator('#owner').selectOption({label:'Moon'});
  await expect(page.locator('#timing')).toContainText('2 days after you finish');
  expect(await page.evaluate(()=>state.tasks.length)).toBe(0);
  await page.locator('#name').press('Enter');
  await revisit(page,24);
  await expect(page.locator('.bucket')).toHaveAccessibleName(/Laundry, normal priority, 50 percent/);
  await expect(page.locator('.task-info')).toContainText('Moon');
  await action(page,'Finish Laundry').click();
  await revisit(page,36);
  await expect(page.locator('.bucket')).toHaveAccessibleName(/25 percent/);
  await action(page,'Edit Laundry').click();
  await expect(page.locator('#owner option:checked')).toHaveText('Moon');
  await page.locator('#cancel').click();
  await page.locator('#home').click();
  await expect(page.locator('#new')).toBeFocused();
  await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
});

test('calendar aliases keep their anchor and compact form reflows at double text size',async({page})=>{
  await page.locator('#new').click();
  await page.locator('#name').fill('Example call');
  await page.locator('#repeat').selectOption('weeklyDay');
  await expect(page.locator('#interval')).toBeHidden();
  await page.locator('#clock').fill('10:00');
  await action(page,'Save task').click();
  const timing=()=>page.evaluate(()=>{const {rule,anchor,start,duration}=state.tasks[0];return {rule,anchor,start,duration}});
  const original=await timing();
  expect(original.rule.mode).toBe('fixed');
  expect(original.rule.span).toBe(168*hour);
  await revisit(page,1);
  await action(page,'Edit Example call').click();
  await page.locator('#priority').selectOption('high');
  await action(page,'Save task').click();
  expect(await timing()).toEqual(original);
  await action(page,'Complete Example call').click();
  expect((await timing()).anchor).toBe(original.anchor+168*hour);
  await page.evaluate(()=>{document.documentElement.style.fontSize='200%';render()});
  await page.locator('#new').click();
  await page.locator('#repeat').selectOption('once');
  await expect(page.locator('#deadline')).toBeVisible();
  await page.locator('#task-options summary').click();
  for(const width of [320,390,1200]){
    await page.setViewportSize({width,height:740});
    expect(await page.evaluate(()=>[document.documentElement,document.getElementById('editor')].every(e=>e.scrollWidth<=e.clientWidth+1))).toBe(true);
  }
});
