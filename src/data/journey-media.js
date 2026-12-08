const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Only explicitly approved photos from published experiences are presented.
export function collectJourneyPhotos(experiences, exists = () => true) {
  return experiences.filter(x => x.published === true && x.verified === true).flatMap(experience =>
    (Array.isArray(experience.photos) ? experience.photos : []).filter(photo =>
      photo && photo.approved === true && typeof photo.src === 'string' &&
      /^\/(?:images\/)?[^?#]+\.(?:jpe?g|png|webp|avif)$/i.test(photo.src) &&
      !photo.src.includes('..') && typeof photo.alt === 'string' && photo.alt.trim() &&
      Number.isInteger(photo.width) && photo.width > 0 && Number.isInteger(photo.height) && photo.height > 0 && exists(photo.src)
    ).map(photo => ({ ...photo, experienceId: experience.id, experienceTitle: experience.title }))
  );
}

export function renderJourneyPhotos(photos) {
  if (!photos.length) return '';
  const tiles = photos.map(photo => `<figure><a href="${esc(photo.src)}" data-journey-photo data-caption="${esc(photo.caption || photo.alt)}" data-experience="${esc(photo.experienceTitle)}" data-date="${esc(photo.date || '')}" data-location="${esc(photo.location || '')}"><img src="${esc(photo.src)}" alt="${esc(photo.alt)}" width="${photo.width}" height="${photo.height}" loading="lazy" decoding="async"></a><figcaption>${esc(photo.caption || photo.alt)}</figcaption></figure>`).join('');
  return `<section class="journey-memory" aria-labelledby="journey-memory-title"><span class="eyebrow">Moments along the way</span><h3 id="journey-memory-title">A journey in pictures.</h3><div class="journey-memory-grid">${tiles}</div></section>`;
}
