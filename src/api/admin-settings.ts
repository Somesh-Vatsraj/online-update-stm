import { Hono } from 'hono';
import type { Env, AppVariables } from '../types';
import { getSession } from '../auth/session';
import { csrfGuard } from '../auth/csrf';
import { getSettings, getStats } from '../db/queries';

export const adminSettingsRouter = new Hono<{ Bindings: Env; Variables: AppVariables }>();

adminSettingsRouter.use('*', async (c, next) => {
  const s = await getSession(c);
  if (!s) return c.json({ error: 'Unauthorized' }, 401);
  c.set('admin', s);
  await next();
});
adminSettingsRouter.use('*', csrfGuard);

adminSettingsRouter.get('/', async (c) => {
  const settings = await getSettings(c.env.DB);
  return c.json({ settings });
});

adminSettingsRouter.put('/', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const entries = Object.entries(body as Record<string, string>);
  for (const [k, v] of entries) {
    if (typeof v !== 'string') continue;
    await c.env.DB.prepare(
      `INSERT INTO website_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`
    ).bind(k, v).run();
  }
  return c.json({ ok: true });
});

// Stats for dashboard
export const adminStatsRouter = new Hono<{ Bindings: Env; Variables: AppVariables }>();
adminStatsRouter.use('*', async (c, next) => {
  const s = await getSession(c);
  if (!s) return c.json({ error: 'Unauthorized' }, 401);
  c.set('admin', s);
  await next();
});
adminStatsRouter.get('/', async (c) => {
  const stats = await getStats(c.env.DB);
  const recent = await c.env.DB.prepare(
    `SELECT id, title, status, created_at FROM posts ORDER BY id DESC LIMIT 8`
  ).all();
  return c.json({ stats, recent: recent.results || [] });
});
