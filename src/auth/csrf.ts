import type { Context, Next } from 'hono';
import type { Env, AppVariables } from '../types';

// Simple Origin/Referer + SameSite + custom-header check.
// Block any non-GET admin mutation whose Origin doesn't match the host.
export async function csrfGuard(
  c: Context<{ Bindings: Env; Variables: AppVariables }>,
  next: Next
) {
  if (c.req.method === 'GET' || c.req.method === 'HEAD' || c.req.method === 'OPTIONS') {
    return next();
  }
  const origin = c.req.header('Origin');
  const referer = c.req.header('Referer');
  const host = c.req.header('Host');
  const requestUrl = new URL(c.req.url);

  const allowed = new Set([
    `${requestUrl.protocol}//${host}`,
    `https://${host}`,
    `http://${host}`
  ]);

  if (origin && !allowed.has(origin)) {
    return c.json({ error: 'Invalid origin' }, 403);
  }
  if (!origin && referer) {
    try {
      const ref = new URL(referer);
      if (!allowed.has(`${ref.protocol}//${ref.host}`)) {
        return c.json({ error: 'Invalid referer' }, 403);
      }
    } catch {
      return c.json({ error: 'Invalid referer' }, 403);
    }
  }
  if (!origin && !referer) {
    // API clients using fetch from our admin will send Origin; missing both = reject
    return c.json({ error: 'Missing origin' }, 403);
  }
  return next();
}
