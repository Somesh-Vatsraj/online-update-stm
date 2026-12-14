import { Hono } from 'hono';
import type { Env, AppVariables } from '../types';
import { getSession } from '../auth/session';
import { csrfGuard } from '../auth/csrf';

export const adminMediaRouter = new Hono<{ Bindings: Env; Variables: AppVariables }>();

adminMediaRouter.use('*', async (c, next) => {
  const s = await getSession(c);
  if (!s) return c.json({ error: 'Unauthorized' }, 401);
  c.set('admin', s);
  await next();
});
adminMediaRouter.use('*', csrfGuard);

adminMediaRouter.get('/', async (c) => {
  const r = await c.env.DB.prepare(
    `SELECT id, file_id, url, thumbnail_url, name, mime_type, size, width, height, created_at
     FROM media ORDER BY id DESC LIMIT 200`
  ).all();
  return c.json({ media: r.results || [] });
});

adminMediaRouter.post('/', async (c) => {
  const s = (c.get('admin') as { id: number });
  const body = await c.req.json().catch(() => ({}));
  if (!body.fileId || !body.url) return c.json({ error: 'fileId and url required' }, 400);
  const r = await c.env.DB.prepare(
    `INSERT INTO media (file_id, url, thumbnail_url, name, mime_type, size, width, height, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(file_id) DO UPDATE SET url=excluded.url, thumbnail_url=excluded.thumbnail_url`
  ).bind(
    String(body.fileId),
    String(body.url),
    body.thumbnailUrl || null,
    body.name || null,
    body.mimeType || null,
    Number(body.size) || null,
    Number(body.width) || null,
    Number(body.height) || null,
    s.id
  ).run();
  return c.json({ ok: true, id: r.meta.last_row_id });
});

adminMediaRouter.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  await c.env.DB.prepare(`DELETE FROM media WHERE id = ?`).bind(id).run();
  return c.json({ ok: true });
});
