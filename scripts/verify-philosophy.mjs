import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
await mkdir('docs/visual-review',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
 for(const width of [390,768,1024,1440]) for(const theme of ['dark','light']) {
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}); await context.addInitScript(t=>localStorage.setItem('khaleed-theme',t),theme);
  const page=await context.newPage(); await page.goto('http://localhost:5173/my-story',{waitUntil:'domcontentloaded'});
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2)) throw Error(`Overflow ${width} ${theme}`);
  if(width>768) { const heights=await page.evaluate(()=>[document.querySelector('.philosophy-copy').getBoundingClientRect().height, document.querySelector('.philosophy-visual').getBoundingClientRect().height]); if(Math.abs(heights[0]-heights[1])>2) throw Error(`Unbalanced philosophy columns ${width} ${theme}: ${heights}`); }
  for(const state of ['build','innovate','educate']) {
   const button=page.locator(`[data-philosophy-state="${state}"]`); await button.focus(); await page.keyboard.press('Enter');
   if(await page.locator('[data-philosophy-canvas]').getAttribute('data-state')!==state || await button.getAttribute('aria-pressed')!=='true') throw Error(`State ${state} failed`);
   if(width===1440 && theme==='dark') await page.locator('.philosophy-visual').screenshot({path:`docs/visual-review/phase5-state-${state}.png`});
  }
  if(width===390 || width===1440) { const style = await page.addStyleTag({content: '.site-header, .story-navigation-shell, .skip-link, .floating-actions { visibility: hidden !important; } .philosophy-section .reveal { opacity: 1 !important; transform: none !important; }'}); await page.locator('.philosophy-section').screenshot({path:`docs/visual-review/phase5-${width===390?'mobile':'desktop'}-${theme}.png`}); await style.evaluate(e => e.remove()); }
  await context.close();
 }
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});const page=await context.newPage();await page.goto('http://localhost:5173/my-story');
 for(const id of ['build','innovate','educate']) if(!await page.locator(`#philosophy-${id}`).isVisible()) throw Error(`No-JS ${id} hidden`);
 if(await page.locator('[data-philosophy-controls]').isVisible()) throw Error('No-JS controls should be hidden');
 await context.close(); console.log('Philosophy states, keyboard, themes, responsive and no-JavaScript checks passed.');
} finally {await browser.close();}
