import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
const dir = 'docs/visual-review';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
  for (const [label, viewport] of Object.entries({ desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } })) {
    for (const theme of ['dark', 'light']) {
      const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
      await context.addInitScript(value => localStorage.setItem('khaleed-theme', value), theme);
      const page = await context.newPage();
      await page.goto('http://localhost:5173/my-story', { waitUntil: 'networkidle' });
      await page.locator('#my-journey').scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${dir}/phase-4-upgrade-intro-${label}-${theme}.png` });
      await page.locator('[data-journey-stage]').nth(2).scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${dir}/phase-4-upgrade-active-${label}-${theme}.png` });
      await page.locator('.journey-timeline').screenshot({ path: `${dir}/phase-4-upgrade-timeline-${label}-${theme}.png` });
      await page.locator('.journey-disciplines').screenshot({ path: `${dir}/phase-4-upgrade-disciplines-${label}-${theme}.png` });
      await page.locator('.journey-closing').screenshot({ path: `${dir}/phase-4-upgrade-closing-${label}-${theme}.png` });
      await page.screenshot({ path: `${dir}/phase-4-upgrade-full-${label}-${theme}.png`, fullPage: true });
      await context.close();
    }
  }
} finally { await browser.close(); }
console.log(`Captured Phase 4 screenshots in ${dir}.`);
