const { test, expect } = require('@playwright/test');
const path = require('node:path');

const url = 'http://community-ops.test/projects/community-operations-console/';
const types = { 'index.html': 'text/html', 'app.mjs': 'text/javascript', 'model.mjs': 'text/javascript', 'operations.mjs': 'text/javascript', 'operations-view.mjs': 'text/javascript', 'case-study.html': 'text/html', 'case-study.css': 'text/css', 'styles.css': 'text/css' };

test.beforeEach(async ({ page }) => {
  await page.route('**/*', route => {
    const requested = route.request().url().split('?')[0];
    const file = requested === url ? 'index.html' : requested.replace(url, '');
    return Object.hasOwn(types, file) ? route.fulfill({ path: path.join(__dirname, file), contentType: types[file] }) : route.abort();
  });
});

const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const save = page => button(page.getByRole('dialog'), 'Save').click();
const revealActions = async page => {
  const disclosure = page.locator('details').filter({ has: page.getByText('More actions and history', { exact: true }) });
  if ((await disclosure.getAttribute('open')) === null) await disclosure.locator('summary').click();
};
const openAttention = (page, name) => page.locator('.attention-row').filter({ hasText: name }).click();
const step = async (page, name) => {
  const content = page.locator('#content');
  const guide = page.getByRole('region', { name: 'Guided demo' });
  const next = button(guide, name);
  await expect(content.locator('button.primary')).toHaveCount(1);
  const action = await next.getAttribute('data-action');
  const id = await next.getAttribute('data-id');
  if (action !== 'ticket') await expect(content.locator(`button[data-action="${action}"][data-id="${id}"]`)).toHaveCount(1);
  await next.click();
};
const go = (page, view) => button(page.getByRole('navigation', { name: 'Console sections' }), view).click();

async function noOverflow(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

test('guided launch traces an event report through verified incident resolution', async ({ page }) => {
  await page.goto(url);
  const start = button(page, 'Start walkthrough');
  await expect(start).toBeInViewport({ ratio: 1 });
  await start.click();
  await expect(page.getByText('Synthetic data only.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Reply to the member' })).toBeVisible();
  await step(page, 'Write a reply');
  await save(page);
  await step(page, 'Escalate to an incident');
  await expect(page.getByRole('checkbox', { name: 'Workshop registration stuck' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'No check-in receipt after refresh' })).toBeChecked();
  await save(page);
  await expect(button(page, 'Record recovery progress')).toHaveCount(0);
  await step(page, 'Share a community update');
  await save(page);
  await step(page, 'Record recovery progress');
  await save(page);
  await step(page, 'Close incident');
  await page.getByLabel('How did you verify the fix?').fill(' ');
  await save(page);
  await expect(page.getByRole('alert')).toHaveText('Enter verification evidence.');
  await page.getByLabel('How did you verify the fix?').fill('Two fictional confirmations were visible.');
  await save(page);
  await expect(page.getByRole('heading', { name: 'Return to the member' })).toBeVisible();
  await expect(page.getByText('Final community update', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Guided demo' })).toBeVisible();
  await noOverflow(page);
  await step(page, 'Open original ticket');
  await step(page, 'Resolve ticket');
  await save(page);
  await expect(page.getByRole('heading', { name: 'Walkthrough complete' })).toBeVisible();
  await step(page, 'Return to Workspace');
  await expect(page.getByRole('button', { name: /Resolved today 2/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Active incidents 0/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Need a response 2/ })).toBeVisible();
  await page.reload();
  await go(page, 'Community');
  await button(page.getByRole('navigation', { name: 'Community sections' }), 'Incidents').click();
  await expect(button(page, 'Workshop check-in failure')).toBeVisible();
});

test('manage ticket, filter inbox, and reset saved changes', async ({ page }) => {
  await page.goto(url);
  await page.getByRole('button', { name: /Need a response 3/ }).click();
  await expect(button(page, 'Check-in confirmation missing')).toBeVisible();
  await expect(button(page, 'Office hours replay access')).toHaveCount(0);
  await button(page, 'New ticket').click();
  await page.getByLabel('Subject').fill('Demo member cannot find schedule');
  await page.getByLabel('Member report').fill('Where can I see upcoming events?');
  await save(page);
  await revealActions(page);
  await button(page, 'Manage ticket').click();
  await page.getByRole('combobox', { name: 'Owner', exact: true }).selectOption('Avery Chen');
  await page.getByRole('combobox', { name: 'Priority', exact: true }).selectOption('High');
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Waiting');
  await page.getByLabel('Next action or resolution summary').fill('Confirm the event calendar');
  await save(page);
  await expect(page.getByText('Confirm the event calendar', { exact: true })).toBeVisible();
  await button(page, 'Reply').click();
  await page.getByLabel('Message').fill('The event calendar is under Community Events.');
  await save(page);
  await revealActions(page);
  await button(page, 'Manage ticket').click();
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Resolved');
  await page.getByLabel('Next action or resolution summary').fill('Shared the event calendar location');
  await save(page);
  await go(page, 'Inbox');
  await page.getByLabel('Search').fill('Demo member');
  await page.getByRole('combobox', { name: 'Status filter' }).selectOption('Resolved');
  await expect(button(page, 'Demo member cannot find schedule')).toBeVisible();
  await noOverflow(page);
  await button(page, 'Reset Demo').click();
  await button(page.getByRole('dialog'), 'Reset Demo').click();
  await page.reload();
  await go(page, 'Inbox');
  await page.getByLabel('Search').fill('Demo member');
  await expect(page.getByText(/No tickets match/)).toBeVisible();
});

test('theme persists and guided forms support keyboard and large text', async ({ page }) => {
  await page.goto(url);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to workspace' })).toBeFocused();
  const theme = page.getByRole('button', { name: /Theme/ });
  await theme.click();
  await expect(theme).toHaveText('Theme · Light');
  await theme.click();
  await page.reload();
  await expect(theme).toHaveText('Theme · Dark');
  await button(page, 'Start walkthrough').click();
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  await noOverflow(page);
  const action = button(page, 'Write a reply');
  await action.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await noOverflow(page);
  await page.keyboard.press('Escape');
  await expect(action).toBeFocused();
  expect((await action.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await page.getByRole('link', { name: 'Case Study', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('link', { name: 'Try incident response' })).toBeVisible();
});

test('moderation guide records independent review and an appeal', async ({ page }) => {
  await page.goto(url + 'case-study.html');
  await page.getByRole('link', { name: 'Try moderation' }).click();
  await expect(page.getByRole('heading', { name: 'Review the report', exact: true })).toBeVisible();
  await step(page, 'Investigate report');
  await save(page);
  await step(page, 'Propose a decision');
  await save(page);
  await expect(page.locator('.details')).toContainText('Second review');
  await step(page, 'Review the decision');
  await expect(page.getByRole('option', { name: 'Avery Chen' })).toHaveCount(0);
  await save(page);
  await step(page, 'Record an appeal');
  await save(page);
  await expect(page.locator('.details')).toContainText('Appeal Open');
  await step(page, 'Resolve appeal');
  await page.getByRole('combobox', { name: 'Outcome' }).selectOption('Overturned');
  await save(page);
  await expect(page.getByRole('heading', { name: 'Moderation walkthrough complete' })).toBeVisible();
  await expect(page.getByText('No action after appeal', { exact: true })).toBeVisible();
  await expect(page.getByText('Hide · Avery Chen', { exact: true })).toBeVisible();
  await noOverflow(page);
});

test('handoff preserves ownership until acceptance and overdue counts refresh', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-30T15:00:00Z') });
  await page.goto(url);
  await openAttention(page, 'Check-in confirmation missing');
  await revealActions(page);
  await button(page, 'Transfer ownership').click();
  await page.getByRole('combobox', { name: 'Receiving owner' }).selectOption('Jordan Ellis');
  await page.getByLabel('Reason and next action').fill('Investigate the synthetic check-in failure.');
  await save(page);
  await expect(page.getByText('Current record owner', { exact: true })).toBeVisible();
  await expect(page.locator('dl > div').filter({ hasText: 'Current record owner' })).toContainText('Unassigned');
  await go(page, 'Reports');
  await button(page.getByRole('navigation', { name: 'Reports sections' }), 'Team workload').click();
  await expect(page.getByRole('button', { name: 'Pending transfers 1' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Overdue transfers 0' })).toBeVisible();
  await page.clock.fastForward('01:01:00');
  await expect(page.getByRole('button', { name: 'Overdue transfers 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Overdue transfers 1' }).click();
  await button(page, 'Check-in confirmation missing').click();
  await button(page, 'Accept transfer').click();
  await page.getByRole('combobox', { name: 'Acting operator' }).selectOption('Avery Chen');
  await save(page);
  await expect(page.getByRole('alert')).toContainText('Only the receiving operator');
  await page.getByRole('combobox', { name: 'Acting operator' }).selectOption('Jordan Ellis');
  await save(page);
  await button(page, 'Open original record').click();
  await revealActions(page);
  await expect(page.getByText('Handoff accepted', { exact: true })).toBeVisible();
  await expect(page.locator('.ticket-context .details').getByText('Jordan Ellis', { exact: true })).toBeVisible();
  await go(page, 'Reports');
  await button(page.getByRole('navigation', { name: 'Reports sections' }), 'Team workload').click();
  await expect(page.getByRole('button', { name: 'Pending transfers 0' })).toBeVisible();
});

test('service quality guide references a published article and improves its next version', async ({ page }) => {
  await page.goto(url + '?guide=quality');
  await step(page, 'Write a reply');
  await expect(page.getByRole('combobox', { name: 'Help article reference' })).toHaveValue('K-401');
  await save(page);
  await step(page, 'Resolve ticket');
  await save(page);
  await step(page, 'Record quality review');
  await save(page);
  await expect(page.locator('#content').getByText('Needs improvement', { exact: true })).toBeVisible();
  await step(page, 'Record follow-up');
  await save(page);
  await step(page, 'Open replay article');
  await step(page, 'Draft revision');
  await save(page);
  await step(page, 'Publish revision');
  await save(page);
  await expect(page.getByRole('heading', { name: 'Quality walkthrough complete' })).toBeVisible();
  await expect(page.getByText('Version 1 · Find the event replay', { exact: true })).toBeVisible();
  await expect(page.getByText('Version 2 · Find the event replay', { exact: true })).toBeVisible();
  await noOverflow(page);
  await step(page, 'Return to Workspace');
  await go(page, 'Reports');
  await expect(page.getByText('Resolved tickets using knowledge', { exact: true })).toBeVisible();
  await button(page.getByRole('navigation', { name: 'Reports sections' }), 'Quality and coaching').click();
  await expect(page.getByRole('button', { name: 'Quality reviews passed 0 of 1' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open quality follow-ups 0' })).toBeVisible();
  await button(page.getByRole('navigation', { name: 'Reports sections' }), 'Support performance').click();
  await button(page, 'View tickets with references').click();
  await button(page, 'Office hours replay access').click();
  await expect(page.getByText('Knowledge reference · Find the event replay · Version 1', { exact: true })).toBeVisible();
  await go(page, 'Inbox');
  await button(page.getByRole('navigation', { name: 'Inbox sections' }), 'Help articles').click();
  await page.getByRole('searchbox', { name: 'Search articles' }).fill('replay');
  await expect(button(page, 'Find the event replay')).toBeVisible();
});

test('fresh demo timestamps and overdue indicators survive reload and reset cleanly', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-30T15:00:00Z') });
  await page.goto(url);
  const overdueRows = page.locator('.attention-row').filter({ hasText: 'Overdue first response' });
  await expect(overdueRows).toHaveCount(1);
  await page.clock.fastForward('00:31:00');
  await expect(overdueRows).toHaveCount(2);
  await page.reload();
  await expect(overdueRows).toHaveCount(2);
  await button(page, 'Reset Demo').click();
  await button(page.getByRole('dialog'), 'Reset Demo').click();
  await expect(overdueRows).toHaveCount(1);
});

test('a pending transfer must be addressed before ticket closure', async ({ page }) => {
  await page.goto(url);
  await openAttention(page, 'Office hours replay access');
  await revealActions(page);
  await button(page, 'Transfer ownership').click();
  await page.getByLabel('Reason and next action').fill('Confirm the replay location.');
  await save(page);
  await button(page, 'Open original record').click();
  await revealActions(page);
  await button(page, 'Manage ticket').click();
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Resolved');
  await page.getByLabel('Next action or resolution summary').fill('Shared replay guidance.');
  await save(page);
  await expect(page.getByRole('alert')).toContainText('Accept or cancel the pending handoff');
  await page.keyboard.press('Escape');
  await expect(button(page, 'Manage ticket')).toBeFocused();
  await button(page, 'View pending transfer').click();
  await button(page, 'Cancel transfer').click();
  await save(page);
  await button(page, 'Open original record').click();
  await revealActions(page);
  await button(page, 'Manage ticket').click();
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Resolved');
  await page.getByLabel('Next action or resolution summary').fill('Shared replay guidance.');
  await save(page);
  await go(page, 'Reports');
  await button(page.getByRole('navigation', { name: 'Reports sections' }), 'Team workload').click();
  await expect(page.getByRole('button', { name: 'Pending transfers 0' })).toBeVisible();
  await page.getByRole('button', { name: 'Pending transfers 0' }).click();
  await expect(page.getByText(/No matching transfers/)).toBeVisible();
});

test('four sections, daily queues, direct attention links and report categories', async ({ page }) => {
  await page.goto(url);
  const nav = page.getByRole('navigation', { name: 'Console sections' });
  await expect(nav.getByRole('button')).toHaveCount(4);
  for (const name of ['Workspace', 'Inbox', 'Community', 'Reports']) await expect(button(nav, name)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your daily overview' })).toBeVisible();
  await page.getByRole('button', { name: /Open tickets 4/ }).click();
  await expect(page.getByLabel('Status filter')).toHaveValue('open');
  await page.getByLabel('Status filter').selectOption('mine');
  await expect(page.locator('#results li')).toHaveCount(1);
  await expect(button(page, 'Workshop registration stuck')).toBeVisible();
  await page.getByLabel('Status filter').selectOption('unassigned');
  await expect(button(page, 'Check-in confirmation missing')).toBeVisible();
  await go(page, 'Workspace');
  await page.getByRole('button', { name: /Active incidents 0/ }).click();
  await expect(page.getByLabel('Status filter')).toHaveValue('active');
  await go(page, 'Workspace');
  await page.getByRole('button', { name: /Resolved today 0/ }).click();
  await expect(page.getByText('No tickets or incidents resolved today.')).toBeVisible();
  await go(page, 'Workspace');
  await openAttention(page, 'Workshop thread report');
  await expect(page.getByRole('heading', { name: 'Workshop thread report' })).toBeFocused();
  const community = page.getByRole('navigation', { name: 'Community sections' });
  await button(community, 'Events').click();
  await expect(page.getByText('Community Workshop', { exact: true })).toBeVisible();
  await button(community, 'Announcements').click();
  await expect(page.getByText('The replay is available in the event library.')).toBeVisible();
  await go(page, 'Reports');
  const reports = page.getByRole('navigation', { name: 'Reports sections' });
  for (const name of ['Support performance', 'Community health', 'Team workload', 'Quality and coaching', 'Operational trends']) {
    await button(reports, name).click();
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await noOverflow(page);
  }
});

test('focused ticket actions, response template and saved conversation', async ({ page }) => {
  await page.goto(url);
  await openAttention(page, 'Check-in confirmation missing');
  await button(page, 'Assign').click();
  await save(page);
  await button(page, 'Change priority').click();
  await page.getByRole('dialog').getByRole('combobox', { name: 'Priority', exact: true }).selectOption('Routine');
  await save(page);
  await button(page, 'Reply').click();
  await page.getByRole('dialog').getByRole('combobox', { name: 'Response template' }).selectOption('acknowledge');
  await expect(page.getByLabel('Message')).toHaveValue(/Thanks for letting us know/);
  await save(page);
  await button(page, 'Resolve').click();
  await page.getByLabel('Resolution summary').fill('Confirmed that the member can check in.');
  await save(page);
  await page.reload();
  await page.getByRole('button', { name: /Resolved today 1/ }).click();
  await button(page, 'Check-in confirmation missing').click();
  await expect(page.getByText(/Thanks for letting us know/)).toBeVisible();
  await noOverflow(page);
});

test('a phase-one browser save upgrades without losing its conversation', async ({ page }) => {
  await page.goto(url);
  await page.evaluate(async () => {
    const { storageKey } = await import('./model.mjs');
    const saved = JSON.parse(localStorage.getItem(storageKey));
    saved.version = 1;
    for (const key of ['reports', 'handoffs', 'articles', 'reviews']) delete saved[key];
    saved.tickets[0].subject = 'Previously saved member request';
    saved.tickets[0].activity.unshift({ kind: 'Member reply', text: 'Reply from the previous console.', at: Date.now() });
    localStorage.setItem(storageKey, JSON.stringify(saved));
  });
  await page.reload();
  await go(page, 'Inbox');
  await button(page, 'Previously saved member request').click();
  await expect(page.getByText('Reply from the previous console.')).toBeVisible();
  await go(page, 'Community');
  await expect(button(page, 'Workshop thread report')).toBeVisible();
});


test('automated accessibility scan covers the console and recruiter case study', async ({ page }, info) => {
  const axePath = process.env.COMMUNITY_AXE_PATH;
  test.skip(!axePath || info.project.use.browserName !== 'chromium', 'axe runs in Chromium CI');
  for (const target of [url, url + 'case-study.html']) {
    await page.goto(target);
    await page.addScriptTag({ path: axePath });
    const violations = await page.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }
    })).violations.map(issue => ({ id: issue.id, nodes: issue.nodes.map(node => node.target) })));
    expect(violations, target).toEqual([]);
  }
});
