import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { experiences } from '../src/data/journey.js';
const html = readFileSync('about.html', 'utf8');
describe('journey documentary refinements', () => {
  it('orders dated records by confirmed start and places undated themes last', () => {
    const ids = [...html.matchAll(/data-experience-id="([^"]+)"/g)].map(x => x[1]);
    const list = ids.map(id => experiences.find(x => x.id === id));
    expect(list.every(Boolean)).toBe(true);
    expect(list.map(x => x.start || '9999')).toEqual([...list.map(x => x.start || '9999')].sort());
    expect(ids.indexOf('goshen')).toBeLessThan(ids.indexOf('jci-leadership'));
  });
  it('shows Goshen, separates ongoing status and removes erroneous punctuation', () => {
    expect(html).toContain('Goshen Royal College');
    expect(html).toContain('journey-status">Ongoing');
    expect(readFileSync('src/css/components.css','utf8')).not.toContain('? CURRENT STAGE');
    expect(html).toContain('journey-connection-nodes');
  });
});
