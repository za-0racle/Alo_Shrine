import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
  for (const width of [390, 768, 1024, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await page.goto('http://localhost:5173/my-story', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-journey-filter="Professional"]').click();
    if (await page.locator('[data-journey-stage]:visible').count() !== 2) throw Error(`Filter failed at ${width}`);
    if (await page.locator('[data-journey-filter="Professional"]').getAttribute('aria-pressed') !== 'true') throw Error('Filter state failed');
    await page.locator('[data-journey-stage]:visible summary').first().click();
    if (!await page.locator('[data-journey-stage]:visible details').first().evaluate(el => el.open)) throw Error('Disclosure failed');
    await page.locator('[data-journey-filter="All"]').click();
    if (await page.locator('[data-journey-stage]:visible').count() !== 7) throw Error('Reset failed');
    await page.close();
  }
  console.log('Experience filter, reset and disclosure passed at four widths.');
} finally { await browser.close(); }
