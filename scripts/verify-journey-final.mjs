import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
await mkdir('docs/visual-review',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
 for(const width of [390,768,1024,1440]) for(const theme of ['dark','light']) {
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}); await context.addInitScript(t=>localStorage.setItem('khaleed-theme',t),theme);
  const page=await context.newPage(); await page.goto('http://localhost:5173/my-story',{waitUntil:'domcontentloaded'});
  if(await page.locator('.journey-project').count()!==2) throw Error('Wrong project count');
  if(await page.locator('.journey-scene-identity').count()<5) throw Error('Missing identities');
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2)) throw Error(`Overflow ${width} ${theme}`);
  await page.locator('[data-journey-filter="Professional"]').click(); if(await page.locator('[data-journey-stage]:visible').count()!==2) throw Error('Filter failed');
  await page.locator('[data-journey-stage]:visible summary').first().click(); if(!await page.locator('[data-journey-stage]:visible details').first().evaluate(el=>el.open)) throw Error('Disclosure failed');
  await page.locator('[data-journey-filter="All"]').click();
  const signature=page.locator('.journey-signature'); await signature.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('.journey-signature').classList.contains('is-visible'));
  if(!await page.locator('.signature-continue').isVisible()) throw Error('Continue link hidden');
  if(width===1440 || width===390) {
   const device=width===1440?'desktop':'mobile';
   await signature.screenshot({path:`docs/visual-review/phase4-signature-${device}-${theme}.png`});
   await page.locator('#my-journey').screenshot({path:`docs/visual-review/phase4-final-refinement-${device}-${theme}.png`});
   if(width===1440 && theme==='dark') for(const [name,sel] of [['identities','.journey-timeline'],['projects','.journey-projects'],['connections','.journey-disciplines']]) await page.locator(sel).screenshot({path:`docs/visual-review/phase4-final-${name}.png`});
  }
  await page.locator('.signature-continue').focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(()=>location.hash==='#beyond-myself');
  await context.close();
 }
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}}); const page=await context.newPage(); await page.goto('http://localhost:5173/my-story');
 if(!await page.locator('.signature-impact').isVisible() || !await page.locator('.journey-project').first().isVisible()) throw Error('No-JavaScript content hidden');
 await context.close(); console.log('Final journey: themes, responsive layouts, filters, disclosures, continuation and no-JavaScript passed.');
} finally { await browser.close(); }
