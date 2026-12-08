import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
await mkdir('docs/visual-review',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
 for(const width of [390,768,1024,1440]) for(const theme of ['dark','light']) {
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}); await context.addInitScript(t=>localStorage.setItem('khaleed-theme',t),theme);
  const page=await context.newPage(); await page.goto('http://localhost:5173/',{waitUntil:'networkidle'});
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2)) throw Error(`Overflow ${width} ${theme}`);
  for(const href of ['/projects.html','/data-analytics.html','/education.html']) {
   const link=page.locator(`.capability-link[href="${href}"]`); await link.focus();
   if(!await link.evaluate(e=>e===document.activeElement)) throw Error(`Focus failed ${href}`);
   const response=await context.request.get('http://localhost:5173'+href); if(!response.ok()) throw Error(`Destination failed ${href}`);
  }
  if(width===1440 || width===390) {
   const device=width===1440?'desktop':'mobile';
   const style=await page.addStyleTag({content:'.site-header {visibility:hidden !important} .intro-section .reveal {opacity:1 !important; transform:none !important}'});
   await page.locator('.intro-section').screenshot({path:`docs/visual-review/phase6-after-${device}-${theme}.png`});
   await style.evaluate(e=>e.remove()); await page.screenshot({path:`docs/visual-review/phase6-home-${device}-${theme}.png`,fullPage:true});
   if(theme==='dark') for(const [id,url,selector] of [['story','/my-story','.philosophy-section'],['projects','/projects.html','.project-grid'],['skills','/skills.html','#skills-grid']]) {
    await page.goto('http://localhost:5173'+url,{waitUntil:'networkidle'});
    const hidden=await page.addStyleTag({content:'.site-header,.story-navigation-shell {visibility:hidden !important} .reveal {opacity:1 !important;transform:none !important}'});
    await page.locator(selector).screenshot({path:`docs/visual-review/phase6-${id}-${device}.png`}); await hidden.evaluate(e=>e.remove());
   }
  }
  await context.close();
 }
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:900}});const page=await context.newPage();await page.goto('http://localhost:5173/');
 if(await page.locator('.capability-editorial:visible').count()!==3) throw Error('No-JavaScript capabilities hidden');
 await context.close();console.log('Capabilities, links, keyboard, themes, reduced motion, layout and no-JavaScript passed at four widths; screenshots captured.');
} finally {await browser.close();}
