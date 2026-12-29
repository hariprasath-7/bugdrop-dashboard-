import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'bd_session';
export const OAUTH_STATE_COOKIE_NAME = 'bd_oauth_state';
export const OAUTH_NEXT_COOKIE_NAME = 'bd_oauth_next';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const SESSION_COOKIE_VERSION = 'v1';
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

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
  githubTokenExpiresAt?: number;
  githubRefreshToken?: string;
  githubRefreshTokenExpiresAt?: number;
  exp: number;
}

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error('SESSION_SECRET must be set (at least 16 characters).');
  }
  return secret;
}

function deriveEncryptionKey(secret: string): Buffer {
  return createHash('sha256').update(secret, 'utf8').digest();
}

export function getRemainingSessionSeconds(session: SessionData): number {
  return Math.max(1, session.exp - Math.floor(Date.now() / 1000));
}

export function encodeSession(data: Omit<SessionData, 'exp'> & { exp?: number }): string {
  const payload: SessionData = {
    ...data,
    exp: data.exp ?? Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const key = deriveEncryptionKey(getSessionSecret());
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [
    SESSION_COOKIE_VERSION,
    iv.toString('base64url'),
    encrypted.toString('base64url'),
    authTag.toString('base64url'),
  ].join('.');
}

export function decodeSession(cookieValue: string | undefined): SessionData | null {
  if (!cookieValue) return null;
  const parts = cookieValue.split('.');
  if (parts.length !== 4 || parts[0] !== SESSION_COOKIE_VERSION) return null;
  const [, ivB64, encryptedB64, authTagB64] = parts;
  if (!ivB64 || !encryptedB64 || !authTagB64) return null;

  try {
    const iv = Buffer.from(ivB64, 'base64url');
    const encrypted = Buffer.from(encryptedB64, 'base64url');
    const authTag = Buffer.from(authTagB64, 'base64url');
    if (iv.length !== IV_BYTES || authTag.length !== AUTH_TAG_BYTES) return null;

    const key = deriveEncryptionKey(getSessionSecret());
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');

    const data = JSON.parse(decrypted) as SessionData;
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
