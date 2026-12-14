import { Hono } from 'hono';
import type { Env, AppVariables } from '../types';
import { getSession } from '../auth/session';
import { csrfGuard } from '../auth/csrf';
import { slugify } from '../utils/slug';
import { getAllCategoriesAdmin } from '../db/queries';

export const adminCategoriesRouter = new Hono<{ Bindings: Env; Variables: AppVariables }>();

adminCategoriesRouter.use('*', async (c, next) => {
  const s = await getSession(c);
  if (!s) return c.json({ error: 'Unauthorized' }, 401);
  c.set('admin', s);
  await next();
});
adminCategoriesRouter.use('*', csrfGuard);

adminCategoriesRouter.get('/', async (c) => {
  const cats = await getAllCategoriesAdmin(c.env.DB);
  return c.json({ categories: cats });
});

adminCategoriesRouter.post('/', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  if (!name) return c.json({ error: 'Name required' }, 400);
  const slug = slugify(body.slug || name);
  const sort = Number(body.sort_order) || 0;
  const active = body.is_active ? 1 : 0;
  try {
    const r = await c.env.DB.prepare(
      `INSERT INTO categories (name, slug, description, sort_order, is_active) VALUES (?,?,?,?,?)`
    ).bind(name, slug, body.description || null, sort, active).run();
    return c.json({ ok: true, id: r.meta.last_row_id });
  } catch (e: any) {
    return c.json({ error: 'Category already exists or invalid', detail: String(e) }, 400);
  }
});

adminCategoriesRouter.put('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const body = await c.req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  if (!name) return c.json({ error: 'Name required' }, 400);
  const slug = slugify(body.slug || name);
  const sort = Number(body.sort_order) || 0;
  const active = body.is_active ? 1 : 0;
  await c.env.DB.prepare(
    `UPDATE categories SET name=?, slug=?, description=?, sort_order=?, is_active=? WHERE id=?`
  ).bind(name, slug, body.description || null, sort, active, id).run();
  return c.json({ ok: true });
});

adminCategoriesRouter.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const count = await c.env.DB.prepare(`SELECT COUNT(*) as c FROM posts WHERE category_id = ?`)
    .bind(id).first<{ c: number }>();
  if ((count?.c ?? 0) > 0) return c.json({ error: 'Category has posts; cannot delete' }, 400);
  await c.env.DB.prepare(`DELETE FROM categories WHERE id = ?`).bind(id).run();
  return c.json({ ok: true });
});
