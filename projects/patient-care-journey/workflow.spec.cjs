const { test, expect } = require('@playwright/test');
const path = require('node:path');

const url = 'http://care-journey.test/projects/patient-care-journey/';
const types = {
  'index.html': 'text/html', 'styles.css': 'text/css', 'case-study.css': 'text/css', 'case-study.html': 'text/html', 'app.mjs': 'text/javascript', 'model.mjs': 'text/javascript', 'visit.mjs': 'text/javascript', 'operations.mjs': 'text/javascript'
};

test.beforeEach(async ({ page }) => {
  // Serve only this app's files in the browser. Fail closed on any external URL.
  await page.route('**/*', route => {
    const requested = route.request().url().split('?')[0];
    const portfolioFiles = { '/projects.html': 'text/html', '/portfolio.css': 'text/css', '/portfolio-projects.css': 'text/css', '/portfolio.js': 'text/javascript' };
    const target = new URL(requested);
    if (target.origin === new URL(url).origin && Object.hasOwn(portfolioFiles, target.pathname)) {
      return route.fulfill({ path: path.resolve(__dirname, '../..' + target.pathname), contentType: portfolioFiles[target.pathname] });
    }
    const file = requested === url ? 'index.html' : requested.replace(url, '');
    return Object.hasOwn(types, file) ? route.fulfill({ path: path.join(__dirname, file), contentType: types[file] }) : route.abort();
  });
  await page.clock.install({ time: new Date(2026, 10, 30, 12) });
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
  await expect(page.getByRole('button', { name: 'Advance to Follow-up' })).toBeDisabled();
  await page.clock.fastForward(2 * 86_400_000);
  await page.getByRole('button', { name: 'Record visit outcome' }).click();
  await page.getByRole('combobox', { name: 'Outcome' }).selectOption('Attended');
  await page.getByLabel('Outcome note').fill('Fictional visit attended.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Advance to Follow-up' }).click();
  await page.getByRole('button', { name: 'Document follow-up' }).click();
  await page.getByLabel('Follow-up note').fill('Simulated post-visit contact completed.');
  await page.getByRole('button', { name: 'Save changes' }).click();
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
  await expect(page.getByText(/Successful closure ·/)).toBeVisible();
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
  await page.getByRole('button', { name: 'Casey Example' }).click();
  await page.getByRole('button', { name: '+ Add work' }).click();
  await page.getByLabel('Work item title').fill('Escalate fictional document request');
  await page.getByRole('dialog').getByRole('combobox', { name: 'Work type' }).selectOption('Escalation');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Resolve', exact: true }).click();
  await expect(page.getByText('Resolved · Escalate fictional document request')).toBeVisible();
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

test('successful visit guide records attendance, follow-up and closure', async ({ page }) => {
  await page.getByRole('button', { name: 'Guide · Successful visit' }).click();
  await expect(page.getByRole('heading', { name: 'Theo Park' })).toBeVisible();
  await page.getByRole('button', { name: 'Open onboarding checklist' }).click();
  for (const checkbox of await page.getByRole('checkbox').all()) await checkbox.check();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Open visit outcome form' }).click();
  await page.getByLabel('Outcome note').fill('Fictional visit attended.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Advance to Follow-up' }).click();
  await page.getByRole('button', { name: 'Open follow-up form' }).click();
  await page.getByLabel('Follow-up note').fill('Fictional instructions confirmed after the visit.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  const work = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Complete', exact: true }) });
  while (await work.count()) await work.first().getByRole('button', { name: 'Complete', exact: true }).click();
  await page.getByRole('button', { name: 'Advance to Closed' }).click();
  await expect(page.getByRole('heading', { name: 'Guided demo complete' })).toBeVisible();
  await expect(page.getByText(/Successful closure ·/)).toBeVisible();
  await noHorizontalOverflow(page);
});

test('live filters track an elapsed visit without interrupting form entry', async ({ page }) => {
  await page.clock.setSystemTime(new Date(2026, 10, 30, 10, 29));
  await page.getByRole('button', { name: 'Reset Demo', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reset Demo' }).click();
  await page.getByRole('button', { name: /Upcoming visits 1/ }).click();
  await expect(page.getByRole('button', { name: 'Rosa Alvarez' })).toBeVisible();
  const search = page.getByRole('searchbox', { name: 'Search patients' });
  await search.fill('Rosa');
  await page.clock.fastForward(2 * 86_400_000 + 120_000);
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('Rosa');
  await expect(page.getByText(/No booked visits match/)).toBeVisible();
  await page.getByLabel('Visit window').selectOption('Awaiting outcome');
  await expect(page.getByRole('button', { name: 'Rosa Alvarez' })).toBeVisible();
  await page.getByRole('navigation').getByRole('button', { name: 'Overview' }).click();
  await expect(page.getByRole('button', { name: /Upcoming visits 0/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Awaiting visit outcome 2/ })).toBeVisible();
});

test('professional Projects card launches the fictional guide', async ({ page }) => {
  const portfolio = new URL('../../projects.html', url).href;
  await page.goto(portfolio + '?filter=professional');
  const card = page.locator('#patient-care-journey');
  await expect(card.getByText('Synthetic demonstration')).toBeVisible();
  await card.getByRole('link', { name: /Launch Demo/ }).click();
  await expect(page.getByRole('heading', { name: 'Clear the authorization denial' })).toBeVisible();
});

test('axe scan covers the primary workspace and case study', async ({ page }) => {
  test.skip(!process.env.CARE_AXE_PATH, 'Set CARE_AXE_PATH to the axe-core browser script.');
  const scan = async () => {
    await page.addScriptTag({ path: process.env.CARE_AXE_PATH });
    const violations = await page.evaluate(async () => (await window.axe.run()).violations.map(item => item.id));
    expect(violations).toEqual([]);
    await noHorizontalOverflow(page);
  };
  await scan();
  await page.getByRole('button', { name: /Theme/ }).click();
  await page.getByRole('button', { name: /Theme/ }).click();
  for (const label of ['Patients', 'Work queue', 'Appointments', 'Performance']) {
    await page.getByRole('navigation').getByRole('button', { name: label }).click();
    await scan();
  }
  await page.getByRole('link', { name: 'Read Case Study' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await scan();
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

test('upheld appeal stays blocked and a plan change clears approval and a booking', async ({ page }) => {
  const btn = name => page.getByRole('button', { name, exact: true });
  const save = () => btn('Save changes').click();
  await btn('Maya Bennett').click();
  await btn('Submit appeal').click();
  await page.getByLabel('Appeal rationale or decision').fill('Synthetic documentation submitted.');
  await save();
  await btn('Record appeal decision').click();
  await page.getByRole('combobox', { name: 'Appeal status' }).selectOption('Upheld');
  await page.getByLabel('Appeal rationale or decision').fill('Simulated denial upheld.');
  await save();
  await expect(btn('Advance to Scheduling')).toBeDisabled();
  await btn('Change payer').click();
  await page.getByLabel('Reason for change').fill('Synthetic plan replaced.');
  await save();
  await expect(page.getByText('Authorization · Not reviewed', { exact: true })).toBeVisible();

  await page.getByRole('navigation').getByRole('button', { name: 'Patients' }).click();
  await btn('Nora Sullivan').click();
  await btn('Record coverage').click();
  await page.getByLabel('Prior authorization').selectOption('Approved');
  await save();
  await btn('Change payer').click();
  await page.getByLabel('Reason for change').fill('Synthetic plan changed before booking.');
  await save();
  await expect(page.getByText('Authorization · Not reviewed', { exact: true })).toBeVisible();
  await expect(btn('Advance to Scheduling')).toBeDisabled();

  await page.getByRole('navigation').getByRole('button', { name: 'Patients' }).click();
  await btn('Rosa Alvarez').click();
  await btn('Change payer').click();
  await page.getByLabel('Reason for change').fill('Synthetic plan updated before the visit.');
  await save();
  await expect(page.getByText('No current booking', { exact: true })).toBeVisible();
  await expect(page.getByText(/Booking released after payer change/)).toBeVisible();
  await expect(btn('Advance to Scheduling')).toBeDisabled();
  await btn('Transfer ownership').click();
  await page.getByRole('combobox', { name: 'Receiving staff member' }).selectOption('Jordan Ellis');
  await page.getByLabel('Handoff summary').fill('Verify new coverage.');
  await page.getByRole('checkbox', { name: 'Reassign open work to the receiving staff member' }).check();
  await save();
  await expect(page.getByText(/Confirm visit instructions reassigned/)).toBeVisible();
});

test('duplicate slot, cancellation, rescheduling, no-show outreach and administrative closure', async ({ page }) => {
  const btn = name => page.getByRole('button', { name, exact: true });
  const save = () => btn('Save changes').click();
  const nav = name => page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
  await nav('Patients');
  await btn('Rosa Alvarez').click();
  await btn('Record visit outcome').click();
  await page.getByRole('combobox', { name: 'Outcome' }).selectOption('Cancelled');
  await page.getByLabel('Outcome note').fill('Fictional patient requested a new time.');
  await save();
  await expect(page.getByText(/Cancelled · .*Fictional patient/)).toBeVisible();
  await btn('Book visit').click();
  await page.getByLabel('Visit date and time (local)').fill('2026-12-02T15:00');
  await save();
  await btn('Reschedule visit').click();
  await page.getByLabel('Visit date and time (local)').fill('2026-12-02T16:00');
  await save();
  await expect(page.getByText(/Superseded ·/)).toBeVisible();

  await nav('Patients');
  await btn('Theo Park').click();
  await btn('Record visit outcome').click();
  await page.getByRole('combobox', { name: 'Outcome' }).selectOption('No-show');
  await page.getByLabel('Outcome note').fill('No arrival at elapsed fictional visit.');
  await save();
  await expect(page.getByText('Contact patient after missed visit', { exact: true })).toBeVisible();
  await btn('Book visit').click();
  await page.getByLabel('Visit date and time (local)').fill('2026-12-02T16:00');
  await save();
  await expect(page.getByRole('alert')).toContainText('already has an appointment');
  await btn('Cancel').click();
  await btn('Administrative closure').click();
  await page.getByLabel('Closure reason').fill('Referred back after documented outreach.');
  await save();
  await expect(page.getByRole('alert')).toContainText('Resolve all open work');
  await btn('Cancel').click();
  await btn('Record outreach').click();
  await page.getByLabel('Outreach note').fill('Called the fictional patient and notified the referring clinic.');
  await save();
  await expect(page.getByText(/Called the fictional patient/)).toBeVisible();
  const work = page.getByRole('listitem').filter({ has: btn('Complete') });
  while (await work.count()) await work.first().getByRole('button', { name: 'Complete', exact: true }).click();
  await btn('Administrative closure').click();
  await page.getByLabel('Closure reason').fill('Referred back after documented outreach.');
  await save();
  await expect(page.getByText(/Administrative closure · Referred back/).first()).toBeVisible();
  await expect(btn('Advance to Closed')).toHaveCount(0);
});


test('an unversioned browser save is migrated without inventing attendance', async ({ page }) => {
  const key = 'michellew.patient-care-journey.v1';
  await page.evaluate(storageKey => {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    delete saved.version;
    const record = saved.patients.find(patient => patient.id === 'PC-1008');
    record.name = 'Legacy Fictional Patient';
    delete record.closure;
    delete record.followUp;
    record.appointment = { slot: record.appointment.slot, mode: record.appointment.mode };
    localStorage.setItem(storageKey, JSON.stringify(saved));
  }, key);
  await page.reload();
  await page.getByRole('navigation').getByRole('button', { name: 'Patients' }).click();
  await page.getByRole('button', { name: 'Legacy Fictional Patient', exact: true }).click();
  await expect(page.getByText(/Legacy closure · Attendance was not tracked/)).toBeVisible();
  await expect(await page.evaluate(storageKey => JSON.parse(localStorage.getItem(storageKey)).version, key)).toBe(2);
});
