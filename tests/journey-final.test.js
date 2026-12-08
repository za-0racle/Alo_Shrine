import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { journeyProjects, organizations } from '../src/data/journey.js';
const html = readFileSync('about.html','utf8').split('id="my-journey"')[1].split('id="beyond-myself"')[0];
describe('final journey refinement', () => {
 it('integrates identities and retains all organization data', () => {
  expect(html).not.toContain('journey-organizations'); expect(html).toContain('journey-scene-identity');
  expect(html).toContain('/images/organizations/lautech.png'); expect(organizations.find(o => o.id === 'goshen')).toBeTruthy();
 });
 it('features only the requested two projects without deleting Solofan', () => {
  expect(html).toContain('journey-project-empyrean'); expect(html).toContain('journey-project-vendra');
  expect(html).not.toContain('journey-project-solofan'); expect(journeyProjects.find(p => p.id === 'solofan')).toBeTruthy();
 });
 it('contains the requested closing, connector and continuation link without malformed symbols', () => {
  for(const x of ['The story is still being written.', 'iBuild.', 'iInnovate.', 'iEducate.', 'Technology is my discipline.', 'Problem-solving is my approach.', 'Impact is my purpose.', 'href="#beyond-myself"', 'journey-connection-lines']) expect(html).toContain(x);
  expect(html).not.toContain('�'); expect(html).not.toContain('Visit website ?');
 });
});
