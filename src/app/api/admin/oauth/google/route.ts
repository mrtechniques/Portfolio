import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import {
  isGoogleOAuthConfigured,
  OAUTH_STATE_COOKIE_NAME,
} from '@/lib/admin/auth';

export async function GET(req: NextRequest) {
  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(
      new URL('/admin/login?error=oauth_not_configured', req.url)
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!;
  const origin = req.nextUrl.origin;
  const redirectUri =
    process.env.GOOGLE_ADMIN_REDIRECT_URI || `${origin}/api/admin/oauth/google/callback`;

  const state = crypto.randomBytes(24).toString('hex');
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    prompt: 'select_account consent',
    access_type: 'online',
    state,
  });

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  const res = NextResponse.redirect(authUrl);
  res.cookies.set(OAUTH_STATE_COOKIE_NAME, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 10, // 10 minutes
  });
  return res;
}
