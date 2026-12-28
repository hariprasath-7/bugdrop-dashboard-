import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'bd_session';
export const OAUTH_STATE_COOKIE_NAME = 'bd_oauth_state';
export const OAUTH_NEXT_COOKIE_NAME = 'bd_oauth_next';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

/**
 * Only allow relative internal /dashboard redirect targets so OAuth callback
 * cannot be abused as an open redirect.
 */
export function sanitizeDashboardRedirect(raw: string | null | undefined): string {
  if (!raw) return '/dashboard';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/dashboard') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/dashboard';
  }
  return trimmed;
}

export interface SessionData {
  userId: string;
  githubUserId: number;
  githubLogin: string;
  avatarUrl: string | null;
  githubToken: string;
  exp: number;
}

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error('SESSION_SECRET must be set (at least 16 characters).');
  }
  return secret;
}

function sign(payloadBase64: string, secret: string): string {
  return createHmac('sha256', secret).update(payloadBase64).digest('base64url');
}

export function encodeSession(data: Omit<SessionData, 'exp'>): string {
  const payload: SessionData = {
    ...data,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = sign(encoded, getSessionSecret());
  return `${encoded}.${signature}`;
}

export function decodeSession(cookieValue: string | undefined): SessionData | null {
  if (!cookieValue) return null;
  const parts = cookieValue.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  try {
    const expected = sign(encoded, getSessionSecret());
    const a = Buffer.from(signature, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

    const data = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionData;
    if (!data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    if (!data.userId || !data.githubLogin || !data.githubToken) return null;
    return data;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionData | null> {
  const store = await cookies();
  return decodeSession(store.get(SESSION_COOKIE_NAME)?.value);
}

export function isSuperAdmin(session: SessionData): boolean {
  const configured = (process.env.BUGDROP_SUPERADMIN_LOGIN ?? '').trim().toLowerCase();
  if (!configured) return false;
  return session.githubLogin.toLowerCase() === configured;
}

export function canAccessProject(
  session: SessionData,
  project: { ownerUserId: string | null },
): boolean {
  if (project.ownerUserId === session.userId) return true;
  if (project.ownerUserId === null && isSuperAdmin(session)) return true;
  return false;
}

export function sessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}
