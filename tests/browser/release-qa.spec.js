const fs = require('node:fs/promises');
const path = require('node:path');
const { expect, test } = require('./fixtures');
const { test: classics } = require('./classics-fixtures');

test('arcade coffee CTA fits and preserves its destination', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 720 });
  for (const route of ['/retro-game-hub.html','/minigame/retro-classics/index.html?game=memory']) {
    await page.goto(route);
    const cta = page.getByRole('link', { name: 'Buy the Dev a Coffee', exact: true });
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute('href', 'https://venmo.com/pharmermichelle');
    await expect(cta).toHaveAttribute('target', '_blank');
    await expect(cta).toHaveAttribute('rel', 'noopener noreferrer');
    const rect = await cta.boundingBox();
    expect(rect.x).toBeGreaterThanOrEqual(0);
    expect(rect.x + rect.width).toBeLessThanOrEqual(page.viewportSize().width);
    expect(rect.height).toBeGreaterThanOrEqual(isMobile ? 44 : 42);
    await cta.focus();
    await expect(cta).toBeFocused();
  }
});

test('GH-123 Experience renders its content and downloads the five targeted PDFs', async ({ page }) => {
  await page.goto('/resume.html');
  await expect(page.getByRole('heading', { level: 1, name: /Experience across healthcare operations/ })).toBeVisible();
  for (const title of ['Resume & Summary', 'Explore My Experience', 'Certifications', 'Core Skills']) {
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  }
  const files = [
    ['Healthcare Operations & Leadership', 'Michelle_Waite_Healthcare_Operations.pdf'],
    ['Healthcare Implementation & Training', 'Michelle_Waite_Implementation_Training.pdf'],
    ['Customer Success & Technical Support', 'Michelle_Waite_Customer_Success.pdf'],
    ['Consulting, Data & Process Improvement', 'Michelle_Waite_Consulting_Data.pdf'],
    ['Community & Digital Product Operations', 'Michelle_Waite_Community_Product.pdf'],
  ];
  for (const [link, filename] of files) {
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: link }).click()]);
    expect(download.suggestedFilename()).toBe(filename);
    const bytes = await fs.readFile(await download.path());
    expect(bytes.subarray(0,5).toString()).toBe('%PDF-');
    expect(bytes.equals(await fs.readFile(path.resolve(__dirname, '../../images', filename)))).toBe(true);
  }
});

classics('GH-84 completes five Word Scramble rounds with blank, retry, skip, and Enter', async ({ page, openClassic }) => {
  await openClassic('scramble', [0]);
  const answer = page.getByRole('textbox', { name: 'Your unscrambled word' });
  const submit = page.getByRole('button', { name: 'Submit', exact: true });
  const status = page.locator('#status');
  const face = page.locator('#arena .word');
  const sorted = value => [...value].sort().join('');
  await submit.click();
  await expect(status).toHaveText('Enter a word first.');
  for (const remaining of [2,1]) {
    await answer.fill('INVALID');
    await submit.click();
    await expect(status).toContainText(`${remaining} guesses left`);
  }
  await answer.fill('INVALID');
  await submit.click();
  await expect(status).toContainText('No guesses left.');
  await expect(page.locator('#round')).toHaveText('1/5');
  for (const [turn, solution] of [[2,'PUZZLE'],[3,'ROCKET'],[4,'BANANA'],[5,'GARDEN']]) {
    expect(sorted(await face.textContent())).toBe(sorted(solution));
    if (turn === 3) await page.getByRole('button', {name:'Skip',exact:true}).click();
    else {
      await answer.fill(solution.toLowerCase());
      await answer.press('Enter');
    }
    await expect(page.locator('#round')).toHaveText(`${turn}/5`);
  }
  await expect(page.locator('#score')).toHaveText('3');
  await expect(answer).toHaveCount(0);
});

classics('GH-51 ten alternating coin calls resolve once and lock after the tenth', async ({ page, openClassic }) => {
  await openClassic('coin', [0]);
  const heads = page.getByRole('button', {name:'Heads',exact:true});
  const tails = page.getByRole('button', {name:'Tails',exact:true});
  for (let turn = 1; turn <= 10; turn++) {
    await (turn % 2 === 1 ? heads : tails).click();
    await expect(page.locator('#round')).toHaveText(`${turn}/10`);
    await expect(page.locator('.coin-result')).toBeVisible();
  }
  await expect(page.locator('#score')).toHaveText('5');
  await expect(page.locator('#status')).toContainText('Game complete!');
  await expect(heads).toBeDisabled();
  await expect(tails).toBeDisabled();
});

test('GH-120 standalone game share keeps its path and drops unrelated query data', async ({ page, baseURL }) => {
  await page.goto('/minigame/brick-blitz/index.html?ignored=1#unused');
  await page.getByRole('navigation', { name: 'Arcade navigation' }).getByRole('button', { name: 'Share' }).click();
  const link = page.getByLabel('Shareable game link');
  await expect(link).toHaveValue(baseURL + '/gamehub/brick-blitz/');
  await page.goto(await link.inputValue());
  await expect(page.locator('h1')).toContainText(/Brick Blitz/i);
});
