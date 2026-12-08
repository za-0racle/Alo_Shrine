import { describe, it, expect } from 'vitest';
import { collectJourneyPhotos, renderJourneyPhotos } from '../src/data/journey-media.js';
const photo = { src: '/images/journey/example.webp', alt: 'A workshop', caption: 'Workshop', width: 800, height: 600, approved: true };
const exp = { id: 'one', title: 'Workshop', published: true, verified: true };
describe('journey photograph support', () => {
  it('omits the memory wall when no approved photos are available', () => {
    expect(collectJourneyPhotos([exp])).toEqual([]);
    expect(renderJourneyPhotos([])).toBe('');
  });
  it('accepts one or multiple existing approved photos, linked to their experience', () => {
    const photos = collectJourneyPhotos([{ ...exp, photos: [photo, {...photo, src: '/images/journey/second.jpg'}] }], () => true);
    expect(photos).toHaveLength(2);
    expect(photos[0].experienceId).toBe('one');
    expect(renderJourneyPhotos(photos).match(/data-journey-photo/g)).toHaveLength(2);
    expect(renderJourneyPhotos(photos)).toContain('loading="lazy"');
  });
  it('excludes missing, invalid, unapproved or unverified photos', () => {
    expect(collectJourneyPhotos([{ ...exp, photos: [photo] }], () => false)).toHaveLength(0);
    expect(collectJourneyPhotos([{ ...exp, verified: false, photos: [photo] }])).toHaveLength(0);
    expect(collectJourneyPhotos([{ ...exp, photos: [{...photo, src: '/images/../private.png'}, {...photo, approved: false}, {...photo, alt: ''}] }])).toHaveLength(0);
  });
  it('escapes captions and keeps the original file available without JavaScript', () => {
    const html = renderJourneyPhotos(collectJourneyPhotos([{ ...exp, photos: [{...photo, caption: '<script>'}] }]));
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('href="/images/journey/example.webp"');
  });
});
