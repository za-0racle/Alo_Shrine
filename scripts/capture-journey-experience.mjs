import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
await mkdir('docs/visual-review', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try { for (const [name, viewport] of Object.entries({ desktop: {width:1440,height:900}, mobile: {width:390,height:844} })) for (const theme of ['dark','light']) {
 const context = await browser.newContext({viewport, reducedMotion:'reduce'}); await context.addInitScript(t => localStorage.setItem('khaleed-theme', t), theme); const page = await context.newPage();
 await page.goto('http://localhost:5173/my-story', {waitUntil:'networkidle'});
 await page.screenshot({path:`docs/visual-review/phase-4-experience-full-${name}-${theme}.png`,fullPage:true});
 await page.locator('#my-journey').scrollIntoViewIfNeeded(); await page.screenshot({path:`docs/visual-review/phase-4-experience-intro-${name}-${theme}.png`});
 await page.locator('[data-journey-filter="Professional"]').click(); await page.locator('[data-journey-stage]:visible summary').first().click(); await page.screenshot({path:`docs/visual-review/phase-4-experience-filter-${name}-${theme}.png`});
 await page.locator('.journey-projects').screenshot({path:`docs/visual-review/phase-4-experience-projects-${name}-${theme}.png`}); await context.close();
} } finally { await browser.close(); }
console.log('Experience screenshots captured.');
