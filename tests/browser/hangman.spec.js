const { test, expect } = require('./classics-fixtures');

test('Hangman guide blocks input, remembers Skip, and returns focus', async ({ page, openClassic }) => {
  await openClassic('hangman', [0]);
  const guide = page.getByRole('dialog', { name: 'How to play Hangman' });
  await expect(guide).toBeVisible();
  await expect(page.locator('#hm-play')).toBeFocused();
  await page.keyboard.press('p');
  await page.locator('[data-letter="J"]').dispatchEvent('click');
  await guide.getByText('Skip').click();
  const help = page.getByRole('button', {name:'Help',exact:true});
  await expect(help).toBeFocused();
  await expect(page.locator('.hm-word')).toHaveText('______');
  await expect(page.locator('#hm-misses')).toHaveText('0');
  await page.keyboard.type('ppjj');
  await expect(page.locator('.hm-word')).toHaveText('P_____');
  await expect(page.locator('.hit')).toHaveAccessibleName('P, correct');
  await expect(page.locator('.miss')).toHaveAccessibleName('J, incorrect');
  await expect(page.locator('#hm-left')).toHaveText('5');
  await help.click();
  await page.keyboard.press('a');
  await page.keyboard.press('Escape');
  await expect(help).toBeFocused();
  await expect(page.locator('.hm-word')).toHaveText('P_____');
  await page.reload();
  await expect(guide).toHaveCount(0);
  await expect(page.locator('.letters button:enabled')).toHaveCount(26);
});

test('Hangman fits narrow screens and works without storage', async ({ page, openClassic }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Blocked', 'SecurityError'); }
  }));
  await page.setViewportSize({width:320,height:640});
  await openClassic('hangman', [0]);
  await page.locator('#hm-play').click();
  for (const width of [320,390,430,1280]) {
    await page.setViewportSize({width,height:800});
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      Array.from(document.querySelectorAll('.letters button')).every(b => {
        const rect = b.getBoundingClientRect();
        return rect.width >= 44 && rect.height >= 44 && rect.right <= innerWidth;
      }))).toBe(true);
  }
  await page.keyboard.type('planet');
  await expect(page.locator('#score')).toHaveText('1');
  await expect(page.getByRole('button',{name:'Next word'})).toBeFocused();
});
