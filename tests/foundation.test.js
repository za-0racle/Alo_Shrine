import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { contactSchema, postSlugSchema } from '../api/_lib/validation.js';
import contact from '../api/contact.js';
const response = () => ({ setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
describe('validation and disabled contact', () => {
  it('validates contact input and slugs', () => {
    expect(contactSchema.safeParse({ name: 'A', email: 'a@example.com', service: 'Other', message: 'A sufficiently long message.' }).success).toBe(true);
    expect(contactSchema.safeParse({ email: 'invalid' }).success).toBe(false);
    expect(postSlugSchema.safeParse('valid-slug').success).toBe(true);
    expect(postSlugSchema.safeParse('../draft').success).toBe(false);
  });
  it('keeps contact disabled regardless of flags', async () => { const res = response(); await contact({ method: 'POST', body: {} }, res); expect(res.code).toBe(503); });
});
describe('Phase 1 identity and homepage alignment', () => {
  const index = readFileSync('index.html', 'utf8');
  it('updates the shared and homepage professional identity', () => {
    expect(readFileSync('src/data/profile.js', 'utf8')).toContain('identity: "IT Professional • Tech Educator"');
    expect(index).toContain('IT PROFESSIONAL &bull; DIGITAL SOLUTIONS SPECIALIST &bull; TECH EDUCATOR');
    expect(index).toContain("I'm Khaleed O. Adedokun—an IT Professional, Digital Solutions Specialist and Tech Educator");
  });
  it('preserves the hero brand tagline and homepage metadata', () => {
    expect(index).toContain('iBuild. iInnovate. iEducate.');
    expect(index).toContain('Khaleed O. Adedokun | IT Professional, Digital Solutions Specialist &amp; Tech Educator');
    expect(index).toContain('driving innovation and empowering people through technology education.');
  });
});
describe('Phase 2 About page introduction', () => {
  const about = readFileSync('about.html', 'utf8');
  it('contains the approved introduction and primary identity', () => {
    expect(about).toContain('Building solutions.');
    expect(about).toContain("I'm Khaleed O. Adedokun.");
    expect(about).toContain('IT Professional • Digital Solutions Specialist • Tech Educator');
    expect(about).toContain('iBuild. iInnovate. iEducate.');
  });
  it('contains the six supporting dimensions and working CTAs', () => {
    for (const dimension of ['Engineering', 'Technology', 'Innovation', 'Education', 'Entrepreneurship', 'Leadership']) {
      expect(about).toContain(`>${dimension}</span>`);
    }
    expect(about).toContain('href="/projects.html"');
    expect(about).toContain('href="/KHALEED%20ADEDOKUN%2024.pdf.pdf"');
  });
  it('uses the approved About metadata', () => {
    expect(about).toContain('My Story — Khaleed O. Adedokun');
    expect(about).toContain('committed to bridging the digital divide through technology, education and innovation.');
  });
  it('uses responsive heading lines instead of hard-coded About heading breaks', () => {
    expect(about).not.toMatch(/<h1>Building solutions.<br>/);
    expect(about).toContain('about-heading-line');
  });
});
describe('Phase 3 vision, mission and purpose', () => {
  const about = readFileSync('about.html', 'utf8');
  const components = readFileSync('src/css/components.css', 'utf8');
  const responsive = readFileSync('src/css/responsive.css', 'utf8');
  const animations = readFileSync('src/css/animations.css', 'utf8');
  it('places the approved section after the identity strip and before existing membership content', () => {
    const stripEnd = about.indexOf('</section>', about.indexOf('class="about-dimension-strip"'));
    const sectionStart = about.indexOf('class="section vision-mission-section"');
    const membership = about.indexOf('Service beyond the job title.');
    expect(sectionStart).toBeGreaterThan(stripEnd);
    expect(sectionStart).toBeLessThan(membership);
  });
  it('includes the approved vision, mission, four dimensions and purpose copy', () => {
    for (const text of [
      'Technology without barriers.',
      'Opportunities without limits.',
      'I believe technology should be an instrument of opportunity, inclusion and human advancement, rather than a barrier that separates people from possibilities.',
      'Bridging the digital divide through technology, education and innovation.',
      'A future where individuals, businesses and communities have access to the knowledge, skills and digital solutions they need to participate meaningfully in an increasingly technology-driven world.',
      'Transforming knowledge and ideas into practical opportunities.',
      'To develop accessible digital solutions, promote practical technology education, drive meaningful innovation and empower individuals and organisations with the skills and resources needed to thrive in the digital age.',
      'Bridging more than a technology gap.',
      'Making useful technology and digital solutions more accessible to individuals, businesses and communities.',
      'Promoting digital literacy, understanding and informed use of technology.',
      'Equipping people with practical skills to solve problems, create solutions and adapt to technological change.',
      'Creating pathways for innovation, entrepreneurship, employability and professional growth.',
      'Technology is not the destination.',
      'Human empowerment is.',
      'The true value of technology lies in its ability to improve lives, expand opportunities, strengthen communities and enable people to realise their potential.',
    ]) expect(about).toContain(text);
  });
  it('preserves primary brand pillars and existing About sections', () => {
    expect(about).toContain('iBuild. iInnovate. iEducate.');
    for (const text of ['Technology is the thread.', 'Engineering foundations.', 'Structured learning across networking, data and cloud.', 'The meaning behind the message.', 'I am interested in how technology can be built, understood and used.', 'Interested in working together?']) {
      expect(about).toContain(text);
    }
  });
  it('uses the existing reveal system and responsive reduced-motion support', () => {
    expect(about.match(/class="[^"]*\breveal\b/g)?.length).toBeGreaterThan(8);
    expect(components).toContain('.vision-card:hover');
    expect(components).toContain('.vision-purpose h3 span:last-child');
    expect(responsive).toContain('.vision-dimensions-grid');
    expect(animations).toContain('@media (prefers-reduced-motion: reduce)');
    expect(animations).toContain('.reveal {');
    expect(animations).toContain('opacity: 1;');
  });
});
describe('My Story architecture checkpoint', () => {
  const story = readFileSync('about.html', 'utf8');
  const routing = JSON.parse(readFileSync('vercel.json', 'utf8'));
  it('integrates existing content into available chapters without empty public chapters', () => {
    const chapterIds = ['who-i-am', 'what-drives-me', 'my-journey', 'beyond-myself', 'lifelong-learner', 'the-story-continues'];
    for (const id of chapterIds) expect(story).toContain(`id="${id}" data-story-chapter`);
    expect(story).not.toContain('id="impact"');
    expect(story.match(/The meaning behind the message\./g)).toHaveLength(1);
    expect(story.indexOf('id="what-drives-me"')).toBeLessThan(story.indexOf('id="my-journey"'));
    expect(story.indexOf('id="my-journey"')).toBeLessThan(story.indexOf('id="beyond-myself"'));
    expect(story).toContain('id="vision-mission-title"');
    expect(story).toContain('id="vision-purpose-title"');
  });
  it('provides native links for every available chapter and a hidden-until-ready progress bar', () => {
    const chapterLinks = [...story.matchAll(/class="story-chapter-link" href="#([^"]+)"/g)].map((match) => match[1]);
    const chapterIds = [...story.matchAll(/id="([^"]+)" data-story-chapter/g)].map((match) => match[1]);
    expect(chapterLinks).toEqual(chapterIds);
    expect(story).toContain('class="story-reading-progress" role="progressbar"');
    expect(story).toContain('aria-valuenow="0" hidden');
  });
  it('serves the new canonical route and permanently redirects the legacy URL', () => {
    expect(story).toContain('href="https://aloshrine.ink/my-story"');
    expect(story).toContain('property="og:url" content="https://aloshrine.ink/my-story"');
    expect(story).toContain('property="og:title" content="My Story — Khaleed O. Adedokun"');
    expect(story).toContain('name="twitter:title" content="My Story — Khaleed O. Adedokun"');
    expect(routing.rewrites).toContainEqual({ source: '/my-story', destination: '/about.html' });
    expect(routing.redirects).toContainEqual({ source: '/about.html', destination: '/my-story', permanent: true });
    expect(routing.redirects).toContainEqual({ source: '/about', destination: '/my-story', permanent: true });
    expect(routing.redirects).toContainEqual({ source: '/about/', destination: '/my-story', permanent: true });
    const seo = readFileSync('scripts/apply-seo.mjs', 'utf8');
    expect(seo).toContain('"/my-story"');
    expect(seo).toContain('`${domain}/my-story#about`');
    const sitemap = readFileSync('public/sitemap.xml', 'utf8');
    expect(sitemap).toContain('https://aloshrine.ink/my-story');
    expect(sitemap).not.toContain('https://aloshrine.ink/about.html');
  });
  it('keeps reveals visible without JavaScript and honors reduced motion', () => {
    const main = readFileSync('src/js/main.js', 'utf8');
    const animations = readFileSync('src/css/animations.css', 'utf8');
    expect(animations).toContain('html.js .reveal');
    expect(animations).toContain('html.js .reveal {');
    expect(main).toContain('document.documentElement.classList.add("js")');
    expect(main).toContain('ResizeObserver(scheduleStoryProgress)');
    expect(main).toContain('IntersectionObserver');
  });
});
describe('Supabase SQL policy boundaries', () => {
  const sql = readFileSync('supabase/migrations/20261206000000_alo_site.sql', 'utf8');
  it('prepares all application tables with RLS', () => {
    for (const name of ['admin_profiles','posts','categories','tags','post_tags','reviews','media','messages','audit_logs']) {
      expect(sql).toContain(`"${name}"`); expect(sql).toContain(`ALTER TABLE alo_site.${name} ENABLE ROW LEVEL SECURITY`);
    }
    expect(sql).toContain('REFERENCES auth.users(id) ON DELETE CASCADE');
  });
  it('limits public projections and protects review moderation and storage', () => {
    const reviewsView = sql.split('CREATE VIEW public.approved_reviews')[1].split(';')[0];
    expect(reviewsView).not.toMatch(/\bemail\b/i); expect(reviewsView).toContain("status = 'approved'");
    expect(sql).toContain("status = 'published' AND published_at <= now()");
    const reviewInsert = sql.split('INSERT INTO alo_site.reviews')[1].split(';')[0];
    expect(reviewInsert).not.toMatch(/moderated|featured|status/i);
    expect(sql).toContain("bucket_id = 'site-media' AND (SELECT public.is_site_admin())");
    expect(sql).not.toMatch(/(?:DROP|TRUNCATE)\s+(?:TABLE|SCHEMA)/i);
  });
});
