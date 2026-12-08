import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
await mkdir('docs/visual-review', {recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
 for (const width of [390,768,1024,1440]) {
  for (const theme of ['dark','light']) {
   const context = await browser.newContext({viewport:{width,height:900}, reducedMotion:'reduce'});
   await context.addInitScript(t => localStorage.setItem('khaleed-theme',t),theme);
   const page = await context.newPage(); await page.goto('http://localhost:5173/my-story',{waitUntil:'domcontentloaded'});
   for (const id of ['who-i-am','what-drives-me','my-journey','beyond-myself','lifelong-learner','the-story-continues']) {
     const chapter = page.locator(`#${id}`); if (!await chapter.count()) throw Error(`Missing ${id}`);
     await page.evaluate(id => { const e=document.getElementById(id); window.scrollTo(0,e.offsetTop+Math.min(400,e.offsetHeight/3)); }, id);
     await page.waitForFunction(id => document.querySelector(`.story-chapter-link[href="#${id}"]`)?.getAttribute('aria-current') === 'location', id, {timeout:8000});
   }
   await page.evaluate(() => {const e=document.querySelector('#my-journey');window.scrollTo(0,e.offsetTop+e.offsetHeight*.6)});
   await page.waitForFunction(() => document.querySelector('.story-chapter-link[href="#my-journey"]')?.getAttribute('aria-current')==='location');
   if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth+2)) throw Error(`Overflow ${width} ${theme}`);
   if (width===1440 || width===390) {
    const label=width===1440?'desktop':'mobile';
    await page.locator('#my-journey').screenshot({path:`docs/visual-review/phase4-refined-chapter-${label}-${theme}.png`});
    if (theme==='dark') {
     for (const [name,sel] of [['intro','.journey-intro'],['timeline','.journey-timeline'],['organizations','.journey-organizations'],['projects','.journey-projects'],['disciplines','.journey-disciplines'],['closing','.journey-closing']]) await page.locator(sel).screenshot({path:`docs/visual-review/phase4-refined-${name}-${label}.png`});
    }
   }
   await context.close();
  }
 }
 console.log('All chapter active states and journey midpoint, themes and overflow passed at four widths; screenshots captured.');
} finally { await browser.close(); }

