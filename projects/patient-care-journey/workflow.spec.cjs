const { test, expect } = require('@playwright/test');
const path = require('node:path');

const url = 'http://care-journey.test/projects/patient-care-journey/';
const types = {
  'index.html': 'text/html', 'styles.css': 'text/css', 'case-study.css': 'text/css', 'case-study.html': 'text/html', 'app.mjs': 'text/javascript', 'model.mjs': 'text/javascript', 'operations.mjs': 'text/javascript'
};

test.beforeEach(async ({ page }) => {
  // Serve only this app's files in the browser. Fail closed on any external URL.
  await page.route('**/*', route => {
    const requested = route.request().url().split('?')[0];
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
  await expect(page.getByText('No patients match these filters.', { exact: false })).toBeVisible();
});

test('recruiter guide, disclaimer, dark mode, and large text are usable', async ({ page }, info) => {
  await expect(page.getByText('Do not enter real patient information.', { exact: false })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  const theme = page.getByRole('button', { name: /Theme/ });
  await theme.click();
  await expect(theme).toHaveText('Theme · Light');
  if (process.env.CARE_SCREENSHOTS && info.project.name === 'desktop') {
    await page.screenshot({ path: path.join(process.env.CARE_SCREENSHOTS, 'care-desktop.png'), fullPage: true });
  }
  await theme.click();
  await expect(theme).toHaveText('Theme · Dark');
  await page.reload();
  await expect(theme).toHaveText('Theme · Dark');
  await page.getByRole('button', { name: 'Start guided demo' }).click();
  await expect(page.getByRole('heading', { name: 'Clear the authorization denial' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Maya Bennett' })).toBeFocused();
  if (process.env.CARE_SCREENSHOTS && info.project.name === 'mobile') {
    await page.screenshot({ path: path.join(process.env.CARE_SCREENSHOTS, 'care-mobile.png'), fullPage: true });
  }
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  await noHorizontalOverflow(page);
  await page.getByRole('button', { name: 'Open coverage form' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await noHorizontalOverflow(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open coverage form' })).toBeFocused();
  const size = await page.getByRole('button', { name: 'Open coverage form' }).boundingBox();
  expect(size.height).toBeGreaterThanOrEqual(44);
});

test('case study links into the guided referral on desktop and mobile', async ({ page }) => {
  await page.getByRole('link', { name: 'Read Case Study' }).click();
  await expect(page.getByRole('heading', { name: 'Patient Care Journey Sandbox', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Portfolio Projects' })).toHaveAttribute('href', '../../projects.html');
  await noHorizontalOverflow(page);
  await page.getByRole('link', { name: 'Launch Demo' }).click();
  await expect(page.getByRole('heading', { name: 'Clear the authorization denial' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open coverage form' })).toBeVisible();
});

test('exceptions update the journey and performance drill-downs', async ({ page }) => {
  await page.getByRole('button', { name: 'Maya Bennett', exact: true }).click();
  await page.getByRole('button', { name: 'Submit appeal' }).click();
  await page.getByLabel('Appeal rationale or decision').fill('Fictional payer review requested.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Record appeal decision' }).click();
  await page.getByLabel('Appeal rationale or decision').fill('Simulated denial overturned.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('button', { name: 'Advance to Scheduling' })).toBeEnabled();
  await page.getByRole('button', { name: 'Transfer ownership' }).click();
  await page.getByRole('combobox', { name: 'Receiving department' }).selectOption('Scheduling');
  await page.getByRole('combobox', { name: 'Receiving staff member' }).selectOption('Jordan Ellis');
  await page.getByLabel('Handoff summary').fill('Coordinate appointment time.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText(/Scheduling · Jordan Ellis/).first()).toBeVisible();
  await page.getByRole('navigation').getByRole('button', { name: 'Performance' }).click();
  await expect(page.getByRole('heading', { name: 'Service-level targets' })).toBeVisible();
  await noHorizontalOverflow(page);
  await page.getByRole('button', { name: 'Jordan Ellis', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Assigned to' })).toHaveValue('Jordan Ellis');
});
