import { chromium } from 'playwright-core';
const paths = ['/', '/my-story', '/experience.html', '/skills.html', '/projects.html', '/oracle-tek.html', '/education.html', '/data-analytics.html', '/writing.html', '/blog.html', '/admin.html', '/contact.html', '/404.html', '/review'];
const base = process.env.TEST_BASE_URL || 'http://localhost:5173';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const failures = [];
try {
  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', error => failures.push(`${viewport.width}: JavaScript error: ${error.message}`));
    for (const path of paths) {
      const response = await page.goto(base + path, { waitUntil: 'networkidle', timeout: 20000 }).catch(() => null);
      if (!response || response.status() >= 400) { failures.push(`${viewport.width}: ${path} failed to load`); continue; }
      const main = await page.locator('#main-content').count();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2);
      if (!main || overflow) failures.push(`${viewport.width}: ${path} ${!main ? 'missing main landmark' : 'horizontal overflow'}`);
      if (path === '/my-story') {
        const links = await page.locator('.story-chapter-link').count();
        const broken = await page.locator('.story-chapter-link').evaluateAll(elements => elements.some(link => !document.querySelector(link.hash)));
        if (links !== 6 || broken) failures.push(`${viewport.width}: My Story chapter navigation is incomplete`);
        const navState = await page.locator('.primary-nav a[href="/my-story"]').getAttribute('aria-current');
        const footerLinks = await page.locator('.site-footer a[href="/my-story"]').count();
        if (navState !== 'page' || footerLinks !== 1) failures.push(`${viewport.width}: global or footer My Story navigation is inconsistent`);
        if (viewport.width <= 780) {
          await page.locator('.menu-toggle').click();
          if (!await page.locator('.primary-nav a[href="/my-story"]').isVisible()) failures.push(`${viewport.width}: mobile My Story link is not available in the menu`);
          await page.locator('.menu-toggle').click();
        }
        await page.getByRole('link', { name: 'Purpose' }).click();
        if (new URL(page.url()).hash !== '#what-drives-me') failures.push(`${viewport.width}: chapter anchor did not update the URL`);
        await page.waitForFunction(() => document.querySelector('.story-chapter-link[href="#what-drives-me"]')?.getAttribute('aria-current') === 'location');
        await page.goBack();
        if (new URL(page.url()).pathname !== '/my-story' || new URL(page.url()).hash) failures.push(`${viewport.width}: browser back did not restore the My Story route`);
        await page.goForward();
        if (new URL(page.url()).hash !== '#what-drives-me') failures.push(`${viewport.width}: browser forward did not restore the chapter anchor`);
        await page.locator('[data-journey-stage]').nth(2).scrollIntoViewIfNeeded();
        await page.waitForFunction(() => [...document.querySelectorAll('[data-journey-stage]')].some(stage => stage.classList.contains('is-active')));
        if (await page.locator('[data-journey-stage]').count() !== 7) failures.push(`${viewport.width}: journey stages are incomplete`);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await page.waitForFunction(() => document.querySelector('.story-reading-progress')?.getAttribute('aria-valuenow') === '100');
      }
    }
    const legacy = await page.request.get(`${base}/about.html?checkpoint=story`, { maxRedirects: 0 });
    if (legacy.status() !== 308 || legacy.headers().location !== '/my-story?checkpoint=story') failures.push(`${viewport.width}: legacy My Story URL did not permanently redirect with its query`);
    for (const path of ['/about', '/about/']) {
      const response = await page.request.get(base + path, { maxRedirects: 0 });
      if (response.status() !== 308 || response.headers().location !== '/my-story') failures.push(`${viewport.width}: ${path} did not redirect to My Story`);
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
else console.log(`Checked ${paths.length} pages at 390, 768, 1024 and 1440px, plus theme toggles.`);
