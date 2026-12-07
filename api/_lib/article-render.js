import MarkdownIt from 'markdown-it';
import sanitizeHtml from 'sanitize-html';
import { generateHTML } from '@tiptap/html';
import { getSchema } from '@tiptap/core';
import { editorExtensions } from '../../src/js/editor-extensions.js';
const markdown = new MarkdownIt({ html: false, linkify: true, breaks: false });
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export function renderArticle(body, structured = null) {
  let source = markdown.render(body || '');
  if (structured?.format === 'tiptap-v1') {
    if (JSON.stringify(structured).length > 1000000 || structured.doc?.type !== 'doc') throw new Error('Invalid article document');
    const doc = getSchema(editorExtensions).nodeFromJSON(structured.doc);
    doc.check();
    source = generateHTML(structured.doc, editorExtensions);
  }
  return sanitizeHtml(source, {
    allowedTags: ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'em', 'u', 's', 'blockquote', 'ul', 'ol', 'li', 'a', 'img', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'pre', 'code', 'hr', 'br'],
    allowedAttributes: { a: ['href', 'title'], img: ['src', 'alt', 'title'], figure: ['data-chart'], p: ['style'], h1: ['style'], h2: ['style'], h3: ['style'], h4: ['style'], h5: ['style'], h6: ['style'], th: ['colspan', 'rowspan'], td: ['colspan', 'rowspan'] },
    allowedStyles: { '*': { 'text-align': [/^(?:left|right|center|justify)$/] } },
    allowedSchemes: ['http', 'https', 'mailto'], allowProtocolRelative: false,
  });
}
