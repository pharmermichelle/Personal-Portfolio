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
