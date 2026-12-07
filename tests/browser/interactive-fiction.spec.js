const { test, expect } = require('./fixtures');
const route='/minigame/game.html';

test('interactive fiction is visible on Projects and absent from the arcade catalog',async({page})=>{
  await page.goto('/projects.html#adventure');
  const card=page.locator('[data-project-id="adventure"]');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Interactive Fiction');
  await expect(card.getByRole('link',{name:/Explore the stories/})).toHaveAttribute('href','minigame/game.html');
  await page.goto('/retro-game-hub.html');
  await expect(page.getByRole('link',{name:'Play Choose Your Adventure'})).toHaveCount(0);
  await expect(page.locator('a[href="minigame/game.html"]')).toHaveCount(0);
  await page.goto(route);
  await expect(page.getByRole('navigation',{name:'Portfolio navigation'})).toBeVisible();
  await expect(page.getByRole('link',{name:/Back to projects/})).toHaveAttribute('href','../projects.html#adventure');
  await expect(page.getByRole('navigation',{name:'Arcade navigation'})).toHaveCount(0);
  await expect(page.locator('script[src*="retro-arcade-header"],[data-arcade-gameplay],[data-arcade-display-ad],link[href*="/arcade-app/"]')).toHaveCount(0);
  await expect(page.locator('#game-grid article')).toHaveCount(5);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('healthcare wrong choices return to the same patient, including both stable side cases',async({page})=>{
  await page.goto(route);
  const caseCard=page.locator('#healthcare');
  const story=caseCard.locator('.story-text');
  const choose=text=>caseCard.getByRole('button',{name:text,exact:true}).click();
  await choose('Take the ankle patient first because they arrived earlier.');
  await expect(story).toContainText('Learning rewind');
  await choose('Return to Mr. Ellis at triage.');
  await expect(story).toContainText('Mr. Ellis, 68');
  await choose('Send Mr. Ellis to routine registration before assessing him.');
  await choose('Reassess the patient\'s priority.');
  await choose('Recognize a possible stroke and activate the emergency stroke pathway immediately.');
  await choose('Record the arrival time as the time symptoms began.');
  await choose('Clarify and report the timeline.');
  await choose('Wait until the entire medical history is entered before calling the stroke team.');
  await choose('Coordinate the assessment and handoff.');
  await choose('Report the sudden symptoms, both times (last known well and discovery), vital signs and glucose as available.');
  await choose('Leave the monitored patient to handle the stable rash yourself.');
  await expect(story).toContainText('Learning rewind');
  await choose('Coordinate both patients\' care.');
  await choose('Give him water to see if he can swallow.');
  await choose('Return to bedside safety.');
  await choose('Keep him without oral intake until the protocol-directed swallow screen permits it; delegate the waiting-room reassessment.');
  await choose('Assume the new team has everything in the electronic record and leave without a verbal handoff.');
  await choose('Give the receiving team a structured report.');
  await choose('Provide a structured handoff: symptoms, last known well, assessment findings, medication uncertainty and pending checks.');
  await choose('Follow the patient\'s story to the outcome.');
  await expect(story).toContainText('CASE COMPLETE: Every Minute Matters');
  await expect(story).toContainText('helped save his life');
  await expect(caseCard.getByRole('button')).toHaveCount(1);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('adventureEndings:healthcare')))).toEqual(['Every Minute Matters']);
  await choose('Revisit the case');
  await expect(story).toContainText('Mr. Ellis, 68');
});

test('all healthcare nodes can reach exactly one ending and original story progress survives',async({page})=>{
  await page.goto(route);
  const graph=await page.evaluate(()=>{
    const nodes=stories.healthcare, entries=Object.entries(nodes);
    const endings=entries.filter(([,n])=>n.ending).map(([key])=>key);
    const unreachable=entries.filter(([key])=>{
      const seen=new Set(),todo=[key];
      while(todo.length){const k=todo.pop();if(seen.has(k))continue;seen.add(k);if(nodes[k]?.ending)return false;for(const o of nodes[k]?.options||[])todo.push(o.next);}
      return true;
    }).map(([key])=>key);
    const invalid=entries.flatMap(([key,node])=>(node.options||[]).filter(o=>!nodes[o.next]).map(o=>key+':'+o.next));
    return {endings,unreachable,invalid,original:Object.keys(stories).filter(k=>k!=='healthcare')};
  });
  expect(graph).toEqual({endings:['recovery'],unreachable:[],invalid:[],original:['whimsical','horror','steampunk','itSupport']});
  await page.evaluate(()=>localStorage.setItem('whimsicalEndings',JSON.stringify(['The Accidental Monarch'])));
  await page.reload();
  await expect(page.locator('#whimsical .story-text')).toContainText('squirrel');
  expect(await page.evaluate(()=>localStorage.getItem('whimsicalEndings'))).toContain('The Accidental Monarch');
});
