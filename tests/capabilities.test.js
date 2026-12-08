import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
const html=readFileSync('index.html','utf8');
const section=html.split('class="section intro-section"')[1].split('class="section surface-section"')[0];
describe('homepage core capabilities',()=>{
 it('presents the three approved capabilities and practical descriptions',()=>{
  for(const text of ['Three connected capabilities. One practical approach.','Turning ideas into useful digital experiences.','Making information useful for decisions.','Helping people learn by doing.','I develop websites, digital platforms and practical technology solutions','I organise, analyse and visualise data','I create practical learning experiences']) expect(section).toContain(text);
  expect(section.match(/class="capability-editorial reveal"/g)).toHaveLength(3);
 });
 it('uses working existing destinations and an authentic project image',()=>{
  for(const name of ['projects','data-analytics','education']) {expect(section).toContain(`href="/${name}.html"`);expect(existsSync(`${name}.html`)).toBe(true);}
  expect(existsSync('public/images/projects/empyrean.png')).toBe(true); expect(section).not.toContain('heading-emoji');
 });
});
