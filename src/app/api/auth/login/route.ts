import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { OAUTH_NEXT_COOKIE_NAME, OAUTH_STATE_COOKIE_NAME, sanitizeDashboardRedirect } from '@/lib/session';

export async function GET(request: Request) {
  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  if (!clientId) {
    return NextResponse.redirect(new URL('/?error=oauth_not_configured', request.url));
  }

  const requestUrl = new URL(request.url);
  const nextPath = sanitizeDashboardRedirect(requestUrl.searchParams.get('next'));
  const state = randomBytes(16).toString('hex');
  const baseUrl = (process.env.NEXT_PUBLIC_DASHBOARD_URL || requestUrl.origin).replace(
    /\/+$/,
    '',
  );
  const redirectUri = `${baseUrl}/api/auth/callback`;

  const authUrl = new URL('https://github.com/login/oauth/authorize');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('state', state);

  const response = NextResponse.redirect(authUrl);
  response.cookies.set(OAUTH_STATE_COOKIE_NAME, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  });
  if (nextPath !== '/dashboard') {
    response.cookies.set(OAUTH_NEXT_COOKIE_NAME, nextPath, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 600,
    });
  }
  return response;
}
