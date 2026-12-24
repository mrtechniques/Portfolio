import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import {
  CENTRAL_SESSION_COOKIE,
  OAUTH_STATE_COOKIE,
  createCentralSessionToken,
  isEmailAllowedForAdmin,
  isGoogleOAuthConfigured,
} from '@home/lib/central/auth';
import { appendAuditLog } from '@home/lib/central/store';

function clearStateCookie(res: NextResponse) {
  res.cookies.set(OAUTH_STATE_COOKIE, '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  });
  return res;
}

export async function GET(req: NextRequest) {
  if (req.nextUrl.searchParams.get('error')) {
    return clearStateCookie(
      NextResponse.redirect(new URL('/admin?error=oauth_cancelled', req.url))
    );
  }

  if (!isGoogleOAuthConfigured()) {
    return clearStateCookie(
      NextResponse.redirect(new URL('/admin?error=oauth_not_configured', req.url))
    );
  }

  const code = req.nextUrl.searchParams.get('code');
  const queryState = req.nextUrl.searchParams.get('state') || '';
  const cookieState = req.cookies.get(OAUTH_STATE_COOKIE)?.value || '';

  // CSRF state verification
  const a = Buffer.from(queryState);
  const b = Buffer.from(cookieState);
  if (!code || !queryState || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return clearStateCookie(
      NextResponse.redirect(new URL('/admin?error=oauth_state_mismatch', req.url))
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET!;
  const redirectUri =
    process.env.GOOGLE_ADMIN_REDIRECT_URI ||
    `${req.nextUrl.origin}/api/admin/oauth/google/callback`;

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return clearStateCookie(
        NextResponse.redirect(new URL('/admin?error=oauth_token_failed', req.url))
      );
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return clearStateCookie(
        NextResponse.redirect(new URL('/admin?error=oauth_token_failed', req.url))
      );
    }

    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    if (!userRes.ok) {
      return clearStateCookie(
        NextResponse.redirect(new URL('/admin?error=oauth_profile_failed', req.url))
      );
    }

    const profile = (await userRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    const email = (profile.email || '').trim().toLowerCase();

    if (!email || !profile.email_verified || !isEmailAllowedForAdmin(email)) {
      appendAuditLog({
        actor: email || 'unknown',
        role: 'editor',
        scope: 'auth',
        action: 'oauth_denied',
        summary: `Blocked unauthorized Google Sign-In attempt (${email || 'missing email'})`,
      });
      const deniedUrl = new URL('/admin', req.url);
      deniedUrl.searchParams.set('error', 'unauthorized_account');
      if (email) deniedUrl.searchParams.set('email', email);
      return clearStateCookie(NextResponse.redirect(deniedUrl));
    }

    appendAuditLog({
      actor: email,
      role: 'owner',
      scope: 'auth',
      action: 'oauth_login',
      summary: `Admin signed in via Google OAuth (${email})`,
    });

    const token = createCentralSessionToken(email, 'owner');
    const res = NextResponse.redirect(new URL('/admin/home', req.url));
    res.cookies.set(CENTRAL_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return clearStateCookie(res);
  } catch {
    return clearStateCookie(
      NextResponse.redirect(new URL('/admin?error=oauth_failed', req.url))
    );
  }
}
