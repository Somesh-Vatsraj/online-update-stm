import { Hono } from 'hono';
import type { Env, AppVariables, Post } from '../types';
import { getSession } from '../auth/session';
import { csrfGuard } from '../auth/csrf';
import { sanitizeHtml, parsePositiveInt } from '../utils/validate';
import { slugify, ensureUniqueSlug } from '../utils/slug';
import { getPostByIdAdmin, getImportantLinks } from '../db/queries';

export const adminPostsRouter = new Hono<{ Bindings: Env; Variables: AppVariables }>();

adminPostsRouter.use('*', async (c, next) => {
  const s = await getSession(c);
  if (!s) return c.json({ error: 'Unauthorized' }, 401);
  c.set('admin', s);
  await next();
});
adminPostsRouter.use('*', csrfGuard);

adminPostsRouter.get('/', async (c) => {
  const page = parsePositiveInt(c.req.query('page'), 1, 1000);
  const limit = parsePositiveInt(c.req.query('limit'), 20, 100);
  const status = c.req.query('status');
  const categoryId = c.req.query('category');
  const q = (c.req.query('q') || '').trim();
  const where: string[] = ['1=1'];
  const binds: any[] = [];
  if (status && ['draft', 'published', 'scheduled'].includes(status)) {
    where.push('p.status = ?');
    binds.push(status);
  }
  if (categoryId && Number(categoryId)) {
    where.push('p.category_id = ?');
    binds.push(Number(categoryId));
  }
  if (q) {
    where.push('(p.title LIKE ? OR p.organization_name LIKE ?)');
    binds.push(`%${q}%`, `%${q}%`);
  }
  const offset = (page - 1) * limit;
  const sql = `SELECT p.*, c.name AS category_name
    FROM posts p LEFT JOIN categories c ON c.id = p.category_id
    WHERE ${where.join(' AND ')} ORDER BY p.id DESC LIMIT ? OFFSET ?`;
  const list = await c.env.DB.prepare(sql).bind(...binds, limit, offset).all<Post>();
  const countRow = await c.env.DB.prepare(
    `SELECT COUNT(*) as c FROM posts p WHERE ${where.join(' AND ')}`
  ).bind(...binds).first<{ c: number }>();
  return c.json({
    posts: list.results || [],
    total: countRow?.c ?? 0,
    page,
    limit
  });
});

adminPostsRouter.get('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const post = await getPostByIdAdmin(c.env.DB, id);
  if (!post) return c.json({ error: 'Not found' }, 404);
  const links = await getImportantLinks(c.env.DB, id);
  return c.json({ post, links });
});

function pickPostFields(body: any) {
  return {
    title: String(body.title || '').trim(),
    slug: String(body.slug || '').trim(),
    category_id: Number(body.category_id) || 0,
    short_description: body.short_description || null,
    featured_image: body.featured_image || null,
    image_file_id: body.image_file_id || null,
    organization_name: body.organization_name || null,
    notification_number: body.notification_number || null,
    important_dates: body.important_dates || null,
    application_start_date: body.application_start_date || null,
    last_date: body.last_date || null,
    fee_details: body.fee_details || null,
    age_limit: body.age_limit || null,
    total_vacancies: body.total_vacancies || null,
    qualification: body.qualification || null,
    selection_process: body.selection_process || null,
    salary_details: body.salary_details || null,
    full_content: sanitizeHtml(String(body.full_content || '')),
    seo_title: body.seo_title || null,
    seo_description: body.seo_description || null,
    seo_keywords: body.seo_keywords || null,
    status: ['draft', 'published', 'scheduled'].includes(body.status) ? body.status : 'draft',
    is_featured: body.is_featured ? 1 : 0,
    is_breaking: body.is_breaking ? 1 : 0,
    published_at: body.published_at || null
  };
}

async function replaceLinks(db: D1Database, postId: number, links: any[]) {
  await db.prepare(`DELETE FROM important_links WHERE post_id = ?`).bind(postId).run();
  for (let i = 0; i < links.length; i++) {
    const l = links[i];
    if (!l.title || !l.url) continue;
    await db.prepare(
      `INSERT INTO important_links (post_id, title, url, link_type, display_order, open_new_tab)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(postId, String(l.title), String(l.url), l.link_type || null, i, l.open_new_tab ? 1 : 0).run();
  }
}

adminPostsRouter.post('/', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const p = pickPostFields(body);
  if (!p.title || !p.category_id) return c.json({ error: 'Title and category required' }, 400);
  const baseSlug = slugify(p.slug || p.title);
  p.slug = await ensureUniqueSlug(c.env.DB, baseSlug);

  const res = await c.env.DB.prepare(
    `INSERT INTO posts (title, slug, category_id, short_description, featured_image, image_file_id,
      organization_name, notification_number, important_dates, application_start_date, last_date,
      fee_details, age_limit, total_vacancies, qualification, selection_process, salary_details,
      full_content, seo_title, seo_description, seo_keywords, status, is_featured, is_breaking,
      published_at, updated_at, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`
  ).bind(
    p.title, p.slug, p.category_id, p.short_description, p.featured_image, p.image_file_id,
    p.organization_name, p.notification_number, p.important_dates, p.application_start_date, p.last_date,
    p.fee_details, p.age_limit, p.total_vacancies, p.qualification, p.selection_process, p.salary_details,
    p.full_content, p.seo_title, p.seo_description, p.seo_keywords, p.status, p.is_featured, p.is_breaking,
    p.published_at
  ).run();

  const id = res.meta.last_row_id as number;
  if (Array.isArray(body.links)) await replaceLinks(c.env.DB, id, body.links);
  return c.json({ ok: true, id });
});

adminPostsRouter.put('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const existing = await getPostByIdAdmin(c.env.DB, id);
  if (!existing) return c.json({ error: 'Not found' }, 404);
  const body = await c.req.json().catch(() => ({}));
  const p = pickPostFields(body);
  if (!p.title || !p.category_id) return c.json({ error: 'Title and category required' }, 400);
  const baseSlug = slugify(p.slug || p.title);
  p.slug = await ensureUniqueSlug(c.env.DB, baseSlug, id);

  await c.env.DB.prepare(
    `UPDATE posts SET title=?, slug=?, category_id=?, short_description=?, featured_image=?, image_file_id=?,
      organization_name=?, notification_number=?, important_dates=?, application_start_date=?, last_date=?,
      fee_details=?, age_limit=?, total_vacancies=?, qualification=?, selection_process=?, salary_details=?,
      full_content=?, seo_title=?, seo_description=?, seo_keywords=?, status=?, is_featured=?, is_breaking=?,
      published_at=?, updated_at=CURRENT_TIMESTAMP
     WHERE id=?`
  ).bind(
    p.title, p.slug, p.category_id, p.short_description, p.featured_image, p.image_file_id,
    p.organization_name, p.notification_number, p.important_dates, p.application_start_date, p.last_date,
    p.fee_details, p.age_limit, p.total_vacancies, p.qualification, p.selection_process, p.salary_details,
    p.full_content, p.seo_title, p.seo_description, p.seo_keywords, p.status, p.is_featured, p.is_breaking,
    p.published_at, id
  ).run();

  if (Array.isArray(body.links)) await replaceLinks(c.env.DB, id, body.links);
  return c.json({ ok: true });
});

adminPostsRouter.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  await c.env.DB.prepare(`DELETE FROM posts WHERE id = ?`).bind(id).run();
  return c.json({ ok: true });
});
