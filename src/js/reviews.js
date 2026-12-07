function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
}

function card(review) {
  const article = element('article', `testimonial-card${review.featured ? ' testimonial-featured' : ''}`);
  const quote = element('span', 'testimonial-quote', '“');
  quote.setAttribute('aria-hidden', 'true');
  const stars = element('div', 'testimonial-stars', '★'.repeat(Math.max(0, Math.min(5, Number(review.rating) || 0))));
  stars.setAttribute('aria-label', `${review.rating} out of 5 stars`);
  const body = element('p', 'testimonial-body', review.body);
  if ((review.body || '').length > 320) {
    body.textContent = review.body.slice(0, 320) + '…';
    const expand = element('button', 'text-link', 'Read full review');
    expand.type = 'button'; expand.setAttribute('aria-expanded', 'false');
    expand.addEventListener('click', () => {
      const expanded = expand.getAttribute('aria-expanded') === 'true';
      body.textContent = expanded ? review.body.slice(0, 320) + '…' : review.body;
      expand.textContent = expanded ? 'Read full review' : 'Show less';
      expand.setAttribute('aria-expanded', String(!expanded));
    });
    article.append(quote, stars, body, expand);
  }
  const person = element('div', 'testimonial-person');
  const initials = (review.reviewer_name || '').trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const avatar = element('span', 'testimonial-avatar', initials || '?');
  avatar.setAttribute('aria-hidden', 'true');
  if (review.has_avatar && /^[1-9]\d*$/.test(String(review.id))) {
    const photo = document.createElement('img');
    photo.alt = ''; photo.loading = 'lazy'; photo.src = `/api/review-avatar?id=${encodeURIComponent(review.id)}`;
    photo.addEventListener('load', () => avatar.replaceChildren(photo));
  }
  const details = element('div');
  details.append(element('strong', '', review.reviewer_name), element('p', '', [review.designation, review.organization, review.relationship].filter(Boolean).join(' · ')));
  person.append(avatar, details);
  if (!article.contains(body)) article.append(quote, stars, body);
  if (review.featured) article.append(element('span', 'eyebrow', 'Featured review'));
  article.append(person);
  return article;
}

for (const container of document.querySelectorAll('[data-reviews]')) {
  let page = 1;
  const grid = element('div', 'testimonial-grid');
  const status = element('p', 'review-status', 'Loading reviews…');
  status.setAttribute('role', 'status');
  const more = element('button', 'button button-secondary', 'Load more');
  more.type = 'button'; more.hidden = true;
  const controls = element('div', 'testimonial-controls');
  for (const [label, direction] of [['Previous reviews', -1], ['Next reviews', 1]]) {
    const control = element('button', 'button button-secondary button-small', direction < 0 ? '←' : '→');
    control.type = 'button'; control.setAttribute('aria-label', label);
    control.addEventListener('click', () => grid.scrollBy({ left: direction * grid.clientWidth * .8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }));
    controls.append(control);
  }
  container.replaceChildren(grid, status, controls, more);
  async function load() {
    more.disabled = true;
    status.textContent = 'Loading reviews…';
    try {
      const response = await fetch(`/api/reviews?page=${page}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Unavailable');
      const result = await response.json();
      for (const review of result.reviews) grid.append(card(review));
      status.textContent = grid.children.length ? '' : 'No reviews yet. Check back soon or share your experience.';
      more.hidden = !container.hasAttribute('data-paginated') || !result.hasMore;
      page++;
    } catch {
      status.textContent = 'Reviews are temporarily unavailable. Please try again later.';
      if (page > 1) more.hidden = false;
    } finally { more.disabled = false; }
  }
  more.addEventListener('click', load);
  load();
}
