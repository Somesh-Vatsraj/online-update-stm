import { Hono } from 'hono';
import type { Env } from '../types';
import { listPublishedPosts, searchPosts } from '../db/queries';
import { parsePositiveInt } from '../utils/validate';

export const publicRouter = new Hono<{ Bindings: Env }>();

publicRouter.get('/posts', async (c) => {
  const page = parsePositiveInt(c.req.query('page'), 1, 10000);
  const limit = parsePositiveInt(c.req.query('limit'), 12, 50);
  const categoryId = c.req.query('category') ? Number(c.req.query('category')) : undefined;
  const offset = (page - 1) * limit;
  const posts = await listPublishedPosts(c.env.DB, { categoryId, limit, offset });
  return c.json({ posts, page, limit });
});

publicRouter.get('/search', async (c) => {
  const q = (c.req.query('q') || '').trim();
  if (!q) return c.json({ posts: [], total: 0, q: '' });
  const page = parsePositiveInt(c.req.query('page'), 1, 1000);
  const limit = parsePositiveInt(c.req.query('limit'), 20, 50);
  const { posts, total } = await searchPosts(c.env.DB, q, {
    limit,
    offset: (page - 1) * limit
  });
  return c.json({ posts, total, q, page, limit });
});
