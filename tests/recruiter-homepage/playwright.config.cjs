const { defineConfig } = require('@playwright/test');

const engines = process.env.PORTFOLIO_BROWSER ? [process.env.PORTFOLIO_BROWSER] : ['chromium', 'firefox', 'webkit'];
const viewports = [
  { width: 320, height: 720 },
  { width: 390, height: 844 },
  { width: 768, height: 900 },
  { width: 1440, height: 1000 }
];

module.exports = defineConfig({
  testDir: '.',
  projects: engines.flatMap(browserName => viewports.map(viewport => ({
    name: browserName + '-' + viewport.width,
    use: {
      browserName,
      viewport,
      launchOptions: browserName === 'chromium' ? { executablePath: process.env.PORTFOLIO_CHROMIUM } : {}
    }
  })))
});
