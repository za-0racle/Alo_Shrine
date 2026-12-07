import { Editor } from '@tiptap/core';
import DOMPurify from 'dompurify';
import { editorExtensions } from './editor-extensions.js';
import { validateChart } from './chart-extension.js';

const node = (tag, text) => { const n = document.createElement(tag); if (text != null) n.textContent = text; return n; };
export function createRichEditor(client, db, media, content, onChange) {
  const wrapper = node('div'); wrapper.className = 'rich-editor';
  const toolbar = node('div'); toolbar.className = 'admin-actions rich-toolbar'; toolbar.setAttribute('role', 'toolbar'); toolbar.setAttribute('aria-label', 'Article formatting');
  const editing = node('div'); editing.className = 'rich-content'; editing.setAttribute('aria-label', 'Article content');
  wrapper.append(toolbar, editing);
  const editor = new Editor({ element: editing, extensions: editorExtensions, content: content || { type: 'doc', content: [{ type: 'paragraph' }] }, onUpdate: onChange });
  const add = (label, fn) => { const b = node('button', label); b.type = 'button'; b.className = 'button button-secondary button-small'; b.addEventListener('click', fn); toolbar.append(b); };
  for (const [label, cmd] of [
    ['Paragraph', c => c.setParagraph()], ['H2', c => c.toggleHeading({ level: 2 })], ['H3', c => c.toggleHeading({ level: 3 })],
    ['Bold', c => c.toggleBold()], ['Italic', c => c.toggleItalic()], ['Underline', c => c.toggleUnderline()], ['Strike', c => c.toggleStrike()],
    ['Bullets', c => c.toggleBulletList()], ['Numbers', c => c.toggleOrderedList()], ['Quote', c => c.toggleBlockquote()],
    ['Code block', c => c.toggleCodeBlock()], ['Divider', c => c.setHorizontalRule()], ['Undo', c => c.undo()], ['Redo', c => c.redo()],
    ['Left', c => c.setTextAlign('left')], ['Center', c => c.setTextAlign('center')], ['Right', c => c.setTextAlign('right')],
    ['Table', c => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true })], ['Add row', c => c.addRowAfter()], ['Add column', c => c.addColumnAfter()],
  ]) add(label, () => cmd(editor.chain().focus()).run());
  add('Link', () => { const url = prompt('Enter an https URL:'); if (!url) return; try { const parsed = new URL(url); if (!['http:', 'https:', 'mailto:'].includes(parsed.protocol)) throw new Error(); editor.chain().focus().extendMarkRange('link').setLink({ href: parsed.href }).run(); } catch { alert('Enter a valid http, https, or email link.'); } });
  add('Remove link', () => editor.chain().focus().unsetLink().run());
  add('Insert chart', () => {
    const dialog = node('dialog'); dialog.className = 'chart-dialog'; const form = node('form'); form.className = 'form';
    form.append(node('h3', 'Insert a chart'));
    const field = (label, input) => { const wrap = node('label', label); wrap.className = 'field'; wrap.append(input); form.append(wrap); return input; };
    const type = field('Type', node('select')); for (const v of ['bar', 'line', 'pie', 'scatter']) type.append(new Option(v, v));
    const title = field('Title', node('input')); title.required = true; title.maxLength = 200;
    const csv = field('Data: one label,value pair per line; scatter labels must be numeric', node('textarea')); csv.required = true; csv.rows = 6;
    const x = field('Horizontal axis label', node('input')), y = field('Vertical axis label', node('input'));
    const caption = field('Figure caption', node('input')), source = field('Data source', node('input'));
    const status = node('p'); status.setAttribute('role', 'status');
    const insert = node('button', 'Insert chart'); insert.className = 'button'; insert.type = 'submit';
    const cancel = node('button', 'Cancel'); cancel.type = 'button'; cancel.className = 'button button-secondary'; cancel.addEventListener('click', () => dialog.close());
    form.append(status, insert, cancel); dialog.append(form); document.body.append(dialog); dialog.addEventListener('close', () => dialog.remove());
    form.addEventListener('submit', event => {
      event.preventDefault();
      const data = csv.value.split(/\r?\n/).filter(line => line.trim()).map(line => { const split = line.lastIndexOf(','); return { label: line.slice(0, split).trim(), value: split < 0 || !line.slice(split + 1).trim() ? NaN : Number(line.slice(split + 1).trim()) }; });
      const chart = { type: type.value, title: title.value.trim(), data, xLabel: x.value.trim(), yLabel: y.value.trim(), caption: caption.value.trim(), source: source.value.trim() };
      try { validateChart(chart); editor.chain().focus().insertContent({ type: 'researchChart', attrs: { chart } }).run(); dialog.close(); }
      catch { status.textContent = 'Use up to 50 nonempty labels with numeric values. Pie values must be nonnegative; scatter labels must be numeric.'; }
    });
    dialog.showModal(); title.focus();
  });
  const select = node('select'); select.setAttribute('aria-label', 'Choose an image from the media library'); select.append(new Option('Choose an image', ''));
  function addMedia(item) { select.append(new Option(item.alt_text || item.file_name || 'Image', JSON.stringify({ url: item.url, alt: item.alt_text || '' }))); }
  for (const item of media) if (item.url?.startsWith('https://')) addMedia(item);
  toolbar.append(select);
  add('Insert image', () => { if (!select.value) return; const item = JSON.parse(select.value); editor.chain().focus().setImage({ src: item.url, alt: item.alt }).run(); });
  const upload = node('input'); upload.type = 'file'; upload.accept = 'image/jpeg,image/png,image/webp,image/gif,image/avif'; upload.setAttribute('aria-label', 'Upload image to media library');
  const status = node('p'); status.setAttribute('role', 'status'); wrapper.append(upload, status);
  upload.addEventListener('change', async () => {
    const file = upload.files[0]; if (!file) return;
    const types = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };
    if (!types[file.type] || file.size > 10 * 1024 * 1024) { status.textContent = 'Select a supported image under 10 MB.'; upload.value = ''; return; }
    upload.disabled = true; status.textContent = 'Uploading image…';
    const path = `media/${crypto.randomUUID()}.${types[file.type]}`;
    try {
      const result = await client.storage.from('site-media').upload(path, file, { contentType: file.type, upsert: false }); if (result.error) throw result.error;
      const url = client.storage.from('site-media').getPublicUrl(path).data.publicUrl;
      let width = null, height = null; try { const bitmap = await createImageBitmap(file); width = bitmap.width; height = bitmap.height; bitmap.close(); } catch {}
      const saved = await db.from('media').insert({ url, file_name: file.name, bucket_name: 'site-media', storage_path: path, file_size: file.size, mime_type: file.type, alt_text: '', width, height }).select('id,url,file_name,alt_text').single();
      if (saved.error) { const cleanup = await client.storage.from('site-media').remove([path]); if (cleanup.error) status.textContent = 'Upload could not be registered or cleaned up; inspect storage.'; else status.textContent = 'Upload could not be registered.'; return; }
      addMedia(saved.data); editor.chain().focus().setImage({ src: url, alt: '' }).run(); status.textContent = 'Image uploaded and inserted. Add alternative text in the media library.';
    } catch { status.textContent = 'Image upload failed.'; } finally { upload.disabled = false; upload.value = ''; }
  });
  return { wrapper, editor, preview: () => DOMPurify.sanitize(editor.getHTML(), { FORBID_TAGS: ['script', 'iframe', 'style', 'object', 'embed'], FORBID_ATTR: ['style'] }) };
}
