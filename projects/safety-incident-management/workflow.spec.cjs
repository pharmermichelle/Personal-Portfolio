const { test, expect } = require('@playwright/test');
const path = require('node:path');

const url = 'http://safety-demo.test/';
const types = { 'index.html': 'text/html', 'app.mjs': 'text/javascript', 'model.mjs': 'text/javascript', 'styles.css': 'text/css', 'case-study.css': 'text/css', 'case-study.html': 'text/html', 'case-study.mjs': 'text/javascript' };

test.beforeEach(async ({ page }) => {
  await page.route('**/*', route => {
    const requested = route.request().url().split('?')[0];
    const file = requested === url ? 'index.html' : requested.replace(url, '');
    return Object.hasOwn(types, file) ? route.fulfill({ path: path.join(__dirname, file), contentType: types[file] }) : route.abort();
  });
  await page.goto(url);
});

const button = (page, name) => page.getByRole('button', { name, exact: true });
const save = page => button(page, 'Save').click();

test('near miss through investigation, action evidence and resolution, with reload and reset', async ({ page }) => {
  await button(page, 'Report an incident').click();
  await page.getByLabel('Report title').fill('Demo tray near miss');
  await page.getByRole('combobox', { name: 'Report type' }).selectOption('Near miss');
  await page.getByLabel('What happened?').fill('A fictional lab tray went to the wrong staging slot.');
  await save(page);
  await expect(page.getByRole('heading', { name: 'Demo tray near miss' })).toBeVisible();
  await button(page, 'Record investigation').click();
  await page.getByLabel('Findings').fill('The slots used similar names.');
  await page.getByLabel('Root cause').fill('Slot labels lacked distinct identifiers.');
  await save(page);
  await button(page, 'Assign action').click();
  await page.getByRole('combobox', { name: 'Action type' }).selectOption('Preventive');
  await page.getByLabel('Action title').fill('Replace tray labels');
  await save(page);
  await expect(button(page, 'Resolve incident')).toHaveCount(0);
  await expect(page.getByText('Complete all assigned actions before resolving.')).toBeVisible();
  await button(page, 'Document action completion').click();
  await page.getByLabel('Completion evidence').fill('Both label sets checked.');
  await save(page);
  await button(page, 'Resolve incident').click();
  await page.getByLabel('Resolution summary').fill('Verified corrected labels in simulation.');
  await save(page);
  await expect(page.getByText('Verified corrected labels in simulation.')).toBeVisible();
  await page.reload();
  await button(page, 'Incidents').click();
  await page.getByRole('combobox', { name: 'Filter by status' }).selectOption('Resolved');
  await expect(button(page, 'Demo tray near miss')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await button(page, 'Reset Demo').click();
  await button(page.getByRole('dialog'), 'Reset Demo').click();
  await expect(button(page, 'Demo tray near miss')).toHaveCount(0);
});

test('log a recurring check and acknowledge the latest SOP version', async ({ page }) => {
  await button(page, 'Safety & Compliance').click();
  await button(page, 'Cleaning & eyewash').click();
  await button(page, 'Log record').click();
  await page.getByLabel('Station').fill('Demo eyewash station B');
  await page.getByLabel('Cleaning or flush result').fill('Flow and caps rechecked.');
  await save(page);
  await expect(page.getByText('Flow and caps rechecked.')).toBeVisible();
  await expect(page.getByText('Historical', { exact: true })).toBeVisible();
  await button(page, 'Back to Safety & Compliance').click();
  await button(page, 'SOPs').click();
  await button(page, 'Add version').click();
  await page.getByLabel('Procedure or version changes').fill('Add a battery runtime check.');
  await save(page);
  await button(page, 'Acknowledge current version').click();
  await page.getByRole('combobox', { name: 'Department' }).selectOption('Pharmacy');
  await save(page);
  await expect(page.getByText('Acknowledged by Pharmacy')).toBeVisible();
});

test('case study launches the guided near miss and walks it to resolution', async ({ page }) => {
  await page.getByRole('link', { name: 'Read Case Study' }).click();
  await expect(page.getByRole('heading', { name: 'Safety & Incident Management System', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'Launch Demo' }).click();
  await expect(page.getByRole('heading', { name: 'Investigate the near miss', exact: true })).toBeVisible();
  const guideStep = async label => {
    await expect(page.locator('main button.primary')).toHaveCount(1);
    await expect(button(page, label)).toHaveCount(1);
    await button(page, label).click();
  };
  await guideStep('Record investigation');
  await expect(page.getByLabel('Findings')).toHaveValue(/Similar labels/);
  await save(page);
  await guideStep('Assign preventive action');
  await expect(page.getByRole('combobox', { name: 'Action type' })).toHaveValue('Preventive');
  await save(page);
  await guideStep('Document action completion');
  await expect(page.getByLabel('Completion evidence')).toHaveValue(/verified/);
  await save(page);
  await guideStep('Resolve incident');
  await expect(page.getByLabel('Resolution summary')).toHaveValue(/verified/);
  await save(page);
  await expect(page.getByRole('heading', { name: 'Guided demo complete' })).toBeVisible();
  await guideStep('Return to Workspace');
  await expect(page.getByRole('heading', { name: 'Workspace', exact: true })).toBeVisible();
  await expect(page.locator('.recap')).toContainText('1 open and 1 resolved');
  await expect(page.locator('.metrics [data-metric="resolved"]')).toHaveText('1');
});

test('keeps a pre-upgrade save and shows investigation revisions after reload', async ({ page }) => {
  await page.evaluate(async () => {
    const { seed, key } = await import('/model.mjs');
    const legacy = seed();
    legacy.incidents[0].title = 'Saved fictional pump incident';
    localStorage.setItem(key, JSON.stringify(legacy));
  });
  await page.reload();
  await button(page, 'Saved fictional pump incident').click();
  await button(page, 'Revise investigation').click();
  await page.getByLabel('Findings').fill('A fictional runtime test showed the issue.');
  await page.getByLabel('Root cause').fill('The simulated checklist lacked verification.');
  await page.getByLabel('Responsible department').selectOption('Quality & Safety');
  await save(page);
  await page.reload();
  await button(page, 'Saved fictional pump incident').click();
  await page.getByText('Investigation history (1)', { exact: true }).click();
  const history = page.locator('details');
  await expect(history.getByText(/Battery check omitted/)).toBeVisible();
  await expect(history.getByText(/fictional runtime test/)).toBeVisible();
  await expect(history.getByText(/Facilities/)).toBeVisible();
  await expect(history.getByText(/Quality & Safety/)).toBeVisible();
  await expect(history.locator('time')).toHaveAttribute('datetime', /T.*Z$/);
});

test('midnight and tab return refresh due work without replacing controls', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 10, 30, 23, 59) });
  await page.evaluate(async () => {
    const { seed, key, date } = await import('/model.mjs');
    const state = seed();
    state.incidents[0].actions[0].due = date();
    localStorage.setItem(key, JSON.stringify(state));
  });
  await page.reload();
  await expect(page.locator('[data-metric="daysSince"]')).toHaveText('5');
  const check = page.getByRole('listitem').filter({ hasText: 'Demo eyewash station B' });
  await expect(check).toContainText('Due today');
  await expect(page.locator('[data-metric="overdue"]')).toHaveText('0');
  const opener = button(page, 'Start walkthrough');
  await opener.focus();
  await page.clock.fastForward(90_000);
  await expect(page.locator('[data-metric="daysSince"]')).toHaveText('6');
  await expect(check).toContainText('Overdue');
  await expect(page.locator('[data-metric="overdue"]')).toHaveText('1');
  await expect(opener).toBeFocused();
  await button(page, 'Open Environment').click();
  const readingStatus = page.locator('[data-due-label]');
  await expect(readingStatus).toHaveText('Due today');
  await button(page, 'Log record').click();
  const location = page.getByLabel('Location');
  await location.fill('Preserve the synthetic draft');
  await page.evaluate(() => Object.defineProperty(document, 'hidden', { value: true, configurable: true }));
  await page.clock.fastForward(86_400_000);
  await expect(readingStatus).toHaveText('Due today');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(location).toBeFocused();
  await expect(location).toHaveValue('Preserve the synthetic draft');
  await expect(readingStatus).toHaveText('Overdue');
  const environment = page.getByRole('navigation').getByRole('button', { name: 'Workspace', exact: true });
  await button(page.getByRole('dialog'), 'Cancel').click();
  await environment.click();
  await expect(page.locator('[data-metric="daysSince"]')).toHaveText('7');
  await button(page, 'Reports').click();
  await expect(page.locator('[data-metric="last30"]')).toHaveText('2');
  await expect(page.getByRole('heading', { name: 'Overdue actions' })).toBeVisible();
  await expect(button(page, 'Open Infusion pump power alarm')).toBeVisible();
});

test('the two themes, large text and keyboard dialogs remain accessible', async ({ page }, info) => {
  const guide = button(page, 'Start walkthrough');
  await expect(guide).toBeInViewport({ ratio: 1 });
  const box = await guide.boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
  expect(box.height).toBeGreaterThanOrEqual(44);
  const scan = async () => {
    if (!process.env.SAFETY_AXE_PATH || info.project.use.browserName !== 'chromium') return;
    await page.addScriptTag({ path: process.env.SAFETY_AXE_PATH });
    const violations = await page.evaluate(async () => (await window.axe.run()).violations.map(issue => [issue.id, issue.nodes.map(node => node.target)]));
    expect(violations).toEqual([]);
  };
  await scan();
  const theme = button(page, 'Dark theme');
  await theme.click();
  await page.reload();
  await expect(theme).toHaveAttribute('aria-pressed', 'true');
  await scan();
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await guide.focus();
  await page.keyboard.press('Enter');
  const start = button(page, 'Record investigation');
  await start.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Record investigation');
  await scan();
  await page.keyboard.press('Escape');
  await expect(start).toBeFocused();
  await page.getByRole('link', { name: 'Read Case Study' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await scan();
});

test('legacy missing evidence blocks closure and fields report validation errors', async ({ page }) => {
  await page.evaluate(async () => {
    const { key, seed } = await import('/model.mjs');
    const state = seed();
    state.incidents[0].actions[0].done = true;
    localStorage.setItem(key, JSON.stringify(state));
  });
  await page.reload();
  await button(page, 'Infusion pump power alarm').click();
  await expect(button(page, 'Resolve incident')).toHaveCount(0);
  await expect(page.getByText('Completion evidence missing', { exact: true })).toBeVisible();
  await button(page, 'Revise investigation').click();
  await page.getByLabel('Findings').fill('   ');
  await save(page);
  await expect(page.getByRole('alert')).toContainText('Investigation findings must contain');
  await button(page, 'Cancel').click();
  await button(page, 'Record missing evidence').click();
  await page.getByLabel('Completion evidence').fill('   ');
  await save(page);
  await expect(page.getByRole('alert')).toContainText('Completion evidence must contain');
  await page.getByLabel('Completion evidence').fill('Fictional runtime test verified.');
  await save(page);
  await button(page, 'Resolve incident').click();
  await page.getByLabel('Resolution summary').fill('   ');
  await save(page);
  await expect(page.getByRole('alert')).toContainText('Resolution summary must contain');
  await page.getByLabel('Resolution summary').fill('Verified in simulation.');
  await save(page);
  await page.reload();
  await button(page, 'Incidents').click();
  await button(page, 'Infusion pump power alarm').click();
  await expect(page.getByText('Verified in simulation.')).toBeVisible();
  await expect(page.getByText('Evidence · Fictional runtime test verified.')).toBeVisible();
});

test('each safety register accepts a completed check and retains it on reload', async ({ page }) => {
  const registers = [
    ['Equipment', 'Asset', 'Maintenance performed'],
    ['Inspections', 'Area', 'Inspection findings'],
    ['Cleaning & eyewash', 'Station', 'Cleaning or flush result'],
    ['Environment', 'Location', 'Reading and units'],
    ['Training', 'Course', 'Learner and outcome']
  ];
  for (const [register, name, detail] of registers) {
    await button(page, 'Safety & Compliance').click();
    await button(page, register).click();
    await button(page, 'Log record').click();
    await page.getByLabel(name, { exact: true }).fill('Synthetic ' + register);
    await page.getByLabel(detail, { exact: true }).fill('Reviewed in simulation.');
    await save(page);
    await expect(page.getByText('Synthetic ' + register, { exact: true })).toBeVisible();
  }
  await page.reload();
  for (const [register] of registers) {
    await button(page, 'Safety & Compliance').click();
    await button(page, register).click();
    await expect(page.getByText('Synthetic ' + register, { exact: true })).toBeVisible();
  }
});
