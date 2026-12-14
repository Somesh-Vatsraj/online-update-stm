import { Hono } from 'hono';
import type { Env, AppVariables, Admin } from '../types';
import { hashPassword, verifyPassword } from '../auth/password';
import { createSession, getSession, destroySession } from '../auth/session';
import { csrfGuard } from '../auth/csrf';
import { isEmail } from '../utils/validate';

export const adminAuthRouter = new Hono<{ Bindings: Env; Variables: AppVariables }>();

// ---- Temporary diagnostic (safe: never returns the token value) ----
adminAuthRouter.get('/setup-status', async (c) => {
  const count = await c.env.DB.prepare(`SELECT COUNT(*) as c FROM admins`)
    .first<{ c: number }>();
  const raw = c.env.ADMIN_SETUP_TOKEN;
  const trimmed = String(raw ?? '').trim();
  return c.json({
    adminsExist: (count?.c ?? 0) > 0,
    setupTokenBound: typeof raw === 'string' && raw.length > 0,
    setupTokenRawLength: typeof raw === 'string' ? raw.length : null,
    setupTokenTrimmedLength: trimmed.length,
    hasTrailingWhitespace: typeof raw === 'string' && raw !== trimmed,
    expectedLength: 36
  });
});

// ---- One-time setup ----
adminAuthRouter.post('/setup', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    token?: string;
    email?: string;
    password?: string;
  };

  // Trim every input — kills the `echo` trailing-newline trap and stray spaces
  const incomingToken = String(body.token ?? '').trim();
  const email = String(body.email ?? '').trim();
  const password = String(body.password ?? '');

  if (!incomingToken) {
    return c.json({ error: 'Setup token is required' }, 400);
  }

  const rawEnvToken = c.env.ADMIN_SETUP_TOKEN;
  const envToken = String(rawEnvToken ?? '').trim();

  // Secret not bound at all → give an actionable error instead of "invalid"
  if (!envToken) {
    return c.json(
      {
        error: 'Server setup token is not configured',
        hint: "Run: printf '%s' 'YOUR_TOKEN' | wrangler secret put ADMIN_SETUP_TOKEN",
        setupTokenBound: false
      },
      500
    );
  }

  // Check setup is closed BEFORE comparing tokens (safer once an admin exists)
  const count = await c.env.DB.prepare(`SELECT COUNT(*) as c FROM admins`)
    .first<{ c: number }>();
  if ((count?.c ?? 0) > 0) {
    return c.json({ error: 'Setup already completed' }, 410);
  }

  if (incomingToken !== envToken) {
    return c.json(
      {
        error: 'Invalid setup token',
        debug: {
          incomingLength: incomingToken.length,
          envLength: envToken.length
        }
      },
      401
    );
  }

  if (!email || !isEmail(email)) {
    return c.json({ error: 'Valid email required' }, 400);
  }
  if (!password || password.length < 8) {
    return c.json({ error: 'Password must be 8+ chars' }, 400);
  }

  const { hash, salt, iterations } = await hashPassword(password);
  const r = await c.env.DB.prepare(
    `INSERT INTO admins (email, password_hash, password_salt, iterations)
     VALUES (?, ?, ?, ?)`
  )
    .bind(email.toLowerCase(), hash, salt, iterations)
    .run();

  return c.json({ ok: true, adminId: r.meta.last_row_id });
});

// ---- Login ----
adminAuthRouter.post('/login', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!email || !password) return c.json({ error: 'Email and password required' }, 400);

  const ip = c.req.header('CF-Connecting-IP') || 'unknown';
  const attemptKey = `${email}|${ip}`;

  // rate limit: 5 attempts in 15 minutes
  const recent = await c.env.DB.prepare(
    `SELECT COUNT(*) as c FROM login_attempts
     WHERE attempt_key = ? AND created_at > datetime('now','-15 minutes')`
  )
    .bind(attemptKey)
    .first<{ c: number }>();
  if ((recent?.c ?? 0) >= 5) {
    return c.json({ error: 'Too many attempts. Try again later.' }, 429);
  }

  const admin = await c.env.DB.prepare(
    `SELECT id, email, password_hash, password_salt, iterations
     FROM admins WHERE email = ? LIMIT 1`
  )
    .bind(email)
    .first<Admin>();

  const ok = admin
    ? await verifyPassword(password, admin.password_salt, admin.password_hash, admin.iterations)
    : false;

  if (!ok) {
    await c.env.DB.prepare(`INSERT INTO login_attempts (attempt_key) VALUES (?)`)
      .bind(attemptKey)
      .run();
    return c.json({ error: 'Invalid credentials' }, 401);
  }

  await c.env.DB.prepare(`DELETE FROM login_attempts WHERE attempt_key = ?`)
    .bind(attemptKey)
    .run();
  await c.env.DB.prepare(`UPDATE admins SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?`)
    .bind(admin!.id)
    .run();

  await createSession(c, admin!.id);
  return c.json({ ok: true, admin: { id: admin!.id, email: admin!.email } });
});

// ---- Session / logout ----
adminAuthRouter.get('/session', async (c) => {
  const s = await getSession(c);
  if (!s) return c.json({ authenticated: false }, 401);
  return c.json({ authenticated: true, admin: { id: s.id, email: s.email } });
});

adminAuthRouter.post('/logout', csrfGuard, async (c) => {
  await destroySession(c);
  return c.json({ ok: true });
});

// ---- Change password ----
adminAuthRouter.post('/change-password', csrfGuard, async (c) => {
  const s = await getSession(c);
  if (!s) return c.json({ error: 'Unauthorized' }, 401);
  const body = await c.req.json().catch(() => ({}));
  const { currentPassword, newPassword } = body as {
    currentPassword?: string;
    newPassword?: string;
  };
  if (!currentPassword || !newPassword) {
    return c.json({ error: 'Missing fields' }, 400);
  }
  if (newPassword.length < 8) {
    return c.json({ error: 'New password must be 8+ chars' }, 400);
  }

  const row = await c.env.DB.prepare(
    `SELECT password_hash, password_salt, iterations FROM admins WHERE id = ?`
  )
    .bind(s.id)
    .first<{ password_hash: string; password_salt: string; iterations: number }>();
  if (!row) return c.json({ error: 'Admin not found' }, 404);

  const ok = await verifyPassword(
    currentPassword,
    row.password_salt,
    row.password_hash,
    row.iterations
  );
  if (!ok) return c.json({ error: 'Current password is incorrect' }, 401);

  const { hash, salt, iterations } = await hashPassword(newPassword);
  await c.env.DB.prepare(
    `UPDATE admins SET password_hash = ?, password_salt = ?, iterations = ?,
       updated_at = CURRENT_TIMESTAMP WHERE id = ?`
  )
    .bind(hash, salt, iterations, s.id)
    .run();

  // Invalidate every other session for this admin
  await c.env.DB.prepare(
    `DELETE FROM admin_sessions WHERE admin_id = ? AND id <> ?`
  )
    .bind(s.id, s.sessionId)
    .run();

  return c.json({ ok: true });
});
