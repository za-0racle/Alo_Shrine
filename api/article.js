import { supabaseClient } from './_lib/supabase.js';
import { postSlugSchema } from './_lib/validation.js';
import { escapeHtml as e, renderArticle } from './_lib/article-render.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=60');
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).end(); }
  const slug = req.query?.slug;
  if (!postSlugSchema.safeParse(slug).success) return res.status(404).send('Article not found.');
  try {
    const { data: post, error } = await supabaseClient().from('published_posts').select('slug,title,excerpt,body,category,published_at,seo_title,seo_description,reading_time,cover_image_url,cover_image_alt,author_name,tags').eq('slug', slug).maybeSingle();
    if (error) throw error;
    if (!post) return res.status(404).send('Article not found.');
    const canonical = `https://aloshrine.ink/blog/${slug}`;
    const title = post.seo_title || post.title, description = post.seo_description || post.excerpt || '';
    let cover = ''; try { const url = new URL(post.cover_image_url); if (url.protocol === 'https:') cover = url.href; } catch {}
    const structured = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description, datePublished: post.published_at, author: { '@type': 'Person', name: post.author_name || 'Khaleed O. Adedokun' }, mainEntityOfPage: canonical, ...(cover ? { image: cover } : {}) }).replace(/</g, '\\u003c');
    const content = renderArticle(post.body);
    const tags = (post.tags || []).map(tag => `<span>${e(tag.name)}</span>`).join(' ');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)} | Alo Shrine</title><meta name="description" content="${e(description)}"><link rel="canonical" href="${e(canonical)}"><meta property="og:type" content="article"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:url" content="${e(canonical)}">${cover ? `<meta property="og:image" content="${e(cover)}">` : ''}<script type="application/ld+json">${structured}</script><style>body{margin:0;background:#111417;color:#f1ede4;font:18px/1.75 system-ui,sans-serif}header,main,footer{max-width:780px;margin:auto;padding:1.5rem}a{color:#d2aa62}h1,h2,h3{font-family:Manrope,system-ui;line-height:1.2}h1{font-size:clamp(2.3rem,6vw,4.5rem)}img{max-width:100%;height:auto;border-radius:12px}pre{overflow:auto;background:#20252a;padding:1rem}table{display:block;overflow:auto;border-collapse:collapse}td,th{border:1px solid #777;padding:.5rem}blockquote{border-left:3px solid #a9792b;padding-left:1rem;color:#c5c4bd}.meta{color:#c1b7a5}.tags span{margin-right:.8rem}</style></head><body><header><a href="/blog.html">← Back to blog</a></header><main><article><p class="meta">${e(post.category)} · ${e(post.author_name || 'Khaleed O. Adedokun')} · ${e(new Date(post.published_at).toLocaleDateString('en-GB'))}${post.reading_time ? ` · ${e(post.reading_time)} min read` : ''}</p><h1>${e(post.title)}</h1><p>${e(post.excerpt)}</p>${cover ? `<img src="${e(cover)}" alt="${e(post.cover_image_alt || '')}">` : ''}<div>${content}</div><p class="tags">${tags}</p></article><p><a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}" rel="noopener noreferrer">Share on LinkedIn</a> · <a href="https://wa.me/?text=${encodeURIComponent(canonical)}" rel="noopener noreferrer">Share on WhatsApp</a></p></main><footer><a href="/">Alo Shrine</a></footer></body></html>`);
  } catch { res.setHeader('Cache-Control', 'no-store'); return res.status(503).send('Article temporarily unavailable.'); }
}
