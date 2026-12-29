import { NextResponse } from 'next/server';
import { GitHubApiError, listInstalledRepos, refreshGitHubToken } from '@/lib/github';
import {
  encodeSession,
  getRemainingSessionSeconds,
  getServerSession,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  type SessionData,
} from '@/lib/session';

const PROACTIVE_REFRESH_BUFFER_SECONDS = 5 * 60;

function reauthResponse(message = 'Your GitHub session has expired. Please sign in again.') {
  const response = NextResponse.json(
    { error: message, code: 'github_reauth_required' },
    { status: 401 },
  );
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}

function isRefreshTokenExpired(session: SessionData, nowSeconds: number): boolean {
  return (
    typeof session.githubRefreshTokenExpiresAt === 'number' &&
    session.githubRefreshTokenExpiresAt <= nowSeconds
  );
}

async function tryRefreshSession(session: SessionData): Promise<SessionData> {
  if (!session.githubRefreshToken) {
    throw new GitHubApiError('Missing GitHub refresh token', 401);
  }
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (isRefreshTokenExpired(session, nowSeconds)) {
    throw new GitHubApiError('GitHub refresh token has expired', 401);
  }

  const tokens = await refreshGitHubToken(session.githubRefreshToken);
  return {
    ...session,
    githubToken: tokens.accessToken,
    githubTokenExpiresAt: tokens.expiresAt,
    githubRefreshToken: tokens.refreshToken,
    githubRefreshTokenExpiresAt: tokens.refreshTokenExpiresAt,
  };
}

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized', code: 'session_expired' }, { status: 401 });
  }

  let activeSession = session;
  let didRefresh = false;
  const nowSeconds = Math.floor(Date.now() / 1000);

  try {
    const shouldRefreshProactively =
      Boolean(activeSession.githubRefreshToken) &&
      typeof activeSession.githubTokenExpiresAt === 'number' &&
      activeSession.githubTokenExpiresAt <= nowSeconds + PROACTIVE_REFRESH_BUFFER_SECONDS;

    if (shouldRefreshProactively) {
      activeSession = await tryRefreshSession(activeSession);
      didRefresh = true;
    }

    let repos;
    try {
      repos = await listInstalledRepos(activeSession.githubToken);
    } catch (err) {
      if (
        err instanceof GitHubApiError &&
        err.status === 401 &&
        !didRefresh &&
        activeSession.githubRefreshToken
      ) {
        activeSession = await tryRefreshSession(activeSession);
        didRefresh = true;
        repos = await listInstalledRepos(activeSession.githubToken);
      } else {
        throw err;
      }
    }

    const response = NextResponse.json({ repos });
    if (didRefresh) {
      response.cookies.set(
        SESSION_COOKIE_NAME,
        encodeSession(activeSession),
        sessionCookieOptions(getRemainingSessionSeconds(activeSession)),
      );
    }
    return response;
  } catch (err) {
    if (err instanceof GitHubApiError && err.status === 401) {
      console.warn('[bugdrop-dashboard] GitHub auth expired/revoked:', err.message);
      return reauthResponse();
    }
    console.error('[bugdrop-dashboard] Failed listing repos:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load GitHub repositories' },
      { status: 502 },
    );
  }
}
