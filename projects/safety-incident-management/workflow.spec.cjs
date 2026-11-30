const { test, expect } = require('@playwright/test');
const path = require('node:path');

const url = 'http://safety-demo.test/';
const types = { 'index.html': 'text/html', 'app.mjs': 'text/javascript', 'model.mjs': 'text/javascript', 'styles.css': 'text/css', 'case-study.css': 'text/css', 'case-study.html': 'text/html' };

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
  await button(page, 'Report incident').click();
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
  await button(page, 'Resolve incident').click();
  await page.getByLabel('Resolution summary').fill('Verified corrected labels in simulation.');
  await save(page);
  await expect(page.getByRole('alert')).toContainText('complete at least one action');
  await button(page, 'Cancel').click();
  await button(page, 'Complete action').click();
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
  await button(page, 'Cleaning & eyewash').click();
  await button(page, 'Log record').click();
  await page.getByLabel('Station').fill('Demo eyewash station B');
  await page.getByLabel('Cleaning or flush result').fill('Flow and caps rechecked.');
  await save(page);
  await expect(page.getByText('Flow and caps rechecked.')).toBeVisible();
  await expect(page.getByText('Historical', { exact: true })).toBeVisible();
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
  await button(page, 'Open investigation form').click();
  await page.getByLabel('Findings').fill('Similar labels were staged together.');
  await page.getByLabel('Root cause').fill('Shared staging bins.');
  await save(page);
  await button(page, 'Open action form').click();
  await page.getByRole('combobox', { name: 'Action type' }).selectOption('Preventive');
  await page.getByLabel('Action title').fill('Separate similar label stock');
  await save(page);
  await button(page, 'Open completion form').click();
  await page.getByLabel('Completion evidence').fill('Separate stock verified in simulation.');
  await save(page);
  await button(page, 'Open resolution form').click();
  await page.getByLabel('Resolution summary').fill('The fictional staging layout was reviewed.');
  await save(page);
  await expect(page.getByRole('heading', { name: 'Guided demo complete' })).toBeVisible();
  await button(page, 'Exit guide').click();
  await expect(page.getByRole('heading', { name: 'Safety performance' })).toBeVisible();
});

test('investigation changes show dated previous and updated values after reload', async ({ page }) => {
  const openReport = async () => {
    await button(page, 'Incidents').click();
    await button(page, 'Infusion pump power alarm').click();
  };
  await openReport();
  await expect(page.getByText('No investigation revisions recorded.')).toBeVisible();
  await button(page, 'Record investigation').click();
  await page.getByLabel('Findings').fill('   ');
  await save(page);
  await expect(page.getByRole('alert')).toHaveText('Investigation findings cannot be blank.');
  await page.getByLabel('Findings').fill('Turnover log reviewed.');
  await page.getByLabel('Root cause').fill('  ');
  await save(page);
  await expect(page.getByRole('alert')).toHaveText('Root cause cannot be blank.');
  await page.getByLabel('Root cause').fill('Checklist example unclear.');
  await page.getByLabel('Responsible department').selectOption('Quality & Safety');
  await save(page);
  const revision = page.getByRole('listitem').filter({ has: page.locator('time') });
  const timestamp = await revision.locator('time').getAttribute('datetime');
  await expect(revision.locator('time')).toContainText('UTC');
  await page.reload();
  await openReport();
  await expect(revision.locator('time')).toHaveAttribute('datetime', timestamp);
  await expect(revision).toContainText('Previous: Battery check omitted during equipment turnover.');
  await expect(revision).toContainText('Previous: Turnover checklist had no battery verification step.');
  await expect(revision).toContainText('Previous: Facilities');
  for (const value of ['Turnover log reviewed.', 'Checklist example unclear.', 'Quality & Safety']) {
    await expect(revision).toContainText('Updated: ' + value);
  }
});

test('legacy missing evidence remains missing across reload and blocks resolution', async ({ page }) => {
  await page.evaluate(async () => {
    const { key, seed } = await import('/model.mjs');
    const state = seed();
    state.incidents[0].actions[0].done = true;
    localStorage.setItem(key, JSON.stringify(state));
  });
  await page.reload();
  await button(page, 'Incidents').click();
  await button(page, 'Infusion pump power alarm').click();
  await expect(page.getByText('Completion evidence missing')).toBeVisible();
  await button(page, 'Resolve incident').click();
  await page.getByLabel('Resolution summary').fill('Verified in simulation.');
  await save(page);
  await expect(page.getByRole('alert')).toContainText('completion evidence for every completed action');
  await button(page, 'Cancel').click();
  await button(page, 'Record missing evidence').click();
  await page.getByLabel('Completion evidence').fill('   ');
  await save(page);
  await expect(page.getByRole('alert')).toHaveText('Completion evidence cannot be blank.');
  await page.getByLabel('Completion evidence').fill('Fictional runtime test verified.');
  await save(page);
  await button(page, 'Resolve incident').click();
  await page.getByLabel('Resolution summary').fill('   ');
  await save(page);
  await expect(page.getByRole('alert')).toHaveText('Resolution summary cannot be blank.');
  await page.getByLabel('Resolution summary').fill('Verified in simulation.');
  await save(page);
  await page.reload();
  await button(page, 'Incidents').click();
  await button(page, 'Infusion pump power alarm').click();
  await expect(page.getByText('Verified in simulation.')).toBeVisible();
  await expect(page.getByText('Evidence · Fictional runtime test verified.')).toBeVisible();
  await expect(button(page, 'Resolve incident')).toHaveCount(0);
});
