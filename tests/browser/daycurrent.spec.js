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
  await page.locator('#checks').fill('Draft\nReview\nSend');
  await action(page, 'Save task').click();
  await page.locator('.task-info summary').click();
  await page.locator('.task-info input').first().check();
  await action(page, 'Edit Prepare report').click();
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
