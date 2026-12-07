const form = document.querySelector('#blog-filters'), grid = document.querySelector('#blog-posts'), status = document.querySelector('#blog-status'), more = document.querySelector('#blog-more');
let page = 1, filters = new URLSearchParams(), generation = 0;
const el = (tag, text, className) => { const node = document.createElement(tag); if (text) node.textContent = text; if (className) node.className = className; return node; };
async function load(reset = false) {
  if (reset) { page = 1; grid.replaceChildren(); }
  const current = ++generation; more.disabled = true; status.textContent = 'Loading articles…';
  try {
    const params = new URLSearchParams(filters); params.set('page', page);
    const response = await fetch(`/api/editorial?${params}`, { cache: 'no-store' });
    if (!response.ok) throw new Error();
    const data = await response.json(); if (current !== generation) return;
    const select = form.elements.category, selected = select.value;
    select.replaceChildren(new Option('All categories', ''), ...data.categories.map(item => new Option(item.name, item.slug))); select.value = selected;
    for (const post of data.posts) {
      const card = el('article', '', `article-card${post.featured ? ' article-featured' : ''}`);
      if (post.cover_image_url) { try { const url = new URL(post.cover_image_url); if (url.protocol === 'https:') { const img = document.createElement('img'); img.src = url.href; img.alt = post.cover_image_alt || ''; img.loading = 'lazy'; card.append(img); } } catch {} }
      const meta = el('div', `${post.category || 'Article'} · ${new Date(post.published_at).toLocaleDateString('en-GB')} · ${post.author_name || 'Khaleed O. Adedokun'}${post.reading_time ? ` · ${post.reading_time} min read` : ''}`, 'article-meta');
      const link = el('a', post.title); link.href = `/blog/${encodeURIComponent(post.slug)}`; const heading = el('h3'); heading.append(link);
      card.append(meta, heading, el('p', post.excerpt)); grid.append(card);
    }
    status.textContent = grid.children.length ? '' : 'No articles match your filters yet.';
    more.hidden = !data.hasMore; page++;
  } catch { if (current === generation) status.textContent = 'Articles are temporarily unavailable. Please try again.'; }
  finally { if (current === generation) more.disabled = false; }
}
form.addEventListener('submit', event => { event.preventDefault(); filters = new URLSearchParams(new FormData(form)); load(true); });
more.addEventListener('click', () => load()); load();
