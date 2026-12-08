import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const failures = [];
try {
  for (const width of [390, 768, 1024, 1440]) {
    for (const theme of ['dark', 'light']) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await context.addInitScript(value => localStorage.setItem('khaleed-theme', value), theme);
      const page = await context.newPage(); await page.goto('http://localhost:5173/my-story', { waitUntil: 'domcontentloaded' });
      if (await page.locator('html').getAttribute('data-theme') !== theme) failures.push(`${width} ${theme}: theme not applied`);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)) failures.push(`${width} ${theme}: horizontal overflow`);
      if (!await page.locator('#vision-mission-title').count() || !await page.locator('#vision-purpose-title').count()) failures.push(`${width} ${theme}: Phase 3 content missing`);
      if (await page.locator('[data-journey-stage]').count() !== 7 || !await page.locator('.journey-disciplines a[href="/skills.html"]').count()) failures.push(`${width} ${theme}: journey content missing`);
      await context.close();
    }
  }
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage(); await page.goto('http://localhost:5173/my-story', { waitUntil: 'domcontentloaded' });
  if (!await page.locator('#vision-mission-title').isVisible() || !await page.locator('#story-intro-title').isVisible()) failures.push('Essential story content is hidden without JavaScript');
  if (!await page.locator('[data-journey-stage]').last().isVisible()) failures.push('Journey stages are hidden without JavaScript');
  if (await page.locator('.story-reading-progress').isVisible()) failures.push('Inactive reading progress is visible without JavaScript');
  await context.close();
} finally { await browser.close(); }
if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; }
else console.log('My Story passed dark/light, reduced-motion and overflow checks at four widths, plus a no-JavaScript content check.');
