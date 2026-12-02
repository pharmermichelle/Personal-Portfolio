const { defineConfig } = require('@playwright/test');

const widths = { narrow: 320, mobile: 390, tablet: 768, desktop: 1440 };
const browsers = process.env.SAFETY_BROWSER ? [process.env.SAFETY_BROWSER] : ['chromium', 'firefox', 'webkit'];

module.exports = defineConfig({
  testDir: '.',
  testMatch: 'workflow.spec.cjs',
  projects: browsers.flatMap(browserName => Object.entries(widths).map(([size, width]) => ({
    name: browserName + '-' + size,
    use: {
      browserName,
      viewport: { width, height: size === 'desktop' ? 900 : 720 },
      launchOptions: browserName === 'chromium' ? { executablePath: process.env.CARE_DEMO_CHROMIUM } : {}
    }
  })))
});
