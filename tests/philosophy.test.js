import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const html=readFileSync('about.html','utf8');
const section=html.split('class="section philosophy-section"')[1].split('id="my-journey"')[0];
describe('Phase 5 personal philosophy',()=>{
 it('contains the approved philosophy once, as readable text',()=>{
  for(const text of ['The meaning behind the message.', 'Three expressions that define how I approach problems, possibilities and people.', 'iBuild.', 'iInnovate.', 'iEducate.', 'Create useful things.', 'Explore better ways.', 'Make learning practical.', 'From intention to implementation.', 'From curiosity to improvement.', 'From knowledge to empowerment.']) expect(section).toContain(text);
  expect(html.match(/id="philosophy-title"/g)).toHaveLength(1);
 });
 it('provides three progressively enhanced controls and reduced-motion support',()=>{
  for(const state of ['build','innovate','educate']) expect(section).toContain(`data-philosophy-state="${state}"`);
  expect(section).toContain('data-philosophy-controls hidden');
  expect(readFileSync('src/css/components.css','utf8')).toContain('.philosophy-art,.philosophy-art * { animation:none');
  expect(readFileSync('src/js/main.js','utf8')).toContain("canvas.dataset.state = state");
 });
});
