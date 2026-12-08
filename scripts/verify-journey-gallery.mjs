import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
 const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
 await page.goto('http://localhost:5173/my-story', { waitUntil: 'domcontentloaded' });
 const first = page.locator('[data-journey-photo]').first();
 if (await page.locator('[data-journey-photo]').count() !== 2) throw Error('Expected two authentic photographs');
 await first.focus(); await page.keyboard.press('Enter');
 if (!await page.locator('dialog.journey-lightbox').isVisible()) throw Error('Dialog did not open');
 await page.keyboard.press('ArrowRight');
 if (!(await page.locator('dialog figcaption').innerText()).includes('Preparing bottles')) throw Error('Keyboard next failed');
 await page.keyboard.press('ArrowLeft');
 if (!(await page.locator('dialog figcaption').innerText()).includes('A wall built')) throw Error('Keyboard previous failed');
 await page.keyboard.press('Escape');
 if (await page.locator('dialog.journey-lightbox').isVisible()) throw Error('Escape failed');
 if (!await first.evaluate(el => el === document.activeElement)) throw Error('Focus was not restored');
 console.log('Actual gallery images, navigation, Escape and focus restoration passed.');
} finally { await browser.close(); }
