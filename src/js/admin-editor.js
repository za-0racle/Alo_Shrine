const el = (tag, text) => { const n = document.createElement(tag); if (text != null) n.textContent = text; return n; };
const input = (name, value = '', type = 'text') => { const n = document.createElement('input'); n.name = name; n.type = type; n.value = value ?? ''; return n; };
function field(form, label, control) { const wrap = el('label', label); wrap.className = 'field'; wrap.append(control); form.append(wrap); return control; }
export async function openEditor(client, panel, post, back) {
  if (post?.content_json != null) { panel.replaceChildren(el('h3', 'Article cannot be edited yet'), el('p', 'This article contains structured content that the Markdown editor cannot safely import. Its content has been preserved.'), action('Back', back)); return; }
  const db = client.schema('alo_site'); panel.replaceChildren(el('h3', post ? 'Edit article' : 'New article'), el('p', 'Loading editor…'));
  const [categories, tags, links, media, profile] = await Promise.all([
    db.from('categories').select('id,name').order('sort_order'), db.from('tags').select('id,name').order('name'),
    post ? db.from('post_tags').select('tag_id').eq('post_id', post.id) : Promise.resolve({ data: [], error: null }),
    db.from('media').select('id,alt_text,file_name').order('created_at', { ascending: false }).limit(100),
    db.from('admin_profiles').select('id').maybeSingle(),
  ]);
  if ([categories, tags, links, media, profile].some(result => result.error) || !profile.data) { panel.replaceChildren(el('p', 'Editor unavailable. Check your administrator permissions.'), action('Back', back)); return; }
  const form = el('form'); form.className = 'form admin-editor';
  const title = field(form, 'Title', input('title', post?.title)); title.required = true; title.maxLength = 200;
  const slug = field(form, 'URL slug', input('slug', post?.slug)); slug.required = true; slug.pattern = '[a-z0-9]+(?:-[a-z0-9]+)*'; slug.maxLength = 120;
  if (!post) title.addEventListener('input', () => { if (!slug.dataset.edited) slug.value = title.value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); });
  slug.addEventListener('input', () => { slug.dataset.edited = 'true'; });
  const excerpt = field(form, 'Excerpt', el('textarea')); excerpt.value = post?.excerpt || ''; excerpt.maxLength = 500;
  const category = field(form, 'Category', el('select')); category.append(new Option('Choose a category', '')); for (const c of categories.data) category.append(new Option(c.name, c.id)); category.value = post?.category_id || '';
  const tagSelect = field(form, 'Tags (select multiple)', el('select')); tagSelect.multiple = true; const selected = new Set(links.data.map(link => String(link.tag_id))); for (const tag of tags.data) { const option = new Option(tag.name, tag.id); option.selected = selected.has(String(tag.id)); tagSelect.append(option); }
  const cover = field(form, 'Cover image', el('select')); cover.append(new Option('No cover', '')); for (const item of media.data) cover.append(new Option(item.alt_text || item.file_name || `Media ${item.id}`, item.id)); cover.value = post?.cover_media_id || '';
  const body = el('textarea'); body.rows = 18; body.value = post?.body || ''; body.required = true;
  const tools = el('div'); tools.className = 'admin-actions';
  for (const [label, before, after] of [['Bold', '**', '**'], ['Italic', '*', '*'], ['Heading', '## ', ''], ['Quote', '> ', ''], ['Link', '[', '](https://)'], ['Image', '![description](https://', ')'], ['Code', '\n```\n', '\n```\n'], ['List', '- ', '']]) {
    const b = action(label, () => { const start = body.selectionStart, end = body.selectionEnd; body.setRangeText(before + body.value.slice(start, end) + after, start, end, 'end'); body.focus(); }); tools.append(b);
  }
  form.append(el('p', 'Article content uses Markdown. HTML and scripts are not allowed.'), tools); field(form, 'Content', body);
  const status = field(form, 'Status', el('select')); for (const s of ['draft', 'published', 'archived']) status.append(new Option(s, s)); status.value = post?.status || 'draft';
  const date = field(form, 'Publication date and time (required for published articles)', input('published_at', post?.published_at ? new Date(new Date(post.published_at).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '', 'datetime-local'));
  const featured = input('featured', '', 'checkbox'); featured.checked = !!post?.featured; field(form, 'Featured', featured);
  const seoTitle = field(form, 'SEO title', input('seo_title', post?.seo_title || '')); seoTitle.maxLength = 120;
  const seoDescription = field(form, 'SEO description', el('textarea')); seoDescription.value = post?.seo_description || ''; seoDescription.maxLength = 300;
  const notice = el('p'); notice.setAttribute('role', 'status'); const save = el('button', 'Save article'); save.className = 'button'; save.type = 'submit';
  form.append(save, action('Preview text', () => { const preview = el('pre', body.value); preview.className = 'admin-preview'; notice.replaceChildren(preview); }), action('Cancel', back), notice);
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (status.value === 'published' && !date.value) { notice.textContent = 'Select a publication date.'; return; }
    save.disabled = true; notice.textContent = 'Saving…';
    const cat = categories.data.find(c => String(c.id) === category.value);
    const payload = { title: title.value.trim(), slug: slug.value.trim(), excerpt: excerpt.value.trim(), body: body.value, content_json: null, category_id: category.value ? Number(category.value) : null, category: cat?.name || 'Article', cover_media_id: cover.value ? Number(cover.value) : null, status: status.value, published_at: date.value ? new Date(date.value).toISOString() : null, featured: featured.checked, seo_title: seoTitle.value.trim() || null, seo_description: seoDescription.value.trim() || null, reading_time: Math.max(1, Math.ceil(body.value.trim().split(/\s+/).length / 200)), author_id: post?.author_id || profile.data.id };
    const result = post ? await db.from('posts').update(payload).eq('id', post.id).select('id').single() : await db.from('posts').insert(payload).select('id').single();
    if (result.error) { notice.textContent = 'Unable to save the article. Check the slug and try again.'; save.disabled = false; return; }
    const id = result.data.id, selectedTags = [...tagSelect.selectedOptions].map(option => Number(option.value));
    const oldTags = links.data.map(link => Number(link.tag_id));
    const toAdd = selectedTags.filter(tag => !oldTags.includes(tag));
    const toRemove = oldTags.filter(tag => !selectedTags.includes(tag));
    const added = toAdd.length ? await db.from('post_tags').insert(toAdd.map(tag_id => ({ post_id: id, tag_id }))) : { error: null };
    const removed = !added.error && toRemove.length ? await db.from('post_tags').delete().eq('post_id', id).in('tag_id', toRemove) : { error: null };
    if (added.error || removed.error) { notice.textContent = 'Article saved, but tags could not be fully updated. Open it again to retry.'; save.disabled = false; return; }
    back();
  });
  panel.replaceChildren(el('h3', post ? 'Edit article' : 'New article'), form);
}
function action(label, callback) { const b = el('button', label); b.type = 'button'; b.className = 'button button-secondary button-small'; b.addEventListener('click', callback); return b; }
