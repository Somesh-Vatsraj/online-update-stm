import type { Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import type { Env, AppVariables } from '../types';

const SESSION_COOKIE = 'oustm_session';
const SESSION_DAYS = 7;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(s: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return toHex(new Uint8Array(digest));
}

export async function createSession(
  c: Context<{ Bindings: Env; Variables: AppVariables }>,
  adminId: number
) {
  const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
  const token = toHex(tokenBytes);
  const tokenHash = await sha256Hex(token);
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
    .toISOString()
    .replace('T', ' ')
    .replace(/\..+/, '');

  await c.env.DB.prepare(
    `INSERT INTO admin_sessions (id, admin_id, token_hash, expires_at, ip, user_agent)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      adminId,
      tokenHash,
      expiresAt,
      c.req.header('CF-Connecting-IP') || null,
      c.req.header('User-Agent') || null
    )
    .run();

  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60
  });
  return id;
}

export async function getSession(
  c: Context<{ Bindings: Env; Variables: AppVariables }>
) {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await c.env.DB.prepare(
    `SELECT s.id as session_id, s.admin_id, s.expires_at, a.email
     FROM admin_sessions s JOIN admins a ON a.id = s.admin_id
     WHERE s.token_hash = ? LIMIT 1`
  )
    .bind(tokenHash)
    .first<{ session_id: string; admin_id: number; expires_at: string; email: string }>();
  if (!row) return null;
  if (new Date(row.expires_at.replace(' ', 'T') + 'Z') < new Date()) {
    await c.env.DB.prepare(`DELETE FROM admin_sessions WHERE id = ?`).bind(row.session_id).run();
    return null;
  }
  return { id: row.admin_id, email: row.email, sessionId: row.session_id };
}

export async function destroySession(
  c: Context<{ Bindings: Env; Variables: AppVariables }>
) {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await c.env.DB.prepare(`DELETE FROM admin_sessions WHERE token_hash = ?`).bind(tokenHash).run();
  }
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
}
