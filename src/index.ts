import { Hono } from 'hono';
import type { Env, AppVariables, Post } from './types';
import { publicRouter } from './api/public';
import { adminAuthRouter } from './api/admin-auth';
import { adminPostsRouter } from './api/admin-posts';
import { adminCategoriesRouter } from './api/admin-categories';
import { adminLinksRouter } from './api/admin-links';
import { adminMediaRouter } from './api/admin-media';
import { adminSettingsRouter, adminStatsRouter } from './api/admin-settings';
import { imagekitAuthRouter } from './api/imagekit-auth';
import {
  getCategories, getCategoryBySlug, listPublishedPosts, countPublishedPosts,
  getPostBySlug, getImportantLinks, getSettings, searchPosts
} from './db/queries';
import { paginate } from './db/pagination';
import { parsePositiveInt } from './utils/validate';
import { renderHome } from './render/home';
import { renderCategory } from './render/category';
import { renderPost } from './render/post';
import { renderSearch } from './render/search';
import { renderLayout } from './render/layout';

type App = { Bindings: Env; Variables: AppVariables };
const app = new Hono<App>();

// ---- API ----
app.route('/api/public', publicRouter);
app.route('/api/admin', adminAuthRouter);
app.route('/api/admin/posts', adminPostsRouter);
app.route('/api/admin/categories', adminCategoriesRouter);
app.route('/api/admin/links', adminLinksRouter);
app.route('/api/admin/media', adminMediaRouter);
app.route('/api/admin/settings', adminSettingsRouter);
app.route('/api/admin/stats', adminStatsRouter);
app.route('/api/admin/imagekit', imagekitAuthRouter);

// ---- Public pages ----
app.get('/', async (c) => {
  const [categories, settings] = await Promise.all([
    getCategories(c.env.DB), getSettings(c.env.DB)
  ]);
  const latestPosts = await listPublishedPosts(c.env.DB, { limit: 12 });
  const breakingPosts = latestPosts.slice(0, 3);
  return c.html(renderHome({ categories, settings, latestPosts, breakingPosts }));
});

app.get('/category/:slug', async (c) => {
  const slug = c.req.param('slug');
  const category = await getCategoryBySlug(c.env.DB, slug);
  if (!category) return c.notFound();
  const page = parsePositiveInt(c.req.query('page'), 1, 9999);
  const limit = 12;
  const [categories, settings, total] = await Promise.all([
    getCategories(c.env.DB),
    getSettings(c.env.DB),
    countPublishedPosts(c.env.DB, category.id)
  ]);
  const info = paginate(page, limit, total);
  const posts = await listPublishedPosts(c.env.DB, {
    categoryId: category.id, limit, offset: (info.page - 1) * limit
  });
  return c.html(renderCategory({
    categories, settings, category, posts, page: info.page, totalPages: info.totalPages
  }));
});

app.get('/post/:slug', async (c) => {
  const slug = c.req.param('slug');
  const post = await getPostBySlug(c.env.DB, slug);
  if (!post) return c.notFound();
  const [categories, settings, links] = await Promise.all([
    getCategories(c.env.DB), getSettings(c.env.DB), getImportantLinks(c.env.DB, post.id)
  ]);
  const related = await listPublishedPosts(c.env.DB, { categoryId: post.category_id, limit: 5 });
  return c.html(renderPost({
    categories, settings, post, links,
    related: related.filter((r) => r.id !== post.id).slice(0, 5)
  }));
});

app.get('/search', async (c) => {
  const q = (c.req.query('q') || '').trim();
  const page = parsePositiveInt(c.req.query('page'), 1, 9999);
  const limit = 12;
  const [categories, settings] = await Promise.all([
    getCategories(c.env.DB), getSettings(c.env.DB)
  ]);
  const { posts, total } = q
    ? await searchPosts(c.env.DB, q, { limit, offset: (page - 1) * limit })
    : { posts: [], total: 0 };
  const info = paginate(page, limit, total);
  return c.html(renderSearch({
    categories, settings, q, posts, page: info.page, totalPages: info.totalPages, total
  }));
});

// Simple static informational pages
const simplePages: Record<string, { title: string; body: string }> = {
  '/about': { title: 'About Us', body: '<p>Online Update STM is a dedicated portal providing the latest government jobs, Sarkari Result, admit card, answer key, admission, scholarship, syllabus and university updates from trusted sources.</p>' },
  '/contact': { title: 'Contact Us', body: '<p>For queries, suggestions or corrections, please contact us at the email listed in the footer.</p>' },
  '/privacy-policy': { title: 'Privacy Policy', body: '<p>We do not collect personal data from visitors. Cookies used are only for essential site functionality. Any information voluntarily shared via contact email is used solely to respond to your query.</p>' },
  '/disclaimer': { title: 'Disclaimer', body: '<p>The information published on Online Update STM is for informational purposes only. We are not affiliated with any government organisation. Always verify details from official sources before applying.</p>' },
  '/terms': { title: 'Terms &amp; Conditions', body: '<p>By using this website you agree to use the content for personal, non-commercial purposes. Reproduction without permission is prohibited.</p>' }
};

for (const [path, cfg] of Object.entries(simplePages)) {
  app.get(path, async (c) => {
    const [categories, settings] = await Promise.all([
      getCategories(c.env.DB), getSettings(c.env.DB)
    ]);
    const body = `<h1 class="page-title">${cfg.title}</h1><div class="rich">${cfg.body}</div>`;
    return c.html(renderLayout({
      head: '', categories, settings, body,
      canonical: `https://onlineupdatestm.com${path}`
    }));
  });
}

// sitemap
app.get('/sitemap.xml', async (c) => {
  const posts = await c.env.DB.prepare(
    `SELECT slug, updated_at, published_at FROM posts WHERE status='published' ORDER BY id DESC LIMIT 5000`
  ).all<{ slug: string; updated_at: string; published_at: string }>();
  const cats = await getCategories(c.env.DB);
  const base = 'https://onlineupdatestm.com';
  const urls = [
    `<url><loc>${base}/</loc><changefreq>hourly</changefreq><priority>1.0</priority></url>`,
    ...cats.map((c) => `<url><loc>${base}/category/${c.slug}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`),
    ...(posts.results || []).map(
      (p) =>
        `<url><loc>${base}/post/${p.slug}</loc><lastmod>${(p.updated_at || p.published_at || '').slice(0, 10)}</lastmod><priority>0.7</priority></url>`
    )
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
  return c.body(xml, 200, { 'Content-Type': 'application/xml; charset=utf-8' });
});

// Admin SPA entry
app.get('/admin', async (c) => {
  const url = new URL(c.req.url);
  url.pathname = '/admin/index.html';
  return c.env.ASSETS.fetch(new Request(url.toString(), c.req.raw));
});

// Static asset fallback
app.get('*', async (c) => c.env.ASSETS.fetch(c.req.raw));

// ---- Cron: publish scheduled posts ----
async function handleScheduled(env: Env) {
  await env.DB.prepare(
    `UPDATE posts SET status='published', updated_at=CURRENT_TIMESTAMP
     WHERE status='scheduled' AND published_at IS NOT NULL AND published_at <= CURRENT_TIMESTAMP`
  ).run();
  await env.DB.prepare(
    `UPDATE scheduled_posts SET processed=1
     WHERE processed=0 AND publish_at <= CURRENT_TIMESTAMP`
  ).run();
}

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledEvent, env: Env, _ctx: ExecutionContext) {
    await handleScheduled(env);
  }
};
