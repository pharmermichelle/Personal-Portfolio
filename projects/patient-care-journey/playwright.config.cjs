const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: '.',
  testMatch: 'workflow.spec.cjs',
  use: {
    browserName: 'chromium',
    launchOptions: { executablePath: process.env.CARE_DEMO_CHROMIUM }
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 960 } } },
    { name: 'tablet', use: { viewport: { width: 768, height: 1024 }, hasTouch: true } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    ...(process.env.CARE_CROSS_BROWSER ? ['firefox', 'webkit'].map(browserName => ({
      name: browserName, use: { browserName, launchOptions: {}, viewport: { width: 390, height: 844 } }
    })) : []),
    { name: 'narrow', use: { viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true } }
  ]
});
