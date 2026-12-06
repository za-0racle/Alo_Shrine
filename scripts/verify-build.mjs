import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const pages = ['index', 'about', 'experience', 'skills', 'projects', 'oracle-tek', 'education', 'data-analytics', 'writing', 'blog', 'admin', 'contact', '404'];
for (const page of pages) readFileSync(join('dist', `${page}.html`));
const sensitive = ['DATABASE_URL', 'DATABASE_URL_UNPOOLED', 'ADMIN_USER_ID'].map(key => process.env[key]).filter(value => value && value.length >= 8);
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
console.log(`Verified ${pages.length} page entries and checked built text assets for configured sensitive values.`);
