const { expect, test } = require('./fixtures');

test('Grass Snake recovers a committed reward after a lost final response', async ({ page }) => {
  const route = '/minigame/grass-snake/';
  await page.route('**/minigame/grass-snake/', async intercepted => {
    const response = await intercepted.fetch();
    const html = await response.text();
    const harness = 'window.finishTestSnake = seconds => { elapsed = seconds * 1000; end(); };';
    await intercepted.fulfill({ response, body: html.replace(/\n\}\)\(\);\s*<\/script>/, '\n' + harness + '\n})();</script>') });
  });
  await page.goto(route);
  await page.waitForFunction(() => Boolean(window.retroArcadeSupabaseClient));
  await page.evaluate(() => {
    const client = window.retroArcadeSupabaseClient;
    client.auth.getSession = async () => ({
      data: { session: { access_token: 'fixture', user: { id: 'snake-fixture' } } },
    });
    window.snakeFinalRequests = [];
    client.functions = {
      invoke: async (_name, { body }) => {
        if (body.action === 'start') return { data: { attempt_id: 'test-run', best_seconds: 150, completed_runs: 3 } };
        window.snakeFinalRequests.push(body);
        if (window.snakeFinalRequests.length === 1) return { error: { message: 'fixture lost response' } };
        return { data: { accepted: true, run_xp: 2, awarded_xp: 2, daily_awarded_xp: 2,
          daily_best_seconds: 95, best_seconds: 150, completed_runs: 4 } };
      },
    };
  });
  await page.locator('#start').click();
  await expect(page.locator('#reward-status')).toContainText('Account connected');
  await page.evaluate(() => window.finishTestSnake(95));
  await expect(page.locator('#reward-status')).toContainText('2 XP banked this run');
  await expect(page.locator('#reward-status')).toContainText('Today’s best: 1:35');
  await expect(page.locator('#reward-status')).toContainText('Account best: 2:30');
  const requests = await page.evaluate(() => window.snakeFinalRequests);
  expect(requests).toHaveLength(2);
  expect(requests[0]).toEqual(requests[1]);
  expect(requests[0]).toMatchObject({ action: 'complete', seconds: 95 });
});
