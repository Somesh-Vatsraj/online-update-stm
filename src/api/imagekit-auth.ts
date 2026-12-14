import { Hono } from 'hono';
import type { Env, AppVariables } from '../types';
import { getSession } from '../auth/session';
import { csrfGuard } from '../auth/csrf';

export const imagekitAuthRouter = new Hono<{ Bindings: Env; Variables: AppVariables }>();

imagekitAuthRouter.use('*', async (c, next) => {
  const s = await getSession(c);
  if (!s) return c.json({ error: 'Unauthorized' }, 401);
  c.set('admin', s);
  await next();
});
imagekitAuthRouter.use('*', csrfGuard);

imagekitAuthRouter.post('/', async (c) => {
  const token = crypto.randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 60 * 30; // 30 minutes
  const key = c.env.IMAGEKIT_PRIVATE_KEY;
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(key),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(token + expire));
  const signature = btoa(String.fromCharCode(...new Uint8Array(sig)));
  return c.json({
    token,
    expire,
    signature,
    publicKey: c.env.IMAGEKIT_PUBLIC_KEY,
    urlEndpoint: c.env.IMAGEKIT_URL_ENDPOINT
  });
});
