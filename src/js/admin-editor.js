const el = (tag, text) => { const n = document.createElement(tag); if (text != null) n.textContent = text; return n; };
const input = (name, value = '', type = 'text') => { const n = document.createElement('input'); n.name = name; n.type = type; n.value = value ?? ''; return n; };
function field(form, label, control) { const wrap = el('label', label); wrap.className = 'field'; wrap.append(control); form.append(wrap); return control; }
export async function openEditor(client, panel, post, back) {
  if (post?.content_json != null && post.content_json.format !== 'tiptap-v1') { panel.replaceChildren(el('h3', 'Article cannot be edited yet'), el('p', 'This article contains an unsupported structured format. Its content has been preserved.'), action('Back', back)); return; }
  const db = client.schema('alo_site'); panel.replaceChildren(el('h3', post ? 'Edit article' : 'New article'), el('p', 'Loading editor…'));
  const [categories, tags, links, media, profile] = await Promise.all([
    db.from('categories').select('id,name').order('sort_order'), db.from('tags').select('id,name').order('name'),
    post ? db.from('post_tags').select('tag_id').eq('post_id', post.id) : Promise.resolve({ data: [], error: null }),
    db.from('media').select('id,alt_text,file_name,url').order('created_at', { ascending: false }).limit(100),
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
  let dirty = false;
  const markdownMode = !!post && post.content_json == null;
  const body = el('textarea'); body.rows = 18; body.value = post?.body || ''; body.required = markdownMode;
  const tools = el('div'); tools.className = 'admin-actions';
  for (const [label, before, after] of [['Bold', '**', '**'], ['Italic', '*', '*'], ['Heading', '## ', ''], ['Quote', '> ', ''], ['Link', '[', '](https://)'], ['Image', '![description](https://', ')'], ['Code', '\n```\n', '\n```\n'], ['List', '- ', '']]) {
    const b = action(label, () => { const start = body.selectionStart, end = body.selectionEnd; body.setRangeText(before + body.value.slice(start, end) + after, start, end, 'end'); body.focus(); }); tools.append(b);
  }
  let rich;
  if (markdownMode) { form.append(el('p', 'Existing Markdown is preserved in its original format.'), tools); field(form, 'Content', body); }
  else { rich = createRichEditor(client, db, media.data, post?.content_json?.doc, () => { dirty = true; }); form.append(el('p', 'Format your article below. Charts and references can be added as tables and text.'), rich.wrapper); }
  const status = field(form, 'Status', el('select')); for (const s of ['draft', 'published', 'archived']) status.append(new Option(s, s)); status.value = post?.status || 'draft';
  const date = field(form, 'Publication date and time (required for published articles)', input('published_at', post?.published_at ? new Date(new Date(post.published_at).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '', 'datetime-local'));
  const featured = input('featured', '', 'checkbox'); featured.checked = !!post?.featured; field(form, 'Featured', featured);
  const seoTitle = field(form, 'SEO title', input('seo_title', post?.seo_title || '')); seoTitle.maxLength = 120;
  const seoDescription = field(form, 'SEO description', el('textarea')); seoDescription.value = post?.seo_description || ''; seoDescription.maxLength = 300;
  const notice = el('p'); notice.setAttribute('role', 'status'); const save = el('button', 'Save article'); save.className = 'button'; save.type = 'submit';
  const unload = event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } };
  const navigation = event => { if (dirty && (event.target.closest('.admin-nav') || event.target.closest('#admin-logout'))) { if (!confirm('Discard unsaved article changes?')) { event.preventDefault(); event.stopImmediatePropagation(); } else cleanup(); } };
  const cleanup = () => { window.removeEventListener('beforeunload', unload); document.removeEventListener('click', navigation, true); rich?.editor.destroy(); };
  window.addEventListener('beforeunload', unload); document.addEventListener('click', navigation, true);
  form.addEventListener('input', () => { dirty = true; }); form.addEventListener('change', () => { dirty = true; });
  form.append(save, action('Preview', () => { const preview = el(markdownMode ? 'pre' : 'div'); preview.className = markdownMode ? 'admin-preview' : 'article-preview'; if (markdownMode) preview.textContent = body.value; else preview.innerHTML = rich.preview(); notice.replaceChildren(preview); }), action('Cancel', () => { if (dirty && !confirm('Discard unsaved article changes?')) return; cleanup(); back(); }), notice);
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (status.value === 'published' && !date.value) { notice.textContent = 'Select a publication date.'; return; }
    save.disabled = true; notice.textContent = 'Saving…';
    const cat = categories.data.find(c => String(c.id) === category.value);
    const content = markdownMode ? body.value : rich.editor.getText({ blockSeparator: '\n' });
    if (!content.trim()) { notice.textContent = 'Add article content.'; save.disabled = false; return; }
    const payload = { title: title.value.trim(), slug: slug.value.trim(), excerpt: excerpt.value.trim(), body: content, content_json: markdownMode ? null : { format: 'tiptap-v1', doc: rich.editor.getJSON() }, category_id: category.value ? Number(category.value) : null, category: cat?.name || 'Article', cover_media_id: cover.value ? Number(cover.value) : null, status: status.value, published_at: date.value ? new Date(date.value).toISOString() : null, featured: featured.checked, seo_title: seoTitle.value.trim() || null, seo_description: seoDescription.value.trim() || null, reading_time: Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 200)), author_id: post?.author_id || profile.data.id };
    const result = post ? await db.from('posts').update(payload).eq('id', post.id).select('id').single() : await db.from('posts').insert(payload).select('id').single();
    if (result.error) { notice.textContent = 'Unable to save the article. Check the slug and try again.'; save.disabled = false; return; }
    const id = result.data.id, selectedTags = [...tagSelect.selectedOptions].map(option => Number(option.value));
    const oldTags = links.data.map(link => Number(link.tag_id));
    const toAdd = selectedTags.filter(tag => !oldTags.includes(tag));
    const toRemove = oldTags.filter(tag => !selectedTags.includes(tag));
    const added = toAdd.length ? await db.from('post_tags').insert(toAdd.map(tag_id => ({ post_id: id, tag_id }))) : { error: null };
    const removed = !added.error && toRemove.length ? await db.from('post_tags').delete().eq('post_id', id).in('tag_id', toRemove) : { error: null };
    if (added.error || removed.error) { dirty = false; cleanup(); alert('Article saved, but tags could not be fully updated. Open the article again to retry.'); back(); return; }
    dirty = false; cleanup(); back();
  });
  panel.replaceChildren(el('h3', post ? 'Edit article' : 'New article'), form);
}
function action(label, callback) { const b = el('button', label); b.type = 'button'; b.className = 'button button-secondary button-small'; b.addEventListener('click', callback); return b; }
import { createRichEditor } from './rich-editor.js';
