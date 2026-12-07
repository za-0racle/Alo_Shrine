import { chromium } from 'playwright-core';
const paths = ['/', '/about.html', '/experience.html', '/skills.html', '/projects.html', '/oracle-tek.html', '/education.html', '/data-analytics.html', '/writing.html', '/blog.html', '/admin.html', '/contact.html', '/404.html', '/review'];
const base = process.env.TEST_BASE_URL || 'http://localhost:5173';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const failures = [];
try {
  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', error => failures.push(`${viewport.width}: JavaScript error: ${error.message}`));
    for (const path of paths) {
      const response = await page.goto(base + path, { waitUntil: 'networkidle', timeout: 20000 }).catch(() => null);
      if (!response || response.status() >= 400) { failures.push(`${viewport.width}: ${path} failed to load`); continue; }
      const main = await page.locator('#main-content').count();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2);
      if (!main || overflow) failures.push(`${viewport.width}: ${path} ${!main ? 'missing main landmark' : 'horizontal overflow'}`);
    }
    await page.goto(base + '/');
    const before = await page.locator('html').getAttribute('data-theme');
    await page.locator('.theme-toggle').click();
    if (before === await page.locator('html').getAttribute('data-theme')) failures.push(`${viewport.width}: theme toggle did not change theme`);
    if (viewport.width === 1440) {
      await page.goto(base + '/admin.html', { waitUntil: 'domcontentloaded' });
      await page.evaluate(async () => {
        const { createRichEditor } = await import('/src/js/rich-editor.js');
        const host = document.createElement('section'); host.id = 'synthetic-editor-test'; document.body.replaceChildren(host);
        const rich = createRichEditor({}, {}, [], null, () => {}); host.append(rich.wrapper);
      });
      await page.locator('.tiptap').fill('Test research article');
      await page.getByRole('button', { name: 'Insert chart' }).click();
      await page.getByLabel('Title', { exact: true }).fill('Test chart');
      await page.getByLabel(/Data: one label/).fill('A,10\nB,20');
      await page.locator('dialog').getByRole('button', { name: 'Insert chart' }).click();
      if (!await page.locator('.tiptap figure[data-chart]').count()) failures.push('Desktop: chart was not inserted in the editor');
    }
    await context.close();
  }
} finally { await browser.close(); }
if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; }
else console.log(`Checked ${paths.length} pages at mobile, tablet and desktop widths, plus theme toggles.`);
