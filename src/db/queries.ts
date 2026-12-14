import type { Category, Post, ImportantLink } from '../types';

export async function getCategories(db: D1Database): Promise<Category[]> {
  const r = await db.prepare(
    `SELECT id, name, slug, description, sort_order, is_active
     FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, name ASC`
  ).all<Category>();
  return r.results || [];
}

export async function getAllCategoriesAdmin(db: D1Database): Promise<Category[]> {
  const r = await db.prepare(
    `SELECT id, name, slug, description, sort_order, is_active
     FROM categories ORDER BY sort_order ASC, name ASC`
  ).all<Category>();
  return r.results || [];
}

export async function getCategoryBySlug(db: D1Database, slug: string) {
  return db.prepare(
    `SELECT id, name, slug, description FROM categories WHERE slug = ? AND is_active = 1 LIMIT 1`
  ).bind(slug).first<{ id: number; name: string; slug: string; description: string | null }>();
}

export async function listPublishedPosts(
  db: D1Database,
  opts: { categoryId?: number; limit?: number; offset?: number }
): Promise<Post[]> {
  const limit = opts.limit ?? 20;
  const offset = opts.offset ?? 0;
  const where: string[] = [`p.status = 'published'`];
  const binds: any[] = [];
  if (opts.categoryId) {
    where.push('p.category_id = ?');
    binds.push(opts.categoryId);
  }
  const sql = `
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM posts p LEFT JOIN categories c ON c.id = p.category_id
    WHERE ${where.join(' AND ')}
    ORDER BY p.published_at DESC, p.id DESC
    LIMIT ? OFFSET ?`;
  binds.push(limit, offset);
  const r = await db.prepare(sql).bind(...binds).all<Post>();
  return r.results || [];
}

export async function countPublishedPosts(
  db: D1Database,
  categoryId?: number
): Promise<number> {
  const sql = categoryId
    ? `SELECT COUNT(*) as c FROM posts WHERE status='published' AND category_id=?`
    : `SELECT COUNT(*) as c FROM posts WHERE status='published'`;
  const row = categoryId
    ? await db.prepare(sql).bind(categoryId).first<{ c: number }>()
    : await db.prepare(sql).first<{ c: number }>();
  return row?.c ?? 0;
}

export async function getPostBySlug(db: D1Database, slug: string): Promise<Post | null> {
  const row = await db.prepare(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM posts p LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.slug = ? AND p.status = 'published' LIMIT 1`
  ).bind(slug).first<Post>();
  return row || null;
}

export async function getPostByIdAdmin(db: D1Database, id: number): Promise<Post | null> {
  const row = await db.prepare(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM posts p LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.id = ? LIMIT 1`
  ).bind(id).first<Post>();
  return row || null;
}

export async function getImportantLinks(db: D1Database, postId: number): Promise<ImportantLink[]> {
  const r = await db.prepare(
    `SELECT * FROM important_links WHERE post_id = ? ORDER BY display_order ASC, id ASC`
  ).bind(postId).all<ImportantLink>();
  return r.results || [];
}

export async function getSetting(db: D1Database, key: string): Promise<string | null> {
  const row = await db.prepare(`SELECT value FROM website_settings WHERE key = ? LIMIT 1`)
    .bind(key)
    .first<{ value: string }>();
  return row?.value ?? null;
}

export async function getSettings(db: D1Database): Promise<Record<string, string>> {
  const r = await db.prepare(`SELECT key, value FROM website_settings`).all<{ key: string; value: string }>();
  const out: Record<string, string> = {};
  for (const row of r.results || []) out[row.key] = row.value;
  return out;
}

export async function searchPosts(
  db: D1Database,
  q: string,
  opts: { limit?: number; offset?: number } = {}
): Promise<{ posts: Post[]; total: number }> {
  const limit = opts.limit ?? 20;
  const offset = opts.offset ?? 0;
  const like = `%${q.replace(/[%_]/g, '')}%`;
  const sql = `
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM posts p LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.status='published'
      AND (p.title LIKE ? OR p.organization_name LIKE ? OR p.seo_keywords LIKE ?)
    ORDER BY p.published_at DESC LIMIT ? OFFSET ?`;
  const r = await db.prepare(sql).bind(like, like, like, limit, offset).all<Post>();
  const countRow = await db.prepare(
    `SELECT COUNT(*) as c FROM posts WHERE status='published'
     AND (title LIKE ? OR organization_name LIKE ? OR seo_keywords LIKE ?)`
  ).bind(like, like, like).first<{ c: number }>();
  return { posts: r.results || [], total: countRow?.c ?? 0 };
}

export async function getStats(db: D1Database) {
  const total = await db.prepare(`SELECT COUNT(*) as c FROM posts`).first<{ c: number }>();
  const published = await db.prepare(`SELECT COUNT(*) as c FROM posts WHERE status='published'`).first<{ c: number }>();
  const draft = await db.prepare(`SELECT COUNT(*) as c FROM posts WHERE status='draft'`).first<{ c: number }>();
  const scheduled = await db.prepare(`SELECT COUNT(*) as c FROM posts WHERE status='scheduled'`).first<{ c: number }>();
  const categories = await db.prepare(`SELECT COUNT(*) as c FROM categories`).first<{ c: number }>();
  return {
    total: total?.c ?? 0,
    published: published?.c ?? 0,
    draft: draft?.c ?? 0,
    scheduled: scheduled?.c ?? 0,
    categories: categories?.c ?? 0
  };
}
