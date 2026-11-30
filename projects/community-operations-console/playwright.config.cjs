const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: '.',
  testMatch: 'workflow.spec.cjs',
  use: { launchOptions: { executablePath: process.env.COMMUNITY_DEMO_CHROMIUM } },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: 'narrow', use: { viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true } }
  ]
});
