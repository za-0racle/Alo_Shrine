import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
const directory = 'docs/visual-review';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
  for (const [label, viewport] of Object.entries({ desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } })) {
    for (const theme of ['dark', 'light']) {
      const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
      await context.addInitScript(value => localStorage.setItem('khaleed-theme', value), theme);
      const page = await context.newPage();
      await page.goto('http://localhost:5173/my-story', { waitUntil: 'networkidle' });
      await page.screenshot({ path: `${directory}/story-opening-${label}-${theme}.png` });
      await page.screenshot({ path: `${directory}/story-full-${label}-${theme}.png`, fullPage: true });
      await page.locator('#what-drives-me').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('.story-chapter-link[href="#what-drives-me"]')?.getAttribute('aria-current') === 'location');
      await page.screenshot({ path: `${directory}/story-purpose-${label}-${theme}.png` });
      if (label === 'desktop' && theme === 'dark') {
        await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
        await page.screenshot({ path: `${directory}/home-navigation.png` });
        await page.goto('http://localhost:5173/blog.html', { waitUntil: 'networkidle' });
        await page.screenshot({ path: `${directory}/blog-filters.png` });
        await page.goto('http://localhost:5173/admin.html', { waitUntil: 'networkidle' });
        await page.screenshot({ path: `${directory}/shrine-sign-in.png` });
      }
      await context.close();
    }
  }
} finally { await browser.close(); }
console.log(`Captured My Story, homepage, blog and admin screenshots in ${directory}.`);
