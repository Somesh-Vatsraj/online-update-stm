import { Hono } from 'hono';
import type { Env, AppVariables } from '../types';
import { getSession } from '../auth/session';
import { csrfGuard } from '../auth/csrf';

export const adminLinksRouter = new Hono<{ Bindings: Env; Variables: AppVariables }>();

adminLinksRouter.use('*', async (c, next) => {
  const s = await getSession(c);
  if (!s) return c.json({ error: 'Unauthorized' }, 401);
  c.set('admin', s);
  await next();
});
adminLinksRouter.use('*', csrfGuard);

adminLinksRouter.post('/', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const postId = Number(body.post_id);
  if (!postId || !body.title || !body.url) return c.json({ error: 'Missing fields' }, 400);
  const r = await c.env.DB.prepare(
    `INSERT INTO important_links (post_id, title, url, link_type, display_order, open_new_tab)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).bind(
    postId,
    String(body.title),
    String(body.url),
    body.link_type || null,
    Number(body.display_order) || 0,
    body.open_new_tab ? 1 : 0
  ).run();
  return c.json({ ok: true, id: r.meta.last_row_id });
});

adminLinksRouter.put('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const body = await c.req.json().catch(() => ({}));
  await c.env.DB.prepare(
    `UPDATE important_links SET title=?, url=?, link_type=?, display_order=?, open_new_tab=? WHERE id=?`
  ).bind(
    String(body.title || ''),
    String(body.url || ''),
    body.link_type || null,
    Number(body.display_order) || 0,
    body.open_new_tab ? 1 : 0,
    id
  ).run();
  return c.json({ ok: true });
});

adminLinksRouter.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  await c.env.DB.prepare(`DELETE FROM important_links WHERE id = ?`).bind(id).run();
  return c.json({ ok: true });
});
