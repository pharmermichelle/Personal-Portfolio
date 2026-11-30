const { test, expect } = require('@playwright/test');
const path = require('node:path');

const url = 'http://community-ops.test/projects/community-operations-console/';
const types = { 'index.html': 'text/html', 'app.mjs': 'text/javascript', 'model.mjs': 'text/javascript', 'styles.css': 'text/css' };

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
});
