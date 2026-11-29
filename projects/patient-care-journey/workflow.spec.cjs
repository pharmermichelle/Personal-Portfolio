const { test, expect } = require('@playwright/test');
const path = require('node:path');

const url = 'http://care-journey.test/projects/patient-care-journey/';
const types = {
  'index.html': 'text/html', 'styles.css': 'text/css', 'app.mjs': 'text/javascript', 'model.mjs': 'text/javascript'
};

test.beforeEach(async ({ page }) => {
  // Serve only this app's files in the browser. Fail closed on any external URL.
  await page.route('**/*', route => {
    const requested = route.request().url();
    const file = requested === url ? 'index.html' : requested.replace(url, '');
    return Object.hasOwn(types, file) ? route.fulfill({ path: path.join(__dirname, file), contentType: types[file] }) : route.abort();
  });
  await page.goto(url);
});

async function noHorizontalOverflow(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test('coverage, booking, onboarding, and follow-up update the record and queue', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await noHorizontalOverflow(page);
  await page.getByRole('button', { name: 'Maya Bennett', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Advance to Scheduling' })).toBeDisabled();
  await page.getByRole('button', { name: 'Record coverage' }).click();
  await page.getByLabel('Prior authorization').selectOption('Approved');
  await page.getByLabel('Reference or decision note (optional)').fill('DEMO-42');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Advance to Scheduling' }).click();
  await page.getByRole('button', { name: 'Book visit' }).click();
  const slot = await page.evaluate(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return [tomorrow.getFullYear(), String(tomorrow.getMonth() + 1).padStart(2, '0'), String(tomorrow.getDate()).padStart(2, '0')].join('-') + 'T14:00';
  });
  await page.getByLabel('Visit date and time (local)').fill(slot);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Advance to Onboarding' }).click();
  await page.getByRole('button', { name: 'Review checklist' }).click();
  await noHorizontalOverflow(page);
  for (const box of await page.getByRole('checkbox').all()) await box.check();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Log contact' }).click();
  await page.getByLabel('Contact summary').fill('Confirmed the fictional visit details.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Advance to Follow-up' }).click();
  await expect(page.getByRole('button', { name: 'Advance to Closed' })).toBeDisabled();
  await page.getByRole('navigation').getByRole('button', { name: 'Work queue' }).click();
  await page.getByLabel('Search tasks or patients').fill('Maya Bennett');
  await noHorizontalOverflow(page);
  await page.getByRole('button', { name: 'Resolve' }).click();
  const followup = page.getByRole('row').filter({ hasText: 'Follow up after the initial visit' });
  await followup.getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('dialog').getByRole('combobox', { name: 'Assigned to' }).selectOption('Jordan Ellis');
  await page.getByRole('dialog').getByRole('combobox', { name: 'Priority' }).selectOption('High');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(followup).toContainText('Jordan Ellis');
  await expect(followup).toContainText('High');
  await followup.getByRole('button', { name: 'Complete' }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Patients' }).click();
  await page.getByRole('button', { name: 'Maya Bennett', exact: true }).click();
  await page.getByRole('button', { name: 'Advance to Closed' }).click();
  await expect(page.getByText('Journey complete.')).toBeVisible();
  await expect(page.getByText('Phone · Confirmed the fictional visit details.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('intake persists after reload, supports filters, and reset restores the demo', async ({ page }) => {
  const referral = page.getByRole('button', { name: '+ New referral' });
  await referral.click();
  await page.keyboard.press('Escape');
  await expect(referral).toBeFocused();
  await referral.click();
  await page.getByLabel('Synthetic patient name').fill('Casey Example');
  await page.getByLabel('Referring clinic').fill('Fictional Clinic');
  await page.getByRole('button', { name: 'Create referral' }).click();
  await expect(page.getByRole('heading', { name: 'Casey Example' })).toBeVisible();
  await page.getByRole('button', { name: 'Review referral' }).click();
  await page.getByLabel('Referral status').selectOption('Accepted');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Advance to Coverage' }).click();
  await page.reload();
  await page.getByRole('navigation').getByRole('button', { name: 'Patients' }).click();
  await page.getByLabel('Search patients').fill('Fictional Clinic');
  await page.getByLabel('Journey stage').selectOption('Coverage');
  await expect(page.getByRole('button', { name: 'Casey Example' })).toBeVisible();
  await noHorizontalOverflow(page);
  await page.getByRole('button', { name: 'Reset Demo' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reset Demo' }).click();
  await page.reload();
  await page.getByRole('navigation').getByRole('button', { name: 'Patients' }).click();
  await page.getByLabel('Search patients').fill('Casey Example');
  await expect(page.getByText('No patients match these filters.')).toBeVisible();
});
