import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { experiences, organizations, journeyProjects } from '../src/data/journey.js';
const html = readFileSync('about.html', 'utf8');
const journey = html.split('id="my-journey"')[1].split('id="beyond-myself"')[0];
describe('Phase 4 professional journey', () => {
  it('retains the chapter identity and concise approved introduction', () => {
    for (const text of ['Technology is the thread.', 'Explore the experiences, people, projects and opportunities that have shaped my journey.', 'Driven by curiosity. Grounded in engineering. Inspired by possibilities.']) expect(journey).toContain(text);
  });
  it('contains verified experiences and preserves existing technical information', () => {
    expect(journey.match(/data-journey-stage/g)).toHaveLength(experiences.filter(e => e.published && e.verified).length);
    for (const value of ['Computer Engineering', 'JCIN LAUTECH', 'Kings House Learning Centre', 'Python', 'Power BI', 'Excel', 'SQL', 'networking', 'robotics', 'IoT', 'solar', 'inverter']) expect(journey).toContain(value);
    expect(journey).toContain('href="/skills.html"');
  });
  it('keeps milestone activation separate from chapter navigation and supports reduced motion', () => {
    expect(journey).not.toContain('story-chapter-link');
    const js = readFileSync('src/js/main.js', 'utf8');
    const css = readFileSync('src/css/components.css', 'utf8');
    expect(js).toContain('data-journey-stage'); expect(js).toContain('is-complete');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(html).toContain('id="what-drives-me"'); expect(html).toContain('id="beyond-myself"');
  });
  it('provides filters, disclosures and uniquely identified published experiences', () => {
    expect(new Set(experiences.map(e => e.id)).size).toBe(experiences.length);
    for (const item of experiences.filter(e => e.published && e.verified)) expect(journey).toContain(item.title);
    expect(journey).toContain('data-journey-filter="All"');
    expect(journey).toContain('<details>');
    expect(organizations.every(org => org.relationship)).toBe(true);
    expect(journeyProjects.every(project => project.image && project.alt)).toBe(true);
  });
});
