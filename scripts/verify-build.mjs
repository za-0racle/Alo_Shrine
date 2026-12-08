import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const pages = ['index', 'about', 'experience', 'skills', 'projects', 'oracle-tek', 'education', 'data-analytics', 'writing', 'blog', 'review', 'admin', 'contact', '404'];
for (const page of pages) readFileSync(join('dist', `${page}.html`));
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
if (!vercel.rewrites.some(route => route.source === '/my-story' && route.destination === '/about.html')) throw new Error('Missing /my-story rewrite.');
if (!vercel.redirects.some(route => route.source === '/about.html' && route.destination === '/my-story' && route.permanent)) throw new Error('Missing permanent legacy My Story redirect.');
for (const legacy of ['/about', '/about/']) if (!vercel.redirects.some(route => route.source === legacy && route.destination === '/my-story' && route.permanent)) throw new Error(`Missing permanent ${legacy} redirect.`);
const storyHtml = readFileSync(join('dist', 'about.html'), 'utf8');
if (!storyHtml.includes('<link rel="canonical" href="https://aloshrine.ink/my-story"')) throw new Error('Built My Story canonical URL is incorrect.');
if (!storyHtml.includes('My Story — Khaleed O. Adedokun')) throw new Error('Built My Story title is incorrect.');
const sitemap = readFileSync(join('dist', 'sitemap.xml'), 'utf8');
if (!sitemap.includes('https://aloshrine.ink/my-story') || sitemap.includes('https://aloshrine.ink/about.html')) throw new Error('Built sitemap does not use the canonical My Story URL.');
const sensitive = ['DATABASE_URL', 'DATABASE_URL_UNPOOLED', 'ADMIN_USER_ID', 'SUPABASE_SECRET_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'TURNSTILE_SECRET_KEY', 'UPSTASH_REDIS_REST_TOKEN', 'REVIEW_RATE_LIMIT_SALT'].map(key => process.env[key]).filter(value => value && value.length >= 8);
function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (/\.(?:html|js|css|json|map)$/.test(entry.name)) {
      const content = readFileSync(path, 'utf8');
      if (sensitive.some(value => content.includes(value))) throw new Error(`Sensitive environment value found in ${path}`);
    }
  }
}
walk('dist');
console.log(`Verified ${pages.length} page entries, My Story route metadata and Vercel routing configuration, and checked built text assets for configured sensitive values.`);
