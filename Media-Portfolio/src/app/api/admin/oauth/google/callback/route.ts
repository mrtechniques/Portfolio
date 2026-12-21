import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import {
  OAUTH_STATE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  createSessionToken,
  getSessionCookieOptions,
  isEmailAllowedForAdmin,
  isGoogleOAuthConfigured,
  hashPassword,
} from '@/lib/admin/auth';
import { readCmsDb, writeCmsDb, appendAuditLog } from '@/lib/admin/db';

function clearStateCookie(res: NextResponse) {
  res.cookies.set(OAUTH_STATE_COOKIE_NAME, '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  });
  return res;
}

export async function GET(req: NextRequest) {
  const errorParam = req.nextUrl.searchParams.get('error');
  if (errorParam) {
    return clearStateCookie(
      NextResponse.redirect(new URL('/admin/login?error=oauth_cancelled', req.url))
    );
  }

  if (!isGoogleOAuthConfigured()) {
    return clearStateCookie(
      NextResponse.redirect(new URL('/admin/login?error=oauth_not_configured', req.url))
    );
  }

  const code = req.nextUrl.searchParams.get('code');
  const queryState = req.nextUrl.searchParams.get('state') || '';
  const cookieState = req.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value || '';

  // CSRF state verification
  const a = Buffer.from(queryState);
  const b = Buffer.from(cookieState);
  if (!code || !queryState || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return clearStateCookie(
      NextResponse.redirect(new URL('/admin/login?error=oauth_state_mismatch', req.url))
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET!;
  const redirectUri =
    process.env.GOOGLE_ADMIN_REDIRECT_URI || `${req.nextUrl.origin}/api/admin/oauth/google/callback`;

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
        NextResponse.redirect(new URL('/admin/login?error=oauth_token_failed', req.url))
      );
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return clearStateCookie(
        NextResponse.redirect(new URL('/admin/login?error=oauth_token_failed', req.url))
      );
    }

    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    if (!userRes.ok) {
      return clearStateCookie(
        NextResponse.redirect(new URL('/admin/login?error=oauth_profile_failed', req.url))
      );
    }

    const profile = (await userRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    const email = (profile.email || '').trim().toLowerCase();
    const db = readCmsDb();

    if (!email || !profile.email_verified || !isEmailAllowedForAdmin(email)) {
      appendAuditLog(db, {
        actorEmail: email || 'unknown',
        action: 'auth.oauth_denied',
        entityType: 'auth',
        summary: `Blocked unauthorized Google OAuth admin sign-in (${email || 'missing email'}).`,
      });
      writeCmsDb(db);
      return clearStateCookie(
        NextResponse.redirect(new URL('/admin/login?error=unauthorized_account', req.url))
      );
    }

    // Ensure admin user record exists for audit attribution
    let user = db.admins.find((u) => u.email.toLowerCase() === email);
    const now = new Date().toISOString();
    if (!user) {
      const randomSecret = hashPassword(crypto.randomBytes(32).toString('hex'));
      user = {
        id: `admin-oauth-${crypto.randomBytes(5).toString('hex')}`,
        email,
        name: profile.name || email,
        role: 'owner',
        passwordHash: randomSecret.hash,
        passwordSalt: randomSecret.salt,
        createdAt: now,
        lastLoginAt: now,
      };
      db.admins.push(user);
    } else {
      user.lastLoginAt = now;
      if (profile.name) user.name = profile.name;
    }

    appendAuditLog(db, {
      actorEmail: email,
      action: 'auth.oauth_login',
      entityType: 'auth',
      entityId: user.id,
      summary: `Authorized admin signed in via Google OAuth (${email}).`,
    });
    writeCmsDb(db);

    const sessionToken = createSessionToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      lastLoginAt: user.lastLoginAt,
    });

    const res = NextResponse.redirect(new URL('/admin', req.url));
    res.cookies.set(SESSION_COOKIE_NAME, sessionToken, getSessionCookieOptions());
    return clearStateCookie(res);
  } catch {
    return clearStateCookie(
      NextResponse.redirect(new URL('/admin/login?error=oauth_failed', req.url))
    );
  }
}
