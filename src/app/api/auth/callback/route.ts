import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { exchangeGitHubCode, fetchGitHubUser } from '@/lib/github';
import { syncGitHubUser } from '@/lib/serverApi';
import {
  encodeSession,
  OAUTH_NEXT_COOKIE_NAME,
  OAUTH_STATE_COOKIE_NAME,
  sanitizeDashboardRedirect,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from '@/lib/session';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE_NAME)?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(new URL('/?error=invalid_oauth_state', request.url));
  }

  try {
    const tokens = await exchangeGitHubCode(code);
    const ghUser = await fetchGitHubUser(tokens.accessToken);
    const dbUser = await syncGitHubUser({
      githubUserId: ghUser.id,
      githubLogin: ghUser.login,
      avatarUrl: ghUser.avatarUrl,
      email: ghUser.email,
    });

    const sessionToken = encodeSession({
      userId: dbUser.id,
      githubUserId: ghUser.id,
      githubLogin: ghUser.login,
      avatarUrl: ghUser.avatarUrl,
      githubToken: tokens.accessToken,
      githubTokenExpiresAt: tokens.expiresAt,
      githubRefreshToken: tokens.refreshToken,
      githubRefreshTokenExpiresAt: tokens.refreshTokenExpiresAt,
    });

    const nextPath = sanitizeDashboardRedirect(cookieStore.get(OAUTH_NEXT_COOKIE_NAME)?.value);
    const response = NextResponse.redirect(new URL(nextPath, request.url));
    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, sessionCookieOptions());
    response.cookies.delete(OAUTH_STATE_COOKIE_NAME);
    response.cookies.delete(OAUTH_NEXT_COOKIE_NAME);
    return response;
  } catch (err) {
    console.error('[bugdrop-dashboard] OAuth callback error:', err);
    return NextResponse.redirect(new URL('/?error=oauth_failed', request.url));
  }
}
