const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const path = require('node:path');

const repository = path.resolve(__dirname, '../..');
const origin = 'http://portfolio-home.test';
const featured = ['puck-in-play', 'home-hub', 'retro-hub', 'rambling', 'captains-book'];
const projects = [
  ['Patient Care Journey', 'patient-care-journey', 'Clear the authorization denial'],
  ['Community Operations Console', 'community-operations-console', 'Reply to the member'],
  ['Safety & Incident Management', 'safety-incident-management', 'Investigate the near miss']
];

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const relative = decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : '');
    const filename = path.join(repository, relative);
    if (!filename.startsWith(repository + path.sep)) return route.abort();
    try { await fs.access(filename); } catch { return route.fulfill({ status: 404, body: 'Missing file' }); }
    return route.fulfill({ path: filename, ...(filename.endsWith('.mjs') ? { contentType: 'text/javascript' } : {}) });
  });
  await page.goto(origin);
});

test('groups the featured registry entries and preserves category filters and deep links', async ({ page }) => {
  await page.goto(origin + '/projects.html');
  const registry = page.locator('#portfolio-project-list');
  const featuredRegion = registry.getByRole('region', { name: 'Featured Projects' });
  const featuredCards = featuredRegion.locator('[data-project-id]:visible');
  const expected = featured;
  await expect(registry.locator('#patient-care-journey, #community-operations-console, #safety-incident-management, #clearledger')).toHaveCount(0);
  const ids = cards => cards.evaluateAll(elements => elements.map(card => card.dataset.projectId));
  const allIds = await ids(registry.locator('[data-project-id]'));
  expect(new Set(allIds).size).toBe(allIds.length);
  expect(await ids(featuredCards)).toEqual(expected);
  for (const category of ['professional', 'independent', 'productivity', 'hobby']) {
    const button = page.locator(`button[data-filter="${category}"]`);
    await button.press('Enter');
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#portfolio-featured-heading')).toHaveText('Featured matches');
    await expect(page.locator('#portfolio-featured-grid [data-project-id]')).toHaveCount(5);
    await expect(page.locator('#portfolio-category-grid [data-project-id]')).toHaveCount(2);
    await expect(registry.locator('[data-visibility="hidden"]:visible')).toHaveCount(0);
    const visible = registry.locator('.project-card:visible');
    expect(await visible.count()).toBeGreaterThan(0);
    expect(await visible.evaluateAll((cards, filter) => cards.every(card =>
      (card.dataset.categories || card.dataset.section).split(/\s+/).includes(filter)), category)).toBe(true);
  }
  await page.locator('button[data-filter="all"]').click();
  expect(await ids(featuredCards)).toEqual(expected);
  expect((await ids(registry.locator('[data-project-id]'))).sort()).toEqual(allIds.sort());
  await page.goto(origin + '/projects.html?filter=games#puck-in-play');
  await expect(page.locator('#puck-in-play')).toBeVisible();
  await expect(page.locator('button[data-filter="independent"]')).toHaveAttribute('aria-pressed', 'true');
});

test('positions experience and guides visitors to five independent projects', async ({ page }, info) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Healthcare operations and team leadership.');
  const hero = page.locator('.rp-hero');
  await expect(page.locator('.rp-hero + #work')).toHaveCount(1);
  await expect(hero.getByRole('link', { name: 'View Experience' })).toHaveAttribute('href', 'resume.html');
  await expect(hero.getByRole('link', { name: 'Contact me' })).toHaveAttribute('href', 'contact.html');
  const cards = page.locator('.rp-card');
  await expect(cards.getByRole('heading')).toHaveText(['Puck in Play', 'Home Hub', 'Retro Game Hub', 'Rambling', 'Captain’s Book Viewer']);
  const arcade = page.locator('#work').getByRole('link', { name: /Retro Game Hub Press Start/i });
  await expect(arcade).toBeVisible();
  await expect(arcade).toHaveAttribute('href', 'retro-game-hub.html');
  await expect(arcade).toHaveCSS('background-color', 'rgb(23, 19, 53)');
  await expect(arcade.locator('.arcade-cabinet-start')).toHaveCSS('background-color', 'rgb(255, 237, 86)');
  await expect(hero.locator('a[href="retro-game-hub.html"]')).toHaveCount(0);
  for (const destination of ['hobbies.html', 'projects.html']) {
    await page.goto(origin + '/' + destination);
    const button = page.locator('a.arcade-cabinet[href="retro-game-hub.html"]');
    await expect(button).toBeVisible();
    await expect(button.locator('.arcade-cabinet-start')).toHaveText(/Press Start/i);
    await expect(button).toHaveCSS('background-color', 'rgb(23, 19, 53)');
  }
  await page.goto(origin);
  for (const [index, id] of featured.entries()) {
    await expect(cards.nth(index).getByRole('link')).toHaveAttribute('href', 'projects.html#' + id);
  }
  // Preserved applications still work independently of professional placement.
  for (const [, id, guideHeading] of projects) {
    const base = '/projects/' + id + '/';
    for (const suffix of ['', '?guide=1', 'case-study.html']) {
      const response = await page.goto(origin + base + suffix);
      expect(response.ok()).toBe(true);
      if (suffix === '?guide=1') await expect(page.getByRole('heading', { name: guideHeading })).toBeVisible();
      await page.goto(origin);
    }
  }
  await hero.getByRole('link', { name: 'Explore Projects' }).click();
  await expect(page).toHaveURL(origin + '/#work');
  if (process.env.PORTFOLIO_SCREENSHOTS && ['chromium-390', 'chromium-1440'].includes(info.project.name)) {
    await page.goto(origin);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(process.env.PORTFOLIO_SCREENSHOTS, info.project.name + '.png'), fullPage: true });
  }
});

test('preserves navigation, local destinations, downloads and social metadata', async ({ page }) => {
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  const menu = navigation.locator('.nav-mobile-toggle');
  if (await menu.isVisible()) await menu.click();
  for (const [label, target] of [['Home', 'index.html'], ['Experience', 'resume.html'], ['Projects', 'projects.html'], ['Hobbies', 'hobbies.html'], ['Contact', 'contact.html']]) {
    await expect(navigation.getByRole('link', { name: label, exact: true })).toHaveAttribute('href', target);
  }
  const links = await page.locator('a[href]').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
  for (const href of new Set(links)) {
    const url = new URL(href, origin);
    if (url.origin !== origin || href.startsWith('#')) continue;
    const file = decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : '');
    await fs.access(path.join(repository, file));
  }
  await expect(page).toHaveTitle(/Healthcare Operations, Customer Experience & Technical Operations/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /oncology pharmacy/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://michellew.io/');
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://michellew.io/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://michellew.io/images/portrait-navy.jpg');
  await fs.access(path.join(repository, 'images/portrait-navy.jpg'));
  await navigation.getByRole('link', { name: 'Experience', exact: true }).click();
  const downloads = page.locator('a[download].resume-download');
  await expect(downloads).toHaveCount(5);
  await expect(downloads.first()).toContainText('Healthcare Operations & Leadership');
  const paths = await downloads.evaluateAll(links => links.map(link => link.getAttribute('href')));
  expect(new Set(paths).size).toBe(5);
  expect(paths.join(' ')).not.toMatch(/master|review/i);
  for (const [legacy, index] of [['Michelle Waite Resume - 8_25.pdf', 0], ['Michelle_Waite_Community_Resume_2.pdf', 4], ['Michelle_Waite_Resume_Live-Ops.pdf', 4]]) {
    const original = await fs.readFile(path.join(repository, 'images', legacy));
    expect(original.equals(await fs.readFile(path.join(repository, paths[index])))).toBe(true);
  }
  for (const link of await downloads.all()) await fs.access(path.join(repository, await link.getAttribute('href')));
});

test('theme persists, keyboard can reach content, and large text stays within the viewport', async ({ page }, info) => {
  const axe = process.env.PORTFOLIO_AXE_PATH;
  const scan = async () => {
    if (!axe || info.project.use.browserName !== 'chromium') return;
    await page.addScriptTag({ path: axe });
    const violations = await page.evaluate(async () => (await window.axe.run()).violations.map(issue => [issue.id, issue.nodes.map(node => node.target)]));
    expect(violations).toEqual([]);
  };

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  await scan();
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/dark-mode/);
  await scan();
  if (process.env.PORTFOLIO_SCREENSHOTS && ['chromium-390', 'chromium-1440'].includes(info.project.name)) {
    await page.screenshot({ path: path.join(process.env.PORTFOLIO_SCREENSHOTS, info.project.name + '-dark.png'), fullPage: true });
  }

  for (const theme of ['dark', 'light']) {
    await expect(page.locator('body')).toHaveClass(new RegExp(theme + '-mode'));
    await page.addStyleTag({ content: 'html {font-size: 200%}' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const archive = page.locator('.rp-archive details');
    await archive.locator('summary').click();
    await expect(archive).toHaveAttribute('open', '');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    if (theme === 'dark') {
      await page.getByRole('button', { name: 'Switch to light mode' }).click();
      await page.reload();
    }
  }
});


test('flagship case studies expose guided walkthroughs without mobile overflow', async ({ page }) => {
  const cases = [
    ['patient-care-journey', 'Patient Care Journey', ['?guide=1', '?guide=success']],
    ['community-operations-console', 'Community Operations Console', ['?guide=1', '?guide=moderation', '?guide=quality']],
    ['safety-incident-management', 'Safety & Incident Management', ['?guide=1']]
  ];
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    for (const [slug, title, guides] of cases) {
      await page.goto(origin + '/projects/' + slug + '/case-study.html');
      await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
      await expect(page.getByRole('heading', { name: 'Five-minute reviewer walkthrough' })).toBeVisible();
      const steps = page.getByRole('heading', { name: 'Five-minute reviewer walkthrough' }).locator('..').locator('ol > li');
      await expect(steps).toHaveCount(5);
      const hrefs = await page.locator('a[href*="guide="]').evaluateAll(links => links.map(link => link.getAttribute('href')));
      for (const guide of guides) expect(hrefs.some(href => href.includes(guide))).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      await page.addStyleTag({ content: 'html { font-size: 200%; }' });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    }
  }
});

test('productivity apps have working private launches and unavailable downloads', async ({page})=>{
  await page.goto(origin + '/projects/clearledger/app/');
  await expect(page.locator('main')).toBeVisible();
  await expect(page.locator('script[src*="sponsor"],script[src*="adsbygoogle"],script[src*="portfolio-analytics"],ins.adsbygoogle')).toHaveCount(0);
  for(const [id,route] of [['rambling','/rambling/'],['daycurrent','/daycurrent.html'],['captains-book','/projects/captains-book/index.html']]){
    await page.goto(origin+'/projects.html');
    const card=page.locator('#portfolio-project-list #'+id);
    await card.scrollIntoViewIfNeeded();
    await expect(card.getByRole('button',{name:'Download — Coming Soon'})).toBeDisabled();
    await expect.poll(()=>card.locator('img').evaluate(img=>img.naturalWidth)).toBe(1100);
    const launch=card.getByRole('link',{name:'Launch Free Web App'});
    const rect=await launch.boundingBox();
    expect(rect.x+rect.width).toBeLessThanOrEqual(page.viewportSize().width+1);
    await launch.click();
    await expect(page).toHaveURL(origin+route);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('script[src*="sponsor"],script[src*="adsbygoogle"],script[src*="portfolio-analytics"],ins.adsbygoogle')).toHaveCount(0);
  }
});

test('Experience starts complete, filters by stable IDs and exposes earned credentials', async ({ page }, info) => {
  await page.goto(origin + '/resume.html');
  const visible = page.locator('#experience article:visible');
  await expect(visible).toHaveCount(11);
  await expect(page.locator('#hope')).toContainText('Founder | Digital Product & Operations Lead');
  await expect(page.locator('#certifications')).toContainText('SheCodes Bootcamp · In Progress');
  await expect(page.locator('.earned a')).toHaveCount(5);
  await expect(page.locator('a[href="#earned-certificates"]')).toHaveCount(1);
  await expect(page.locator('#earned-certificates a')).toHaveCount(5);
  const employer = page.locator('#employer');
  const skill = page.locator('#skill');
  await employer.selectOption('gala-games');
  await expect(visible).toHaveCount(1);
  await expect(visible).toContainText('Interim Product Manager');
  await skill.selectOption('healthcare');
  await expect(visible).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('No matching');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(visible).toHaveCount(11);
  const keys = await skill.locator('option[value]:not([value=""])').evaluateAll(options => options.map(o => o.value));
  expect(new Set(keys).size).toBe(20);
  for (const key of keys) {
    await skill.selectOption(key);
    const expected = page.locator(`#experience article[data-skills~="${key}"]`);
    expect(await expected.count()).toBeGreaterThan(0);
    await expect(visible).toHaveCount(await expected.count());
    await expect(page.locator('.examples li:visible')).toHaveCount(await page.locator(`.examples li[data-skills~="${key}"]`).count());
  }
  await skill.selectOption('');
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') {
      await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    }
    await expect(page.locator('body')).toHaveClass(new RegExp(theme + '-mode'));
    await page.addStyleTag({ content: 'html {font-size: 200%}' });
    await page.evaluate(() => Promise.all(document.getAnimations()
      .filter(animation => animation instanceof CSSTransition)
      .map(animation => animation.finished.catch(() => {}))));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    if (process.env.PORTFOLIO_AXE_PATH && info.project.use.browserName === 'chromium') {
      await page.addScriptTag({ path: process.env.PORTFOLIO_AXE_PATH });
      expect(await page.evaluate(async () => (await axe.run()).violations.map(v => [v.id, v.nodes[0].target]))).toEqual([]);
    }
  }
});

test('project evidence filters, case study links and responsive layout', async ({ page }, info) => {
  await page.goto(origin + '/projects.html');
  const cards = page.locator('.project-card:visible');
  await expect(cards).toHaveCount(8);
  await expect(page.locator('#hope-hotfixes a[href="resume.html#hope"]')).toBeVisible();
  const skill = page.locator('#project-skill');
  await skill.selectOption('events');
  await expect(cards).toHaveCount(2);
  await page.locator('[data-filter="professional"]').click();
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Gala Games');
  await expect(page.locator('#hope-hotfixes')).toBeHidden();
  await page.locator('[data-filter="independent"]').click();
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Puck in Play');
  await page.locator('[data-filter="productivity"]').click();
  await expect(cards).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('No matching');
  await page.locator('[data-filter="all"]').click();
  await expect(cards).toHaveCount(8);
  await page.evaluate(() => document.querySelectorAll('details').forEach(el => el.open = true));
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('body')).toHaveClass(new RegExp(theme + '-mode'));
    await page.addStyleTag({ content: 'html {font-size: 200%}' });
    await page.evaluate(() => Promise.all(document.getAnimations()
      .filter(a => a instanceof CSSTransition).map(a => a.finished.catch(() => {}))));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (process.env.PORTFOLIO_AXE_PATH && info.project.use.browserName === 'chromium') {
      await page.addScriptTag({ path: process.env.PORTFOLIO_AXE_PATH });
      expect(await page.evaluate(async () => (await axe.run()).violations.map(v => [v.id, v.nodes[0].target]))).toEqual([]);
    }
  }
  await page.goto(origin + '/resume.html');
  await expect(page.locator('#hope details')).toHaveCount(7);
  await expect(page.locator('#hope a[href="projects.html#hope-hotfixes"]')).toBeVisible();
  await expect(page.locator('.examples li')).toHaveCount(7);
});

test('oncology employers filter independently and clinical details expand by keyboard', async ({ page }) => {
  await page.goto(origin + '/resume.html#oncology');
  const employer = page.locator('#employer');
  for (const id of ['berkshire', 'carolinas', 'oncology']) {
    await employer.selectOption(id);
    await expect(page.locator('#experience article:visible')).toHaveCount(1);
    await expect(page.locator('#' + id)).toBeVisible();
  }
  const oncology = page.locator('#oncology');
  await expect(oncology).toContainText('15+ technicians');
  const pump = oncology.locator('summary').filter({ hasText: 'infusion pump' });
  await pump.press('Enter');
  await expect(oncology.getByText(/orders reviewed and approved by pharmacists/)).toBeVisible();
  await page.evaluate(() => document.querySelectorAll('#oncology details').forEach(d => d.open = true));
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('#skill').selectOption('qa');
  await expect(oncology).toBeHidden();
  await employer.selectOption('berkshire');
  await expect(page.locator('#berkshire')).toContainText('user acceptance testing');
});

test('Gala support, analytics and product work remain accessible by skill and keyboard', async ({ page }) => {
  await page.goto(origin + '/resume.html#gala-games');
  const gala = page.locator('#gala-games');
  await page.locator('#employer').selectOption('gala-games');
  for (const key of ['support', 'data', 'analytics', 'implementation', 'technical', 'qa', 'product', 'training']) {
    await page.locator('#skill').selectOption(key);
    await expect(gala).toBeVisible();
  }
  await expect(gala).toContainText('Volunteer moderator until early 2022');
  await expect(gala).toContainText('Interim Product Manager');
  for (const summary of await gala.locator('summary').all()) {
    await summary.press('Enter');
    await expect(summary.locator('..')).toHaveAttribute('open', '');
  }
  await expect(gala.getByText(/Used SQL in Databricks/)).toBeVisible();
  await expect(gala.getByText(/Maintained the Google Sheets configurations/)).toBeVisible();
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('consulting contract is discoverable, scoped and keyboard accessible', async ({ page }) => {
  await expect(page.locator('#about')).toContainText('At Opsgility');
  await page.getByRole('link', { name: 'View Experience', exact: true }).click();
  await page.locator('#employer').selectOption('opsgility');
  const contract = page.locator('#opsgility');
  await expect(contract).toContainText('Independent Consultant, Customer Success');
  await expect(contract).toContainText('May – Jun 2025 · Contract');
  await expect(contract).not.toContainText(/%|\bretention\b|\bCSAT\b/i);
  for (const key of ['consulting', 'implementation', 'data', 'analytics', 'operations', 'process', 'training', 'support', 'technical']) {
    await page.locator('#skill').selectOption(key);
    await expect(contract).toBeVisible();
    await expect(page.locator('#experience article:visible')).toHaveCount(1);
  }
  await expect(contract.locator('details')).toHaveCount(7);
  await expect(contract.locator('details[open]')).toHaveCount(0);
  for (const summary of await contract.locator('summary').all()) {
    await summary.press('Enter');
    await expect(summary.locator('..')).toHaveAttribute('open', '');
  }
  await expect(contract.getByText(/AI-assisted SQL to help consolidate training records and reconciled the results against original records/)).toBeVisible();
  await expect(contract.getByText(/invoicing reports/)).toBeVisible();
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('#skill').selectOption('healthcare');
  await expect(contract).toBeHidden();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('#experience article:visible')).toHaveCount(11);
});

test('AI contracts distinguish review from approval and support keyboard access', async ({ page }) => {
  await expect(page.locator('#about')).toContainText('AI evaluation');
  await page.getByRole('link', { name: 'View Experience', exact: true }).click();
  await page.locator('#employer').selectOption('ai-projects');
  const role = page.locator('#ai-projects');
  await expect(role).toContainText('Prior assignments beginning in February 2024');
  for (const skill of ['qa', 'data', 'technical', 'process', 'safety', 'ai']) {
    await page.locator('#skill').selectOption(skill);
    await expect(role).toBeVisible();
    await expect(page.locator('#experience article:visible')).toHaveCount(1);
  }
  await expect(role.locator('details')).toHaveCount(7);
  await expect(role.locator('details[open]')).toHaveCount(0);
  for (const summary of await role.locator('summary').all()) await summary.press('Enter');
  await expect(role.locator('details[open]')).toHaveCount(7);
  await expect(role).toContainText('forward satisfactory submissions for final approval');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('#skill').selectOption('healthcare');
  await expect(role).toBeHidden();
});

test('Gala employment links preserve the three live event studies', async ({ page }) => {
  await page.goto(origin + '/projects.html#gala-live-ops');
  await expect(page.locator('[data-filter="professional"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#gala-live-ops a[href="live-ops.html"]').click();
  await expect(page).toHaveTitle(/Gala Games/);
  for (const topic of ['coffee', 'daily', 'banana']) {
    await page.locator('a[href="live-ops/' + topic + '.html"]:visible').click();
    await expect(page).toHaveTitle(/Gala Games/);
    await expect(page.locator('.live-ops-nav a[href="../resume.html#gala-games"]')).toBeVisible();
    await page.locator('.live-ops-nav a[href="../live-ops.html"]').click();
  }
  await page.locator('a[href="resume.html#gala-games"]').click();
  await page.locator('#employer').selectOption('gala-games');
  await page.locator('#skill').selectOption('events');
  await expect(page.locator('#gala-games a[href="live-ops.html"]')).toBeVisible();
  await page.locator('#employer').selectOption('hope');
  await expect(page.locator('a[href="live-ops.html"]:visible')).toHaveCount(0);
});

test('retail, restaurant and instruction evidence stays scoped by employer and skill', async ({page}) => {
  await expect(page.locator('#about > p')).toBeVisible();
  await expect(page.locator('#about > p')).toContainText('healthcare operations');
  await expect(page.locator('#about details')).not.toHaveAttribute('open', '');
  await expect(page.locator('#about')).toContainText('At Palmetto Goodwill');
  await expect(page.locator('#about')).not.toContainText('adjust staffing');
  await page.getByRole('link', {name:'View Experience', exact:true}).click();
  for (const [id, skill, heading, count] of [
    ['palmetto-goodwill', 'process', 'Retail Associate', 3],
    ['hospitality', 'service', 'Romano’s Macaroni Grill · Shift Lead', 5],
    ['snowboard', 'operations', 'Lead Snowboard Instructor', 3]
  ]) {
    await page.locator('#employer').selectOption(id);
    await page.locator('#skill').selectOption(skill);
    const entry = page.locator('#experience article:visible');
    await expect(entry).toHaveAttribute('id',id);
    await expect(entry).toContainText(heading);
    await expect(entry.locator('details')).toHaveCount(count);
    for (const summary of await entry.locator('summary').all()) await summary.press('Enter');
    await expect(entry.locator('details[open]')).toHaveCount(count);
    await expect(entry).not.toContainText(/production targets|staff scheduling|shift coverage|trained chefs|safety lead/i);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await expect(page.locator('#hospitality summary').filter({hasText:'Shift Lead'})).toHaveCount(1);
  await page.getByRole('button',{name:'Clear filters'}).click();
  await expect(page.locator('#experience article:visible')).toHaveCount(11);
});
