const { defineConfig } = require('@playwright/test');

const alternate = process.env.COMMUNITY_EXTRA_BROWSERS === '1';
module.exports = defineConfig({
  testDir: '.',
  testMatch: 'workflow.spec.cjs',
  use: { launchOptions: { executablePath: process.env.COMMUNITY_DEMO_CHROMIUM } },
  projects: (alternate ? ['chromium', 'firefox', 'webkit'] : ['chromium']).flatMap(browserName =>
    [{ name: 'desktop', width: 1440, height: 900 }, { name: 'tablet', width: 768, height: 1024 },
      { name: 'mobile', width: 390, height: 844 }, { name: 'narrow', width: 320, height: 720 }].map(({ name, width, height }) => ({
      name: browserName === 'chromium' ? name : browserName + '-' + name,
      use: { browserName, viewport: { width, height },
        ...(browserName !== 'chromium' ? { launchOptions: {} } : {}),
        ...(width < 768 && browserName !== 'firefox' ? { isMobile: true, hasTouch: true } : {}) }
    })))
});
