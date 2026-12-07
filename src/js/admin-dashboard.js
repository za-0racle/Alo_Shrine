const sections = {
  posts: { title: 'Blog posts', columns: 'id,title,slug,excerpt,body,content_json,category_id,cover_media_id,status,published_at,featured,seo_title,seo_description,author_id', label: row => `${row.title} · ${row.status}` },
  categories: { title: 'Categories', columns: 'id,name,slug,description,sort_order', label: row => `${row.name} · ${row.slug}` },
  tags: { title: 'Tags', columns: 'id,name,slug', label: row => `${row.name} · ${row.slug}` },
  reviews: { title: 'Reviews', columns: 'id,reviewer_name,email,body,rating,status,featured,submitted_at,avatar_path', label: row => `${row.reviewer_name} · ${row.rating}/5 · ${row.status}` },
  media: { title: 'Media library', columns: 'id,url,alt_text,file_name,bucket_name,storage_path,file_size,width,height', label: row => row.file_name || row.alt_text || 'Untitled image' },
  messages: { title: 'Messages', columns: 'id,name,email,service,message,created_at,read_at', label: row => `${row.name} · ${row.service}` },
  audit_logs: { title: 'Audit logs', columns: 'id,action,entity_type,entity_id,created_at', label: row => `${row.action} · ${row.entity_type} · ${row.created_at}` },
  admin_profiles: { title: 'My profile', columns: 'id,display_name,created_at', label: row => row.display_name },
};
const el = (tag, text, className) => { const node = document.createElement(tag); if (text != null) node.textContent = text; if (className) node.className = className; return node; };

export async function renderDashboard(client, target) {
  const db = client.schema('alo_site');
  const nav = el('nav', null, 'admin-nav'); nav.setAttribute('aria-label', 'Dashboard sections');
  const panel = el('section', null, 'admin-panel');
  const shell = el('div', null, 'admin-shell'); shell.append(nav, panel); target.replaceChildren(shell);
  let generation = 0;
  function button(label, action) { const b = el('button', label, 'button button-secondary button-small'); b.type = 'button'; b.addEventListener('click', action); return b; }
  const active = () => !target.closest('[hidden]') && target.contains(shell);
  async function overview() {
    const current = ++generation;
    panel.replaceChildren(el('h3', 'Overview'), el('p', 'Loading dashboard…'));
    const queries = [
      ['Articles', 'posts'], ['Published', 'posts', ['status', 'published']], ['Drafts', 'posts', ['status', 'draft']],
      ['Archived', 'posts', ['status', 'archived']], ['Reviews', 'reviews'], ['Pending reviews', 'reviews', ['status', 'pending']],
      ['Approved reviews', 'reviews', ['status', 'approved']], ['Messages', 'messages'], ['Unread messages', 'messages', ['read_at', null]], ['Media', 'media'],
    ];
    const results = await Promise.all(queries.map(async ([label, table, filter]) => {
      let q = db.from(table).select('id', { count: 'exact', head: true });
      if (filter) q = filter[1] === null ? q.is(filter[0], null) : q.eq(...filter);
      const { count, error } = await q; if (error) throw error; return [label, count];
    })).catch(() => null);
    if (!active() || current !== generation) return;
    if (!results) { panel.replaceChildren(el('h3', 'Overview'), el('p', 'Dashboard data is unavailable. Confirm the alo_site schema is exposed in Supabase API settings and that your account is an administrator.')); return; }
    const grid = el('div', null, 'admin-stats');
    for (const [label, count] of results) { const item = el('div', null, 'admin-stat'); item.append(el('strong', String(count)), el('span', label)); grid.append(item); }
    const quick = el('div', null, 'admin-actions'); quick.append(button('New article', async () => { const { openEditor } = await import('./admin-editor.js'); await openEditor(client, panel, null, () => list('posts')); }), button('Moderate reviews', () => list('reviews', 0, { status: 'pending' })));
    panel.replaceChildren(el('h3', 'Overview'), grid, quick, el('p', 'Loading recent activity…'));
    const [posts, reviews, audit] = await Promise.all([
      db.from('posts').select('title,status').order('updated_at', { ascending: false }).limit(5),
      db.from('reviews').select('reviewer_name,rating').eq('status', 'pending').order('submitted_at', { ascending: false }).limit(5),
      db.from('audit_logs').select('action,entity_type,created_at').order('created_at', { ascending: false }).limit(5),
    ]);
    if (!active() || current !== generation) return;
    panel.lastElementChild.remove();
    for (const [heading, result, format] of [['Recent articles', posts, r => `${r.title} · ${r.status}`], ['Pending reviews', reviews, r => `${r.reviewer_name} · ${r.rating}/5`], ['Recent activity', audit, r => `${r.action} · ${r.entity_type} · ${new Date(r.created_at).toLocaleDateString()}`]]) {
      const section = el('section', null, 'admin-record'); section.append(el('h4', heading));
      if (result.error) section.append(el('p', 'Unable to load.'));
      else if (!result.data.length) section.append(el('p', 'Nothing to show yet.'));
      else for (const row of result.data) section.append(el('p', format(row)));
      panel.append(section);
    }
  }
  async function list(key, page = 0, filters = {}) {
    const current = ++generation, config = sections[key];
    panel.replaceChildren(el('h3', config.title), el('p', 'Loading…'));
    let query = db.from(key).select(config.columns);
    if (key === 'reviews') {
      if (['pending', 'approved', 'rejected'].includes(filters.status)) query = query.eq('status', filters.status);
      if (/^[1-5]$/.test(filters.rating || '')) query = query.eq('rating', Number(filters.rating));
      if (filters.search) query = query.ilike('reviewer_name', `%${filters.search.replace(/[%_\\]/g, '\\$&')}%`);
      query = query.order('submitted_at', { ascending: false }).range(page * 20, page * 20 + 20);
    } else if (key === 'posts') {
      if (['draft', 'published', 'archived'].includes(filters.status)) query = query.eq('status', filters.status);
      if (filters.search) query = query.ilike('title', `%${filters.search.replace(/[%_\\]/g, '\\$&')}%`);
      if (/^[1-9]\d*$/.test(filters.category || '')) query = query.eq('category_id', Number(filters.category));
      query = query.order('updated_at', { ascending: filters.sort === 'oldest' }).range(page * 20, page * 20 + 20);
    } else if (key === 'media') {
      if (filters.search) query = query.ilike('file_name', `%${filters.search.replace(/[%_\\]/g, '\\$&')}%`);
      query = query.order('created_at', { ascending: false }).range(page * 20, page * 20 + 20);
    } else if (key === 'messages') {
      if (filters.search) query = query.ilike('name', `%${filters.search.replace(/[%_\\]/g, '\\$&')}%`);
      query = query.order('created_at', { ascending: filters.sort === 'oldest' }).range(page * 20, page * 20 + 20);
    } else query = query.limit(100);
    const { data, error } = await query;
    if (!active() || current !== generation) return;
    if (error) { panel.replaceChildren(el('h3', config.title), el('p', 'Unable to load this section. Check administrator access and API schema settings.')); return; }
    panel.replaceChildren(el('h3', config.title));
    if (key === 'reviews') {
      const search = document.createElement('input'); search.placeholder = 'Reviewer name'; search.value = filters.search || ''; search.maxLength = 100;
      const statusFilter = document.createElement('select'); for (const v of ['', 'pending', 'approved', 'rejected']) statusFilter.append(new Option(v || 'All statuses', v)); statusFilter.value = filters.status || '';
      const ratingFilter = document.createElement('select'); for (const v of ['', '1', '2', '3', '4', '5']) ratingFilter.append(new Option(v ? `${v} stars` : 'All ratings', v)); ratingFilter.value = filters.rating || '';
      const controls = el('div', null, 'blog-filters'); controls.append(search, statusFilter, ratingFilter, button('Filter', () => list(key, 0, { search: search.value.trim(), status: statusFilter.value, rating: ratingFilter.value }))); panel.append(controls);
    }
    if (key === 'posts') {
      panel.append(button('New article', async () => { const { openEditor } = await import('./admin-editor.js'); await openEditor(client, panel, null, () => list('posts')); }));
      const search = document.createElement('input'); search.placeholder = 'Search titles'; search.value = filters.search || ''; search.maxLength = 100;
      const status = document.createElement('select'); for (const v of ['', 'draft', 'published', 'archived']) status.append(new Option(v || 'All statuses', v)); status.value = filters.status || '';
      const category = document.createElement('select'); category.append(new Option('All categories', ''));
      const categoryResult = await db.from('categories').select('id,name').order('sort_order');
      if (!active() || current !== generation) return;
      if (!categoryResult.error) for (const item of categoryResult.data) category.append(new Option(item.name, item.id));
      category.value = filters.category || '';
      const sort = document.createElement('select'); sort.append(new Option('Recently updated', 'newest'), new Option('Oldest updated', 'oldest')); sort.value = filters.sort || 'newest';
      const controls = el('div', null, 'blog-filters'); controls.append(search, status, category, sort, button('Filter', () => list(key, 0, { search: search.value.trim(), status: status.value, category: category.value, sort: sort.value }))); panel.append(controls);
    }
    if (key === 'media') {
      const search = document.createElement('input'); search.placeholder = 'Search file names'; search.value = filters.search || ''; search.maxLength = 100;
      const filterControls = el('div', null, 'blog-filters'); filterControls.append(search, button('Search', () => list(key, 0, { search: search.value.trim() }))); panel.append(filterControls);
      const picker = document.createElement('input'); picker.type = 'file'; picker.accept = 'image/jpeg,image/png,image/webp,image/gif,image/avif';
      picker.addEventListener('change', async () => {
        const file = picker.files[0]; if (!file) return;
        if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(file.type) || file.size > 10 * 1024 * 1024) { alert('Choose a supported image under 10 MB.'); picker.value = ''; return; }
        picker.disabled = true; const progress = el('p', 'Uploading image…'); panel.append(progress);
        const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' }[file.type];
        const path = `media/${crypto.randomUUID()}.${ext}`;
        const uploaded = await client.storage.from('site-media').upload(path, file, { contentType: file.type, upsert: false });
        if (uploaded.error) { progress.textContent = 'Upload failed.'; picker.disabled = false; return; }
        const url = client.storage.from('site-media').getPublicUrl(path).data.publicUrl;
        let width = null, height = null; try { const bitmap = await createImageBitmap(file); width = bitmap.width; height = bitmap.height; bitmap.close(); } catch {}
        const result = await db.from('media').insert({ url, file_name: file.name, bucket_name: 'site-media', storage_path: path, file_size: file.size, mime_type: file.type, alt_text: '', width, height });
        if (result.error) { const cleanup = await client.storage.from('site-media').remove([path]); progress.textContent = cleanup.error ? 'Could not save media information or clean up the upload; inspect storage.' : 'Could not save media information.'; picker.disabled = false; } else list(key);
      });
      panel.append(el('p', 'Upload public images only. Maximum 10 MB.'), picker);
    }
    if (key === 'messages') {
      const search = document.createElement('input'); search.placeholder = 'Search sender names'; search.value = filters.search || ''; search.maxLength = 100;
      const sort = document.createElement('select'); sort.append(new Option('Newest first', 'newest'), new Option('Oldest first', 'oldest')); sort.value = filters.sort || 'newest';
      const controls = el('div', null, 'blog-filters'); controls.append(search, sort, button('Search', () => list(key, 0, { search: search.value.trim(), sort: sort.value }))); panel.append(controls);
    }
    if (key === 'categories' || key === 'tags') panel.append(button(`Add ${key === 'tags' ? 'tag' : 'category'}`, async () => {
      const name = prompt('Name:')?.trim(); if (!name) return;
      const slug = prompt('URL slug:', name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))?.trim();
      if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) { alert('Enter a valid lowercase slug.'); return; }
      const result = await db.from(key).insert({ name, slug }); if (result.error) alert('Unable to add the record.'); else list(key);
    }));
    if (!data.length) { panel.append(el('p', 'No records yet.')); return; }
    for (const row of ['reviews', 'posts', 'media', 'messages'].includes(key) ? data.slice(0, 20) : data) {
      const item = el('article', null, 'admin-record'); item.append(el('strong', config.label(row)));
      if (row.body) item.append(el('p', row.body));
      if (row.message) item.append(el('p', row.message));
      if (row.email) item.append(el('p', row.email));
      if (key === 'posts') {
        const actions = el('div', null, 'admin-actions');
        actions.append(button('Edit', async () => { const { openEditor } = await import('./admin-editor.js'); await openEditor(client, panel, row, () => list('posts')); }));
        actions.append(button('Archive', async event => { if (!confirm('Archive this article?')) return; event.currentTarget.disabled = true; const result = await db.from('posts').update({ status: 'archived' }).eq('id', row.id); if (result.error) { event.currentTarget.disabled = false; panel.append(el('p', 'Unable to archive the article.')); } else list(key); }));
        actions.append(button('Delete', async event => { if (!confirm('Permanently delete this article?')) return; event.currentTarget.disabled = true; const result = await db.from('posts').delete().eq('id', row.id); if (result.error) { event.currentTarget.disabled = false; panel.append(el('p', 'Unable to delete the article.')); } else list(key); }));
        item.append(actions);
      }
      if (key === 'categories' || key === 'tags') {
        const actions = el('div', null, 'admin-actions');
        actions.append(button('Edit', async () => {
          const name = prompt('Name:', row.name)?.trim(); if (!name) return;
          const slug = prompt('URL slug:', row.slug)?.trim(); if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) { alert('Enter a valid lowercase slug.'); return; }
          const updates = { name, slug };
          if (key === 'categories') { const order = prompt('Sort order:', String(row.sort_order)); if (order === null) return; if (!/^-?\d+$/.test(order)) { alert('Enter a whole number.'); return; } updates.sort_order = Number(order); }
          const result = await db.from(key).update(updates).eq('id', row.id); if (result.error) alert('Unable to update the record.'); else list(key);
        }));
        actions.append(button('Delete', async () => {
          const reference = key === 'categories' ? ['posts', 'category_id'] : ['post_tags', 'tag_id'];
          const check = await db.from(reference[0]).select(reference[1], { count: 'exact', head: true }).eq(reference[1], row.id);
          if (check.error || check.count !== 0) { alert('This item is in use or its references could not be checked. Remove its assignments first.'); return; }
          if (!confirm(`Permanently delete ${row.name}?`)) return;
          const result = await db.from(key).delete().eq('id', row.id); if (result.error) alert('Unable to delete the record.'); else list(key);
        })); item.append(actions);
      }
      if (key === 'messages') {
        const actions = el('div', null, 'admin-actions');
        if (!row.read_at) actions.append(button('Mark as read', async event => { event.currentTarget.disabled = true; const result = await db.from('messages').update({ read_at: new Date().toISOString() }).eq('id', row.id); if (result.error) { event.currentTarget.disabled = false; alert('Unable to update the message.'); } else list(key); }));
        const reply = el('a', 'Reply by email', 'button button-secondary button-small'); reply.href = `mailto:${encodeURIComponent(row.email)}?subject=${encodeURIComponent('Re: ' + row.service)}`; actions.append(reply);
        actions.append(button('Delete', async event => { if (!confirm('Permanently delete this message?')) return; event.currentTarget.disabled = true; const result = await db.from('messages').delete().eq('id', row.id); if (result.error) { event.currentTarget.disabled = false; alert('Unable to delete the message.'); } else list(key); }));
        item.append(actions);
      }
      if (key === 'media') {
        if (/^https:\/\//.test(row.url || '')) { const img = el('img'); img.src = row.url; img.alt = row.alt_text || ''; img.loading = 'lazy'; img.className = 'admin-media-preview'; item.append(img); }
        item.append(el('p', `${row.file_size ? `${Math.ceil(row.file_size / 1024)} KB` : 'Size unavailable'}${row.width && row.height ? ` · ${row.width} × ${row.height}` : ''}`));
        const actions = el('div', null, 'admin-actions');
        actions.append(button('Edit alt text', async () => { const alt = prompt('Alternative text:', row.alt_text || ''); if (alt === null) return; const result = await db.from('media').update({ alt_text: alt }).eq('id', row.id); if (result.error) alert('Unable to update alt text.'); else list(key); }));
        actions.append(button('Copy URL', async () => { try { await navigator.clipboard.writeText(row.url); alert('URL copied.'); } catch { alert('Could not copy the URL.'); } }));
        actions.append(button('Delete', async () => {
          const refs = await db.from('posts').select('id', { count: 'exact', head: true }).eq('cover_media_id', row.id);
          if (refs.error || refs.count !== 0) { alert('This image is used as an article cover or references could not be checked.'); return; }
          const bodyRefs = await db.from('posts').select('id', { count: 'exact', head: true }).ilike('body', `%${row.url.replace(/[%_\\]/g, '\\$&')}%`);
          if (bodyRefs.error || bodyRefs.count !== 0) { alert('This image is used in article content or references could not be checked.'); return; }
          const legacy = await db.from('posts').select('id', { count: 'exact', head: true }).not('content_json', 'is', null);
          if (legacy.error || legacy.count !== 0) { alert('Deletion is unavailable while structured legacy article content exists.'); return; }
          if (!row.storage_path || row.bucket_name !== 'site-media') { alert('This media item has no managed storage path.'); return; }
          if (!confirm('Delete this image?')) return;
          const result = await db.from('media').delete().eq('id', row.id);
          if (result.error) { alert('Unable to delete the media record.'); return; }
          const removed = await client.storage.from('site-media').remove([row.storage_path]);
          if (removed.error) alert('The record was deleted, but the file could not be removed from storage.');
          list(key);
        })); item.append(actions);
      }
      if (key === 'reviews') {
        if (row.avatar_path && /^reviews\/[0-9a-f-]{36}\.webp$/.test(row.avatar_path)) {
          const img = el('img'); img.alt = 'Reviewer photo'; img.className = 'admin-media-preview';
          client.storage.from('review-avatars').createSignedUrl(row.avatar_path, 60).then(result => { if (!result.error && active()) { img.src = result.data.signedUrl; item.prepend(img); } });
        }
        const actions = el('div', null, 'admin-actions');
        for (const [label, updates] of [['Approve', { status: 'approved' }], ['Reject', { status: 'rejected' }], ['Pending', { status: 'pending' }], [row.featured ? 'Unfeature' : 'Feature', { featured: !row.featured }]]) {
          actions.append(button(label, async event => {
            const control = event.currentTarget; control.disabled = true;
            const { error: updateError } = await db.from('reviews').update(updates).eq('id', row.id);
            if (updateError) { control.disabled = false; panel.append(el('p', 'Update failed. Please try again.')); }
            else await list(key, page, filters);
          }));
        }
        actions.append(button('Delete', async event => {
          if (!confirm('Permanently delete this review and its photo?')) return;
          event.currentTarget.disabled = true;
          const { data } = await client.auth.getSession();
          try {
            const response = await fetch('/api/admin/review-delete', { method: 'POST', headers: { Authorization: `Bearer ${data.session?.access_token || ''}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: row.id }) });
            const result = await response.json(); if (!response.ok) throw new Error(result.error);
            if (!result.photoCleanup) alert('The review was deleted, but the photo could not be removed. Contact the site administrator.');
            list(key, page, filters);
          } catch { event.currentTarget.disabled = false; alert('Unable to delete the review. Check that photo cleanup is configured.'); }
        }));
        item.append(actions);
      }
      panel.append(item);
    }
    if (['reviews', 'posts', 'media', 'messages'].includes(key)) { const pager = el('div', null, 'admin-actions'); if (page > 0) pager.append(button('Previous', () => list(key, page - 1, filters))); if (data.length > 20) pager.append(button('Next', () => list(key, page + 1, filters))); panel.append(pager); }
  }
  nav.append(button('Overview', overview));
  for (const [key, section] of Object.entries(sections)) nav.append(button(section.title, () => list(key)));
  await overview();
}
