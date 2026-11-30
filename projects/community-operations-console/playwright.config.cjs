const { defineConfig } = require('@playwright/test');

const alternate = process.env.COMMUNITY_EXTRA_BROWSERS === '1';
module.exports = defineConfig({
  testDir: '.',
  testMatch: 'workflow.spec.cjs',
  use: { launchOptions: { executablePath: process.env.COMMUNITY_DEMO_CHROMIUM } },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    ...(alternate ? ['firefox', 'webkit'].map(browserName => ({
      name: browserName, use: { browserName, launchOptions: {}, viewport: { width: 390, height: 844 } }
    })) : []),
    { name: 'narrow', use: { viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true } }
  ]
});
