import { describe, expect, it } from 'vitest';
import { renderArticle, escapeHtml } from '../api/_lib/article-render.js';
describe('article rendering', () => {
  it('renders Markdown while neutralizing executable markup and URLs', () => {
    const html = renderArticle('# Heading\n\n<script>alert(1)</script>\n\n[bad](javascript:alert(1))\n\n| A | B |\n|---|---|\n| 1 | 2 |');
    expect(html).toContain('<h1>Heading</h1>'); expect(html).toContain('<table>');
    expect(html).not.toContain('<script>'); expect(html).not.toContain('href="javascript:');
    expect(escapeHtml('<script>')).not.toContain('<script>');
  });
  it('renders structured editor documents and rejects malformed nodes', () => {
    const doc = { format: 'tiptap-v1', doc: { type: 'doc', content: [{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Research' }] }, { type: 'paragraph', content: [{ type: 'text', text: 'Evidence', marks: [{ type: 'bold' }] }] }] } };
    const html = renderArticle('fallback', doc);
    expect(html).toContain('<h2>Research</h2>'); expect(html).toContain('<strong>Evidence</strong>');
    expect(() => renderArticle('', { format: 'tiptap-v1', doc: { type: 'doc', content: [{ type: 'script' }] } })).toThrow();
  });
  it('renders chart data as an accessible table and rejects invalid values', () => {
    const chart = { type: 'bar', title: 'Results', caption: '', source: '', xLabel: 'Year', yLabel: 'Value', data: [{ label: '2024', value: 8 }] };
    const structured = { format: 'tiptap-v1', doc: { type: 'doc', content: [{ type: 'researchChart', attrs: { chart } }] } };
    const html = renderArticle('', structured); expect(html).toContain('data-chart='); expect(html).toContain('<table>'); expect(html).toContain('2024');
    chart.data[0].value = -1; chart.type = 'pie'; expect(() => renderArticle('', structured)).toThrow();
  });
});
