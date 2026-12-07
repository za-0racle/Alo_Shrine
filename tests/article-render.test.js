import { describe, expect, it } from 'vitest';
import { renderArticle, escapeHtml } from '../api/_lib/article-render.js';
describe('article rendering', () => {
  it('renders Markdown while neutralizing executable markup and URLs', () => {
    const html = renderArticle('# Heading\n\n<script>alert(1)</script>\n\n[bad](javascript:alert(1))\n\n| A | B |\n|---|---|\n| 1 | 2 |');
    expect(html).toContain('<h1>Heading</h1>'); expect(html).toContain('<table>');
    expect(html).not.toContain('<script>'); expect(html).not.toContain('href="javascript:');
    expect(escapeHtml('<script>')).not.toContain('<script>');
  });
});
