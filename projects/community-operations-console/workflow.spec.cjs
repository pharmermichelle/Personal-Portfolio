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
const go = (page, view) => button(page.getByRole('navigation', { name: 'Workspace' }), view).click();

async function noOverflow(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

test('guided launch traces an event report through verified incident resolution', async ({ page }) => {
  await page.goto(url + '?guide=1');
  await expect(page.getByText('Synthetic data only')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Acknowledge the member' })).toBeVisible();
  await button(page, 'Open reply form').click();
  await save(page);
  await button(page, 'Open escalation form').click();
  await expect(page.getByRole('checkbox', { name: 'Workshop registration stuck' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'No check-in receipt after refresh' })).toBeChecked();
  await save(page);
  await expect(button(page, 'Enter monitoring')).toBeDisabled();
  await button(page, 'Open advisory form').click();
  await save(page);
  await button(page, 'Open monitoring form').click();
  await save(page);
  await button(page, 'Open resolution form').click();
  await page.getByLabel('Verification evidence').fill(' ');
  await save(page);
  await expect(page.getByRole('alert')).toHaveText('Enter verification evidence.');
  await page.getByLabel('Verification evidence').fill('Two fictional confirmations were visible.');
  await save(page);
  await expect(page.getByRole('heading', { name: 'Guided demo complete' })).toBeVisible();
  await expect(page.getByText('Final community update', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Guided demo' })).toBeVisible();
  await noOverflow(page);
  await button(page, 'Review dashboard').click();
  await expect(page.getByRole('button', { name: /Active incidents 0/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Overdue first replies 0/ })).toBeVisible();
  await page.reload();
  await go(page, 'Incidents');
  await expect(button(page, 'Workshop check-in failure')).toBeVisible();
});

test('manage ticket, filter inbox, and reset saved changes', async ({ page }) => {
  await page.goto(url);
  await page.getByRole('button', { name: /Overdue first replies 1/ }).click();
  await expect(button(page, 'Check-in confirmation missing')).toBeVisible();
  await expect(button(page, 'Office hours replay access')).toHaveCount(0);
  await button(page, 'New ticket').click();
  await page.getByLabel('Subject').fill('Demo member cannot find schedule');
  await page.getByLabel('Member report').fill('Where can I see upcoming events?');
  await save(page);
  await button(page, 'Manage ticket').click();
  await page.getByRole('combobox', { name: 'Owner', exact: true }).selectOption('Avery Chen');
  await page.getByRole('combobox', { name: 'Priority', exact: true }).selectOption('High');
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Waiting');
  await page.getByLabel('Next action or resolution summary').fill('Confirm the event calendar');
  await save(page);
  await expect(page.getByText('Confirm the event calendar', { exact: true })).toBeVisible();
  await button(page, 'Record communication').click();
  await page.getByLabel('Message').fill('The event calendar is under Community Events.');
  await save(page);
  await button(page, 'Manage ticket').click();
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Resolved');
  await page.getByLabel('Next action or resolution summary').fill('Shared the event calendar location');
  await save(page);
  await go(page, 'Support inbox');
  await page.getByLabel('Search').fill('Demo member');
  await page.getByRole('combobox', { name: 'Status filter' }).selectOption('Resolved');
  await expect(button(page, 'Demo member cannot find schedule')).toBeVisible();
  await noOverflow(page);
  await button(page, 'Reset Demo').click();
  await button(page.getByRole('dialog'), 'Reset Demo').click();
  await page.reload();
  await go(page, 'Support inbox');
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
  await button(page, 'Start guided demo').click();
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  await noOverflow(page);
  const action = button(page, 'Open reply form');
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
  await button(page, 'Open investigation form').click();
  await save(page);
  await button(page, 'Open decision form').click();
  await save(page);
  await expect(page.getByText('Second review', { exact: true })).toBeVisible();
  await button(page, 'Open second-review form').click();
  await expect(page.getByRole('option', { name: 'Avery Chen' })).toHaveCount(0);
  await save(page);
  await button(page, 'Open appeal form').click();
  await save(page);
  await expect(page.getByText('Appeal Open', { exact: true })).toBeVisible();
  await button(page, 'Open appeal resolution form').click();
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
  await button(page, 'Check-in confirmation missing').click();
  await button(page, 'Request handoff').click();
  await page.getByRole('combobox', { name: 'Receiving owner' }).selectOption('Jordan Ellis');
  await page.getByLabel('Reason and next action').fill('Investigate the synthetic check-in failure.');
  await save(page);
  await expect(page.getByText('Current record owner', { exact: true })).toBeVisible();
  await expect(page.locator('dl > div').filter({ hasText: 'Current record owner' })).toContainText('Unassigned');
  await go(page, 'Overview');
  await expect(page.getByRole('button', { name: 'Pending handoffs 1' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Overdue handoffs 0' })).toBeVisible();
  await page.clock.fastForward('01:01:00');
  await expect(page.getByRole('button', { name: 'Overdue handoffs 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Overdue handoffs 1' }).click();
  await button(page, 'Check-in confirmation missing').click();
  await button(page, 'Accept handoff').click();
  await page.getByRole('combobox', { name: 'Acting operator' }).selectOption('Avery Chen');
  await save(page);
  await expect(page.getByRole('alert')).toContainText('Only the receiving operator');
  await page.getByRole('combobox', { name: 'Acting operator' }).selectOption('Jordan Ellis');
  await save(page);
  await button(page, 'Open source record').click();
  await expect(page.getByText('Handoff accepted', { exact: true })).toBeVisible();
  await expect(page.locator('#content').getByText('Jordan Ellis', { exact: true })).toBeVisible();
  await go(page, 'Overview');
  await expect(page.getByRole('button', { name: 'Pending handoffs 0' })).toBeVisible();
});

test('service quality guide references a published article and improves its next version', async ({ page }) => {
  await page.goto(url + '?guide=quality');
  await button(page, 'Open guidance reply form').click();
  await expect(page.getByRole('combobox', { name: 'Knowledge reference' })).toHaveValue('K-401');
  await save(page);
  await button(page, 'Open resolve ticket form').click();
  await save(page);
  await button(page, 'Open quality review form').click();
  await save(page);
  await expect(page.locator('#content').getByText('Needs improvement', { exact: true })).toBeVisible();
  await button(page, 'Open follow-up form').click();
  await save(page);
  await button(page, 'Open replay article').click();
  await button(page, 'Open article editor').click();
  await save(page);
  await button(page, 'Open publish confirmation').click();
  await save(page);
  await expect(page.getByRole('heading', { name: 'Quality walkthrough complete' })).toBeVisible();
  await expect(page.getByText('Version 1 · Find the event replay', { exact: true })).toBeVisible();
  await expect(page.getByText('Version 2 · Find the event replay', { exact: true })).toBeVisible();
  await noOverflow(page);
  await button(page, 'Review dashboard').click();
  await expect(page.getByRole('button', { name: 'Resolved tickets using knowledge 1' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Quality reviews passed 0 of 1' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open quality follow-ups 0' })).toBeVisible();
  await page.getByRole('button', { name: 'Resolved tickets using knowledge 1' }).click();
  await button(page, 'Office hours replay access').click();
  await expect(page.getByText('Knowledge reference · Find the event replay · Version 1', { exact: true })).toBeVisible();
  await go(page, 'Knowledge base');
  await page.getByRole('searchbox', { name: 'Search articles' }).fill('replay');
  await expect(button(page, 'Find the event replay')).toBeVisible();
});

test('fresh demo timestamps and overdue indicators survive reload and reset cleanly', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-30T15:00:00Z') });
  await page.goto(url);
  await expect(page.getByRole('button', { name: /Overdue first replies 1/ })).toBeVisible();
  await page.clock.fastForward('00:31:00');
  await expect(page.getByRole('button', { name: /Overdue first replies 2/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: /Overdue first replies 2/ })).toBeVisible();
  await button(page, 'Reset Demo').click();
  await button(page.getByRole('dialog'), 'Reset Demo').click();
  await expect(page.getByRole('button', { name: /Overdue first replies 1/ })).toBeVisible();
});

test('a pending transfer must be addressed before ticket closure', async ({ page }) => {
  await page.goto(url);
  await button(page, 'Office hours replay access').click();
  await button(page, 'Request handoff').click();
  await page.getByLabel('Reason and next action').fill('Confirm the replay location.');
  await save(page);
  await button(page, 'Open source record').click();
  await button(page, 'Manage ticket').click();
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Resolved');
  await page.getByLabel('Next action or resolution summary').fill('Shared replay guidance.');
  await save(page);
  await expect(page.getByRole('alert')).toContainText('Accept or cancel the pending handoff');
  await page.keyboard.press('Escape');
  await expect(button(page, 'Manage ticket')).toBeFocused();
  await button(page, 'View pending handoff').click();
  await button(page, 'Cancel handoff').click();
  await save(page);
  await button(page, 'Open source record').click();
  await button(page, 'Manage ticket').click();
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Resolved');
  await page.getByLabel('Next action or resolution summary').fill('Shared replay guidance.');
  await save(page);
  await go(page, 'Overview');
  await expect(page.getByRole('button', { name: 'Pending handoffs 0' })).toBeVisible();
  await page.getByRole('button', { name: 'Pending handoffs 0' }).click();
  await expect(page.getByText(/No matching handoffs/)).toBeVisible();
});
