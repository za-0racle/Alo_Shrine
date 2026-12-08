import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try { const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); await page.goto('http://localhost:5173/my-story', { waitUntil: 'networkidle' }); await page.locator('.journey-memory').screenshot({path:'docs/visual-review/journey-memory-authentic.png'}); } finally { await browser.close(); }
